'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const { DatabaseSync } = require('node:sqlite');
const express = require('express');
const { createDatabase } = require('./db');
const { createApp } = require('./main');
const { detectAudioContentType } = require('./english-training');
const { createEmailVerification, normalizeEmail, normalizeIdentityInput, smtpRegistration } = require('./registration-email');

const staticDir = path.resolve(__dirname, '../static');
const sessionLifetime = 30 * 24 * 60 * 60;
const scrypt = promisify(crypto.scrypt);
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');
const blockedApi = /^\/api\/(?:backup|desktop\/mobile-export|desktop\/content-update|cinema\/bt)(?:\/|$)/i;
const readOnly = new Set(['GET', 'HEAD', 'OPTIONS']);
const usernamePattern = /^[a-z0-9][a-z0-9_-]{2,23}$/;

async function createHostedApp({ directory, origin, maxAccounts = 100, cinema = false, emailRegistration }) {
  const accountsDir = path.join(directory, 'accounts');
  fs.mkdirSync(accountsDir, { recursive: true, mode: 0o700 });
  const templatePath = path.join(directory, 'seed.db');
  const seedStore = createDatabase(templatePath);
  try {
    const seed = createApp(seedStore, { databasePath: templatePath, hosted: true });
    seed.seed();
    const result = await seed.refreshContentUpdate();
    if (result.status === 'failed') throw Error('内置词库初始化失败');
  } finally {
    seedStore.db.close();
  }

  const db = new DatabaseSync(path.join(directory, 'accounts.db'));
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, key TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires);
  `);
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!db.prepare('PRAGMA table_info(accounts)').all().some(column => column.name === 'email')) {
      db.exec('ALTER TABLE accounts ADD COLUMN email TEXT');
    }
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS accounts_email ON accounts(email)');
    db.exec('COMMIT');
  } finally {
    if (db.isTransaction) db.exec('ROLLBACK');
  }
  const verification = emailRegistration && createEmailVerification(db, directory, emailRegistration);
  const queries = {
    account: db.prepare('SELECT * FROM accounts WHERE name=?'),
    byEmail: db.prepare('SELECT * FROM accounts WHERE email=?'),
    count: db.prepare('SELECT COUNT(*) AS count FROM accounts'),
    add: db.prepare('INSERT INTO accounts(id,name,salt,key,email) VALUES(?,?,?,?,?)'),
    updatePassword: db.prepare('UPDATE accounts SET salt=?, key=? WHERE id=?'),
    session: db.prepare(`SELECT id, CASE WHEN email IS NULL THEN name ELSE '墨词读者' END AS name
      FROM accounts JOIN sessions ON account=id WHERE token=? AND expires>?`),
    grant: db.prepare('INSERT INTO sessions(token,account,expires) VALUES(?,?,?)'),
    revoke: db.prepare('DELETE FROM sessions WHERE token=?'),
    revokeAccount: db.prepare('DELETE FROM sessions WHERE account=?'),
    prune: db.prepare('DELETE FROM sessions WHERE expires<=?')
  };
  const secure = origin.startsWith('https:');
  const cookieName = secure ? '__Host-moci' : 'moci-dev';
  const cookie = { httpOnly: true, sameSite: 'lax', secure, path: '/' };
  const apps = new Map();
  const attempts = new Map();
  let pendingHashes = 0;
  const authPage = fs.readFileSync(path.join(__dirname, 'web-account/login.html'), 'utf8')
    .replace('data-email-registration="false"', `data-email-registration="${Boolean(verification)}"`);
  const context = fs.readFileSync(path.join(__dirname, 'web-account/context.js'), 'utf8');

  function appFor(id) {
    let entry = apps.get(id);
    if (entry) {
      apps.delete(id);
      apps.set(id, entry);
      return entry;
    }
    for (const [key, value] of apps) {
      if (apps.size < 16) break;
      if (value.busy) continue;
      value.db.close();
      apps.delete(key);
    }
    const accountDir = path.join(accountsDir, id);
    fs.mkdirSync(accountDir, { recursive: true, mode: 0o700 });
    const databasePath = path.join(accountDir, 'wordmaster.db');
    if (!fs.existsSync(databasePath)) {
      const staging = databasePath + '.new';
      fs.copyFileSync(templatePath, staging);
      const seed = new DatabaseSync(staging);
      try {
        seed.prepare('UPDATE desktop_database_identity SET instance_id=? WHERE id=1').run(id);
      } finally {
        seed.close();
      }
      fs.renameSync(staging, databasePath);
    }
    const store = createDatabase(databasePath);
    try {
      entry = { ...createApp(store, { databasePath, hosted: true }), busy: 0 };
      apps.set(id, entry);
      return entry;
    } catch (error) {
      store.db.close();
      throw error;
    }
  }

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use((req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    if (!readOnly.has(req.method) && req.get('origin') !== origin) return res.sendStatus(403);
    const raw = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${cookieName}=([a-f0-9]{64})(?:;|$)`))?.[1];
    if (raw) {
      req.sessionToken = hashToken(raw);
      req.account = queries.session.get(req.sessionToken, Date.now());
    }
    next();
  });
  const staticCacheOpts = {
    index: false,
    redirect: false,
    maxAge: '7d',
    setHeaders: (res, filePath) => {
      const ext = path.extname(filePath).toLowerCase();
      if (ext === '.html') {
        res.setHeader('Cache-Control', 'private, no-store');
      } else if (['.webp', '.png', '.jpg', '.jpeg', '.svg', '.woff2', '.mp3', '.wav', '.mp4'].includes(ext)) {
        res.setHeader('Cache-Control', 'private, max-age=604800, immutable');
        const mime = detectAudioContentType(filePath);
        if (mime) res.setHeader('Content-Type', mime);
      } else {
        res.setHeader('Cache-Control', 'private, max-age=3600, must-revalidate');
      }
    }
  };
  app.get('/account/style.css', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(path.join(__dirname, 'web-account/style.css'));
  });
  app.get('/account/form.js', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(path.join(__dirname, 'web-account/form.js'));
  });
  app.get('/account/mark.png', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.sendFile(path.join(staticDir, 'logo.png'));
  });
  app.use('/account/gallery', express.static(path.join(__dirname, 'web-account/gallery'), {
    index: false,
    redirect: false,
    fallthrough: false,
    setHeaders: res => res.setHeader('Cache-Control', 'public, max-age=3600')
  }));
  app.get('/account', (req, res) => req.account ? res.redirect('/') : res.type('html').send(authPage));

  app.post('/api/account/register/code', express.json({ limit: '4kb' }), async (req, res) => {
    if (!verification) return res.sendStatus(404);
    const email = normalizeEmail(req.body?.email);
    if (!email) return res.status(400).json({ error: '请输入有效的邮箱地址。' });
    if (queries.count.get().count >= maxAccounts) return res.status(503).json({ error: '当前测试名额已满。' });
    if (queries.byEmail.get(email)) return res.json({ ok: true });
    const result = await verification.send(email, req.ip, 'register');
    if (result === 'limited') return res.status(429).json({ error: '验证码请求太频繁，请稍后再试。' });
    if (result === 'budget') return res.status(503).json({ error: '验证码发送已达到额度，请稍后再试。' });
    if (result === 'failed') return res.status(502).json({ error: '验证码暂时发不出去，请稍后再试。' });
    res.json({ ok: true });
  });

  app.post('/api/account/reset/code', express.json({ limit: '4kb' }), async (req, res) => {
    if (!verification) return res.sendStatus(404);
    const email = normalizeEmail(req.body?.email);
    if (!email) return res.status(400).json({ error: '请输入有效的邮箱地址。' });
    if (!queries.byEmail.get(email)) return res.json({ ok: true });
    const result = await verification.send(email, req.ip, 'reset');
    if (result === 'limited') return res.status(429).json({ error: '验证码请求太频繁，请稍后再试。' });
    if (result === 'budget') return res.status(503).json({ error: '验证码发送已达到额度，请稍后再试。' });
    if (result === 'failed') return res.status(502).json({ error: '验证码暂时发不出去，请稍后再试。' });
    res.json({ ok: true });
  });

  function checkRateLimit(ip, now) {
    for (const [k, item] of attempts) if (item.until <= now) attempts.delete(k);
    const attempt = attempts.get(ip) || { count: 0, until: now + 15 * 60_000 };
    if (++attempt.count > 15 || pendingHashes >= 4 || (!attempts.has(ip) && attempts.size >= 4096)) {
      return false;
    }
    attempts.set(ip, attempt);
    return true;
  }

  app.post('/api/account/reset', express.json({ limit: '4kb' }), async (req, res) => {
    if (!verification) return res.sendStatus(404);
    const now = Date.now();
    if (!checkRateLimit(req.ip, now)) {
      return res.status(429).json({ error: '尝试过多，请稍后再试。' });
    }
    const email = normalizeEmail(req.body?.email ?? req.body?.username);
    const code = normalizeIdentityInput(req.body?.code);
    const password = req.body?.password;
    if (!email) return res.status(400).json({ error: '请输入有效的邮箱地址。' });
    if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
      return res.status(400).json({ error: '新密码需为 10–128 个字符。' });
    }
    const signature = /^\d{6}$/.test(code) && verification.check(email, code, 'reset');
    if (!signature) return res.status(400).json({ error: '验证码无效或已过期，请检查或重新获取。' });
    const account = queries.byEmail.get(email);
    if (!account) return res.status(400).json({ error: '验证码无效或已过期，请检查或重新获取。' });
    const salt = crypto.randomBytes(16).toString('hex');
    let key;
    pendingHashes++;
    try { key = await scrypt(password, salt, 64); }
    finally { pendingHashes--; }
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!verification.consume(email, signature, 'reset')) {
        return res.status(400).json({ error: '验证码无效或已过期，请检查或重新获取。' });
      }
      queries.updatePassword.run(salt, key.toString('hex'), account.id);
      queries.revokeAccount.run(account.id);
      db.exec('COMMIT');
    } finally {
      if (db.isTransaction) db.exec('ROLLBACK');
    }
    const token = crypto.randomBytes(32).toString('hex');
    queries.prune.run(now);
    queries.grant.run(hashToken(token), account.id, now + sessionLifetime * 1000);
    res.cookie(cookieName, token, { ...cookie, maxAge: sessionLifetime * 1000 }).json({ ok: true });
  });

  app.post(['/api/account/login', '/api/account/register'], express.json({ limit: '4kb' }), async (req, res) => {
    const now = Date.now();
    if (!checkRateLimit(req.ip, now)) {
      return res.status(429).json({ error: '尝试过多，请稍后再试。' });
    }
    const registering = req.path.endsWith('/register');
    const byCode = registering && Boolean(verification);
    const rawIdentity = registering ? req.body?.username : (req.body?.username ?? req.body?.email);
    const name = normalizeIdentityInput(rawIdentity).toLowerCase();
    const password = req.body?.password;
    const email = normalizeEmail(byCode ? req.body?.email : name);
    if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
      return res.status(400).json({ error: '密码需为 10–128 个字符。' });
    }
    if (byCode ? !email : !usernamePattern.test(name) && (registering || !email)) {
      const error = byCode
        ? '请输入有效的邮箱地址。'
        : registering
          ? '用户名需为 3–24 位英文字母、数字、下划线或短横线，且以字母或数字开头（不能填邮箱或中文）。'
          : verification
            ? '请输入有效的邮箱或用户名。'
            : '请输入有效的用户名（3–24 位英文字母、数字、下划线或短横线）。';
      return res.status(400).json({ error });
    }
    if (registering && queries.count.get().count >= maxAccounts) return res.status(503).json({ error: '当前测试名额已满。' });
    let account = email ? queries.byEmail.get(email) : queries.account.get(name);
    let signature;
    if (byCode) {
      const code = normalizeIdentityInput(req.body?.code);
      signature = /^\d{6}$/.test(code) && verification.check(email, code, 'register');
      if (!signature) return res.status(400).json({ error: '验证码无效或已过期，请检查或重新获取。' });
    }
    if (registering && !byCode && account) return res.status(409).json({ error: '这个用户名已被使用。' });
    const salt = account?.salt || crypto.randomBytes(16).toString('hex');
    let key;
    pendingHashes++;
    try { key = await scrypt(password, salt, 64); }
    finally { pendingHashes--; }
    if (registering) {
      db.exec('BEGIN IMMEDIATE');
      try {
        if (queries.count.get().count >= maxAccounts) return res.status(503).json({ error: '当前测试名额已满。' });
        if (byCode ? queries.byEmail.get(email) : queries.account.get(name)) {
          return res.status(409).json({ error: '这个账号已注册，请直接登录。' });
        }
        if (byCode && !verification.consume(email, signature, 'register')) {
          return res.status(400).json({ error: '验证码无效或已过期，请检查或重新获取。' });
        }
        account = { id: crypto.randomUUID() };
        const accountName = byCode ? 'email_' + crypto.randomBytes(8).toString('hex') : name;
        queries.add.run(account.id, accountName, salt, key.toString('hex'), byCode ? email : null);
        db.exec('COMMIT');
      } finally {
        if (db.isTransaction) db.exec('ROLLBACK');
      }
    } else if (!account || !crypto.timingSafeEqual(key, Buffer.from(account.key, 'hex'))) {
      return res.status(401).json({ error: '账号或密码不正确。' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    queries.prune.run(now);
    if (req.sessionToken) queries.revoke.run(req.sessionToken);
    queries.grant.run(hashToken(token), account.id, now + sessionLifetime * 1000);
    res.cookie(cookieName, token, { ...cookie, maxAge: sessionLifetime * 1000 }).json({ ok: true });
  });

  app.post('/api/account/logout', express.urlencoded({ extended: false, limit: '1kb' }), (req, res) => {
    if (req.account && req.body.scope !== req.account.id) return res.sendStatus(409);
    if (req.sessionToken) queries.revoke.run(req.sessionToken);
    res.clearCookie(cookieName, cookie).redirect(303, '/account');
  });

  app.use((req, res, next) => {
    if (req.account) return next();
    if (req.path.startsWith('/api/') || req.path === '/account/context.js') return res.sendStatus(401);
    res.redirect('/account');
  });

  app.get('/account/context.js', (req, res) => {
    const { id, name } = req.account;
    res.type('js').send(`window.mociAccount = ${JSON.stringify({ id, name, cinema })};\n${context}`);
  });

  app.use((req, res, next) => {
    if (blockedApi.test(req.path)) return res.sendStatus(404);
    if (req.path.startsWith('/api/') && req.get('x-wordmaster-scope') !== req.account.id) {
      return res.status(409).json({ error: '登录账号已更换，请刷新页面。' });
    }
    next();
  });

  app.get(/^\/practice$/i, (_req, res) => res.redirect(308, '/practice/'));
  app.get(/^\/(?:[a-z0-9_/-]*\/)?(?:[a-z0-9_-]+\.html)?$/i, (req, res, next) => {
    const file = path.join(staticDir, req.path.endsWith('/') ? req.path + 'index.html' : req.path);
    fs.readFile(file, 'utf8', (error, html) => {
      if (error?.code === 'ENOENT' || error?.code === 'EISDIR') return next();
      if (error) return next(error);
      res.type('html').send(html.replace(/<head[^>]*>/i, '$&<script src="/account/context.js"></script>'));
    });
  });
  app.use('/shared', express.static(path.resolve(__dirname, '../shared'), staticCacheOpts));
  app.use(express.static(staticDir, staticCacheOpts));
  app.use((req, res, next) => {
    if (!req.path.startsWith('/api/')) return next();
    const account = appFor(req.account.id);
    account.busy++;
    res.once('close', () => account.busy--);
    account.app(req, res, next);
  });
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    console.error('[hosted]', error.message);
    res.status(error.status || 500).json({ error: '请求未完成，请稍后再试。' });
  });
  return { app, close() {
    for (const entry of apps.values()) entry.db.close();
    db.close();
  } };
}

if (require.main === module) {
  const directory = process.env.WORDMASTER_WEB_DATA;
  const origin = process.env.WORDMASTER_WEB_ORIGIN;
  if (!directory || !origin || new URL(origin).origin !== origin) throw Error('请配置网站地址和独立数据目录');
  createHostedApp({ directory, origin, cinema: process.env.WORDMASTER_WEB_CINEMA === '1', emailRegistration: smtpRegistration() })
    .then(({ app }) => app.listen(Number(process.env.PORT || 3456), '127.0.0.1'))
    .catch(error => { console.error(error); process.exitCode = 1; });
}

module.exports = { createHostedApp };
