// Run: node --test docs/*.test.cjs. Uses an in-memory stand-in for the Upstash REST API; nothing leaves the machine.
const test = require('node:test');
const assert = require('node:assert/strict');
const db = new Map();
let failBig = false;
function run([op, ...a]) {
  op = String(op).toUpperCase();
  if (op === 'SET') { if (a.includes('NX') && db.has(a[0])) return null; if (failBig && String(a[1]).length > 1000) throw new Error('too big'); db.set(a[0], String(a[1])); return 'OK'; }
  if (op === 'GET') return db.has(a[0]) ? db.get(a[0]) : null;
  if (op === 'MGET') return a.map(k => db.get(k) ?? null);
  if (op === 'DEL') return a.filter(k => db.delete(k)).length;
  if (op === 'INCR') { const v = (+db.get(a[0]) || 0) + 1; db.set(a[0], String(v)); return v; }
  if (op === 'EXPIRE' || op === 'ZADD' || op === 'ZREM') return 1;
  if (op === 'ZREVRANGE') return [...db.keys()].filter(k => k.startsWith('is:e:')).map(k => k.slice(5));
  throw new Error(op);
}
global.fetch = async (url, o) => {
  const body = JSON.parse(o.body);
  try {
    const out = url.endsWith('/pipeline') ? body.map(c => ({result: run(c)})) : {result: run(body)};
    return {ok: true, json: async () => out};
  } catch (e) { return {ok: false, json: async () => ({error: e.message})}; }
};
process.env.KV_REST_API_URL = 'http://store'; process.env.KV_REST_API_TOKEN = 't'; process.env.ADMIN_PASSWORD = 'correct horse';
delete process.env.ADMIN_SECRET; delete process.env.RESEND_API_KEY;
const admin = require('../api/admin.js'), enquiry = require('../api/enquiry.js'), store = require('../api/_store.js');
function call(fn, {method = 'GET', a, body, cookie, ip = '1.1.1.1', id, n} = {}) {
  return new Promise(resolve => {
    const headers = {'content-type': 'application/json', 'x-real-ip': ip, host: 'x.test'};
    if (cookie) headers.cookie = cookie;
    const res = {h: {}, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, status(c) { this.code = c; return this; },
      json(b) { resolve({code: this.code, body: b, h: this.h}); }, send(b) { resolve({code: this.code, body: b, h: this.h}); }};
    fn({method, headers, query: {a, id, n}, body}, res);
  });
}
const pdf = Buffer.from('%PDF-1.4 test file').toString('base64');

test('sign-in, signed cookie and tampering', async () => {
  assert.equal((await call(admin, {method: 'POST', a: 'login', body: {password: 'wrong'}})).code, 401);
  const ok = await call(admin, {method: 'POST', a: 'login', body: {password: 'correct horse'}});
  assert.equal(ok.code, 200);
  const cookie = ok.h['set-cookie'].split(';')[0];
  assert.match(ok.h['set-cookie'], /HttpOnly; Secure; SameSite=Strict/);
  assert.ok(db.get('is:secret'), 'a random signing secret is created when ADMIN_SECRET is absent');
  assert.equal((await call(admin, {a: 'me', cookie})).code, 200);
  assert.equal((await call(admin, {a: 'me', cookie: cookie.slice(0, -2) + 'xx'})).code, 401);
  const far = cookie.replace(/=(\d+)\./, (_, e) => '=' + (+e + 999999) + '.');
  assert.equal((await call(admin, {a: 'me', cookie: far})).code, 401);
});

test('password guessing is limited per address', async () => {
  let last;
  for (let i = 0; i < 9; i++) last = await call(admin, {method: 'POST', a: 'login', body: {password: 'x' + i}, ip: '9.9.9.9'});
  assert.equal(last.code, 429);
});

test('enquiry is kept even if its attachments cannot be stored', async () => {
  failBig = true;
  const big = Buffer.concat([Buffer.from('%PDF-1.4'), Buffer.alloc(2000)]).toString('base64');
  const r = await call(enquiry, {method: 'POST', body: {topic: 'Material quotation', name: 'A', email: 'a@b.co', message: 'HF alky', files: [{filename: 'a.pdf', content: big}]}});
  failBig = false;
  assert.equal(r.code, 200);
  const e = await store.get(r.body.ref);
  assert.match(e.id, /^IS-\d{6}-[0-9A-F]{6}$/);
  assert.equal(e.files[0].dropped, true);
  assert.equal(e.notes.length, 1);
});

test('attachments download, older references still open', async () => {
  const r = await call(enquiry, {method: 'POST', body: {topic: 'Material quotation', name: 'B', email: 'b@b.co', message: 'x', files: [{filename: 'spec.pdf', content: pdf}]}});
  const e = await store.get(r.body.ref);
  assert.ok(e.filesUntil > Date.now());
  const ok = await call(admin, {method: 'POST', a: 'login', body: {password: 'correct horse'}, ip: '2.2.2.2'});
  const cookie = ok.h['set-cookie'].split(';')[0];
  const f = await call(admin, {a: 'file', id: e.id, n: '0', cookie});
  assert.equal(f.code, 200);
  assert.equal(Buffer.from(f.body).toString().slice(0, 8), '%PDF-1.4');
  db.set('is:e:IS-240101-ABCD', JSON.stringify({...e, id: 'IS-240101-ABCD'}));
  assert.ok(await store.get('IS-240101-ABCD'));
  assert.equal(await store.get('IS-240101-ABC'), null);
});
