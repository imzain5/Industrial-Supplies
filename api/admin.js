// Private enquiry desk. One shared password (ADMIN_PASSWORD, set in Vercel). A signed, HttpOnly cookie keeps
// the session for 12 hours; changing the password signs everyone out.
const crypto = require('crypto');
const store = require('./_store');
const COOKIE = 'is_admin', TTL = 12 * 3600;
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
// The signing key mixes the password with a secret the browser never sees (ADMIN_SECRET, or a random one kept in
// the store), so a stolen cookie cannot be used to test password guesses offline.
const key = async () => sha('is-admin:' + (process.env.ADMIN_SECRET || await store.signingSecret()) + ':' + process.env.ADMIN_PASSWORD);
const sign = async exp => exp + '.' + crypto.createHmac('sha256', await key()).update(String(exp)).digest('base64url');
async function authed(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)is_admin=([^;]+)/);
  if (!m || !process.env.ADMIN_PASSWORD) return false;
  const [exp] = m[1].split('.');
  if (!/^\d+$/.test(exp) || +exp < Date.now() / 1000 || +exp > Date.now() / 1000 + TTL + 60) return false;
  const a = Buffer.from(m[1]), b = Buffer.from(await sign(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const clientIp = req => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
const cookie = (v, age) => `${COOKIE}=${v}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

module.exports = async function admin(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const end = (code, body) => res.status(code).json(typeof body === 'string' ? {message: body} : body);
  const a = String(req.query.a || '');
  if (!store.ready || !process.env.ADMIN_PASSWORD) return end(503, {setup: true, message: 'The enquiry desk is not set up yet.'});
  if (req.method === 'POST') {
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return end(415, 'Expected JSON.');
    if (req.headers.origin && req.headers.origin !== 'https://' + req.headers.host) return end(403, 'Invalid origin.');
  }
  const body = req.body || {};
  try {
    if (a === 'login' && req.method === 'POST') {
      // Per connection, plus a ceiling across all connections against guessing spread over many addresses.
      if (!(await store.hit('login:' + clientIp(req), 8, 900)) || !(await store.hit('login:all', 60, 900)))
        return end(429, 'Too many attempts. Try again in 15 minutes.');
      if (typeof body.password !== 'string' || body.password.length > 200) return end(401, 'That password is not right.');
      const ok = crypto.timingSafeEqual(sha(body.password || ''), sha(process.env.ADMIN_PASSWORD));
      if (!ok) return end(401, 'That password is not right.');
      res.setHeader('Set-Cookie', cookie(await sign(Math.floor(Date.now() / 1000) + TTL), TTL));
      return end(200, {ok: true});
    }
    if (a === 'logout') { res.setHeader('Set-Cookie', cookie('', 0)); return end(200, {ok: true}); }
    if (!(await authed(req))) return end(401, {auth: false, message: 'Sign in to continue.'});

    if (a === 'me') return end(200, {ok: true});
    if (a === 'list' && req.method === 'GET') return end(200, {items: await store.list()});
    if (a === 'file' && req.method === 'GET') {
      const e = await store.get(req.query.id), n = +req.query.n;
      if (!e || !Number.isInteger(n) || !e.files[n]) return end(404, 'Not found.');
      const data = e.files[n].dropped ? null : await store.file(e.id, n);
      if (!data) return end(404, e.files[n].dropped ? 'This file was not stored. Ask the customer to email it.'
        : 'This file is no longer stored. Attachments are kept for ' + store.FILE_DAYS + ' days.');
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'attachment; filename="' + e.files[n].name.replace(/[^\w.-]/g, '_') + '"');
      return res.status(200).send(Buffer.from(data, 'base64'));
    }
    if (req.method !== 'POST') return end(405, 'Not allowed.');

    if (a === 'create') {
      if (!store.clip(body.name, 140) && !store.clip(body.company, 140)) return end(400, 'Add a name or company.');
      const via = ['Phone', 'WhatsApp', 'Email', 'Walk-in', 'Other'].includes(body.via) ? body.via : 'Other';
      return end(200, {item: await store.save({...body, source: 'manual', via})});
    }
    const e = await store.get(body.id);
    if (!e) return end(404, 'That enquiry no longer exists.');
    if (a === 'update') {
      if (body.status !== undefined) {
        if (!store.STAGES.includes(body.status)) return end(400, 'Unknown stage.');
        if (body.status !== e.status) { e.status = body.status; e.history.push({at: Date.now(), status: body.status}); }
      }
      if (body.read === true) e.unread = false;
      if (body.read === false) e.unread = true;
      const note = store.clip(body.note, 4000);
      if (note) e.notes.push({at: Date.now(), text: note});
      if (body.value !== undefined) { const v = +body.value; e.value = Number.isFinite(v) && v >= 0 ? v : 0; }
      return end(200, {item: await store.put(e)});
    }
    if (a === 'delete') { await store.remove(e); return end(200, {ok: true}); }
    return end(404, 'Unknown action.');
  } catch {
    return end(502, 'The enquiry store did not answer. Try again.');
  }
};
