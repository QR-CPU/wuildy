'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const codeLifetime = 10 * 60_000;
const resendDelay = 60_000;
const hour = 60 * 60_000;

function normalizeIdentityInput(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/\u3002/g, '.')
    .replace(/\u3000/g, ' ')
    .trim();
}

function normalizeEmail(value) {
  if (typeof value !== 'string') return '';
  const email = normalizeIdentityInput(value).toLowerCase();
  if (email.length > 254) return '';
  const [local, domain, extra] = email.split('@');
  if (extra !== undefined || !local || local.length > 64 ||
      !/^[a-z0-9_+!#$%&'*=/?^`{|}~-]+(?:\.[a-z0-9_+!#$%&'*=/?^`{|}~-]+)*$/.test(local)) return '';
  const labels = domain?.split('.') || [];
  return labels.length > 1 && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ? email : '';
}

function smtpRegistration(env = process.env) {
  const { WORDMASTER_SMTP_HOST: host, WORDMASTER_SMTP_USER: user, WORDMASTER_SMTP_PASSWORD_FILE: passwordFile } = env;
  if (!host && !user && !passwordFile) return undefined;
  if (!host || !normalizeEmail(user) || !passwordFile) throw Error('发信配置不完整');
  const pass = fs.readFileSync(passwordFile, 'utf8').trimEnd();
  if (!pass) throw Error('SMTP 密码文件为空');
  const transport = require('nodemailer').createTransport({
    host, port: 465, secure: true,
    auth: { user, pass },
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
    disableFileAccess: true, disableUrlAccess: true
  });
  return {
    async sendCode(email, code, purpose = 'register') {
      const isReset = purpose === 'reset';
      const result = await transport.sendMail({
        from: { name: '墨词 WordMaster', address: user },
        to: { address: email },
        subject: isReset ? '墨词找回密码验证码' : '墨词邮箱注册验证码',
        text: isReset
          ? `你正在重置墨词账号密码，验证码是 ${code}，10 分钟内有效。若非本人操作，请忽略此邮件，你的密码不会被修改。`
          : `你的墨词注册验证码是 ${code}，10 分钟内有效。若你没有发起注册，请忽略此邮件。`
      });
      if (result.accepted.length !== 1) throw Error('验证码邮件未被接受');
    }
  };
}

function readKey(directory) {
  const file = path.join(directory, 'registration-email.key');
  try {
    fs.writeFileSync(file, crypto.randomBytes(32), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  const key = fs.readFileSync(file);
  if (key.length !== 32) throw Error('验证码密钥文件不完整');
  return key;
}

function createEmailVerification(db, directory, { sendCode, dayLimit = 200, totalLimit = 2000 }) {
  const key = readKey(directory);
  const digest = (...parts) => crypto.createHmac('sha256', key).update(JSON.stringify(parts)).digest('hex');
  db.exec(`
    CREATE TABLE IF NOT EXISTS registration_codes (
      email TEXT PRIMARY KEY, signature TEXT NOT NULL, expires INTEGER NOT NULL, failures INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS registration_mail_events (
      id INTEGER PRIMARY KEY, address TEXT NOT NULL, network TEXT NOT NULL, sent INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS registration_mail_address ON registration_mail_events(address, sent);
    CREATE INDEX IF NOT EXISTS registration_mail_network ON registration_mail_events(network, sent);
    CREATE INDEX IF NOT EXISTS registration_mail_sent ON registration_mail_events(sent);
  `);
  const stats = {
    total: db.prepare('SELECT COUNT(*) AS count FROM registration_mail_events'),
    day: db.prepare('SELECT COUNT(*) AS count FROM registration_mail_events WHERE sent > ?'),
    sender: db.prepare('SELECT COUNT(*) AS count FROM registration_mail_events WHERE network = ? AND sent > ?'),
    address: db.prepare('SELECT COUNT(*) AS count, MAX(sent) AS latest FROM registration_mail_events WHERE address = ? AND sent > ?')
  };
  const insertEvent = db.prepare('INSERT INTO registration_mail_events(address,network,sent) VALUES(?,?,?)');
  const makeCode = db.prepare(`INSERT INTO registration_codes(email,signature,expires) VALUES(?,?,?)
    ON CONFLICT(email) DO UPDATE SET signature=excluded.signature, expires=excluded.expires, failures=0`);
  const getCode = db.prepare('SELECT signature FROM registration_codes WHERE email=? AND expires>? AND failures<5');
  const recordFailure = db.prepare('UPDATE registration_codes SET failures=failures+1 WHERE email=? AND signature=?');
  const eraseExpired = db.prepare('DELETE FROM registration_codes WHERE expires<=?');
  const consume = db.prepare('DELETE FROM registration_codes WHERE email=? AND signature=? AND expires>? AND failures<5');
  const remove = db.prepare('DELETE FROM registration_codes WHERE email=? AND signature=?');

  const storageKey = (email, purpose = 'register') => purpose === 'register' ? email : `${purpose}:${email}`;
  const codeSignature = (email, code, purpose = 'register') => purpose === 'register'
    ? digest('code', email, code)
    : digest('code', purpose, email, code);

  return {
    async send(email, ip, purpose = 'register') {
      const now = Date.now();
      const address = digest('address', email);
      const network = digest('network', ip);
      const code = String(crypto.randomInt(1_000_000)).padStart(6, '0');
      const signature = codeSignature(email, code, purpose);
      const bucket = storageKey(email, purpose);
      db.exec('BEGIN IMMEDIATE');
      try {
        const previous = stats.address.get(address, now - hour);
        if (stats.total.get().count >= totalLimit || stats.day.get(now - 24 * hour).count >= dayLimit) return 'budget';
        if (previous.count >= 5 || now - (previous.latest ?? 0) < resendDelay ||
            stats.sender.get(network, now - hour).count >= 10) return 'limited';
        eraseExpired.run(now);
        insertEvent.run(address, network, now);
        makeCode.run(bucket, signature, now + codeLifetime);
        db.exec('COMMIT');
      } finally {
        if (db.isTransaction) db.exec('ROLLBACK');
      }
      try {
        await sendCode(email, code, purpose);
        return 'sent';
      } catch {
        remove.run(bucket, signature);
        return 'failed';
      }
    },
    check(email, code, purpose = 'register') {
      const bucket = storageKey(email, purpose);
      const row = getCode.get(bucket, Date.now());
      if (!row) return '';
      const signature = codeSignature(email, code, purpose);
      if (crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(row.signature, 'hex'))) return signature;
      recordFailure.run(bucket, row.signature);
      return '';
    },
    consume(email, signature, purpose = 'register') {
      return consume.run(storageKey(email, purpose), signature, Date.now()).changes === 1;
    }
  };
}

module.exports = { createEmailVerification, normalizeEmail, normalizeIdentityInput, smtpRegistration };
