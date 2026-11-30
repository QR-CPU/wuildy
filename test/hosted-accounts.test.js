'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { once } = require('node:events');
const { DatabaseSync } = require('node:sqlite');
const { scryptSync } = require('node:crypto');
const { createHostedApp } = require('../app/hosted');

test('hosted signup keeps learning data separate and protects authenticated writes', async () => {
  const origin = 'https://wordmaster.example';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moci-account-test-'));
  const { app, close } = await createHostedApp({ directory: dir, origin });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  const request = (endpoint, { session, method = 'GET', body, incomingOrigin = origin, scope } = {}) => fetch(url + endpoint, {
    method, redirect: 'manual',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(session ? { Cookie: session.cookie, 'X-WordMaster-Scope': scope ?? session.id } : {}),
      Origin: incomingOrigin
    },
    body: body ? JSON.stringify(body) : undefined
  });
  async function register(username) {
    const response = await request('/api/account/register', { method: 'POST', body: { username, password: 'example test phrase 987' } });
    assert.equal(response.status, 200);
    const header = response.headers.get('set-cookie');
    assert.match(header, /^__Host-moci=[a-f0-9]{64};.*HttpOnly; Secure; SameSite=Lax/);
    const cookie = header.split(';')[0];
    const script = await request('/account/context.js', { session: { cookie, id: '' } });
    const match = (await script.text()).match(/window\.mociAccount = (\{[^\n]+\});/);
    return { cookie, ...JSON.parse(match[1]) };
  }
  try {
    const guest = await request('/');
    assert.equal(guest.status, 302);
    assert.equal(guest.headers.get('location'), '/account');
    assert.equal((await request('/api/books')).status, 401);
    assert.match(await (await request('/account')).text(), /登录墨词/);
    const alice = await register('reader-one');
    const bob = await register('reader-two');
    assert.notEqual(alice.id, bob.id);
    assert.equal((await request('/api/books', { session: bob, scope: alice.id })).status, 409);
    assert.equal((await request('/api/backup', { session: alice })).status, 404);
    assert.equal((await request('/api/cinema/bt', { session: alice })).status, 404);
    assert.match(await (await request('/', { session: alice })).text(), /\/account\/context\.js/);
    assert.match(await (await request('/adventure/boss.html', { session: alice })).text(), /\/account\/context\.js/);
    assert.equal((await request('/api/books', {
      session: alice, method: 'POST', body: { name: 'Cross-site' }, incomingOrigin: 'https://unrelated.example'
    })).status, 403);
    const result = await request('/api/books', { session: alice, method: 'POST', body: { name: 'Alice only' } });
    assert.equal(result.status, 201);
    assert.ok((await (await request('/api/books', { session: alice })).json()).some(book => book.name === 'Alice only'));
    assert.ok(!(await (await request('/api/books', { session: bob })).json()).some(book => book.name === 'Alice only'));
    const collected = await request('/api/desktop/training/vocabulary', {
      session: alice, method: 'POST', body: { entries: [{ word: 'rehearse', translation: '排练' }] }
    });
    assert.equal(collected.status, 200);
    assert.equal((await collected.json()).added, 1);
    const bobTraining = await request('/api/desktop/training', { session: bob });
    assert.equal((await bobTraining.json()).vocabulary, null);
    const logout = await fetch(url + '/api/account/logout', {
      method: 'POST', redirect: 'manual',
      headers: { Cookie: alice.cookie, Origin: origin }, body: new URLSearchParams({ scope: alice.id })
    });
    assert.equal(logout.status, 303);
    assert.equal((await request('/api/books', { session: alice })).status, 401);
  } finally {
    await new Promise(resolve => server.close(resolve));
    close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('email signup verifies a one-time code and preserves old username login', async () => {
  const origin = 'https://wordmaster.example';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moci-email-test-'));
  const old = new DatabaseSync(path.join(dir, 'accounts.db'));
  old.exec('CREATE TABLE accounts (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, key TEXT NOT NULL)');
  const password = 'a test password longer than ten';
  old.prepare('INSERT INTO accounts VALUES(?,?,?,?)')
    .run('legacy-id', 'legacy-reader', 'old-salt', scryptSync(password, 'old-salt', 64).toString('hex'));
  old.close();
  const messages = [];
  const { app, close } = await createHostedApp({
    directory: dir, origin, emailRegistration: {
      dayLimit: 2,
      sendCode: async (email, code) => { messages.push({ email, code }); }
    }
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  const post = (endpoint, body, incomingOrigin = origin) => fetch(url + '/api/account/' + endpoint, {
    method: 'POST', headers: { Origin: incomingOrigin, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  try {
    assert.match(await (await fetch(url + '/account')).text(), /data-email-registration="true"/);
    assert.equal((await post('login', { username: 'legacy-reader', password })).status, 200);
    assert.equal((await post('register', { username: 'bypass-reader', password })).status, 400);
    assert.equal((await post('register/code', { email: 'first@example.com' }, 'https://other.example')).status, 403);
    assert.equal((await post('register/code', { email: 'bad address@example.com' })).status, 400);
    assert.equal((await post('register/code', { email: ' First@Example.COM ' })).status, 200);
    assert.equal(messages[0].email, 'first@example.com');
    assert.equal((await post('register/code', { email: 'first@example.com' })).status, 429);
    const wrong = messages[0].code === '000000' ? '999999' : '000000';
    assert.equal((await post('register', { email: 'first@example.com', code: wrong, password })).status, 400);
    const account = { email: 'first@example.com', code: messages[0].code, password };
    const concurrent = await Promise.all([post('register', account), post('register', account)]);
    assert.equal(concurrent.filter(response => response.status === 200).length, 1);
    const signIn = await post('login', { username: 'FIRST@example.com', password });
    assert.equal(signIn.status, 200);
    const cookie = signIn.headers.get('set-cookie').split(';')[0];
    const context = await (await fetch(url + '/account/context.js', { headers: { Cookie: cookie } })).text();
    assert.doesNotMatch(context, /first@example.com/);
    assert.match(context, /墨词读者/);
    assert.equal((await post('register', account)).status, 400);
    assert.equal((await post('register/code', { email: account.email })).status, 200);
    assert.equal(messages.length, 1);
    assert.equal((await post('register/code', { email: 'second@example.com' })).status, 200);
    assert.equal((await post('register/code', { email: 'third@example.com' })).status, 503);
    assert.equal(messages.length, 2);
  } finally {
    await new Promise(resolve => server.close(resolve));
    close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
