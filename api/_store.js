// Enquiry storage on Upstash Redis (Vercel Marketplace), spoken to over its REST API, so no packages are needed.
// Files starting with "_" in /api are not served as endpoints.
const crypto = require('crypto');
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ready = Boolean(URL_ && TOKEN);
const STAGES = ['new', 'quoting', 'quoted', 'won', 'lost'];
// Attachments expire so the free database (about 256 MB) cannot fill up and start refusing new enquiries.
const FILE_DAYS = 180;
const ID = /^IS-\d{6}-[0-9A-F]{4}(?:[0-9A-F]{2})?$/;

async function call(path, body) {
  const r = await fetch(URL_ + path, {method: 'POST', signal: AbortSignal.timeout(10000),
    headers: {Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  const j = await r.json();
  if (!r.ok || j.error) throw new Error('store');
  return j;
}
const cmd = async (...c) => (await call('', c)).result;
const pipe = async cmds => (await call('/pipeline', cmds)).map(x => { if (x.error) throw new Error('store'); return x.result; });

const clip = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
function newRef() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const tail = crypto.randomBytes(3).toString('hex').toUpperCase();
  return 'IS-' + String(d.getUTCFullYear()).slice(2) + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + '-' + tail;
}
function cleanLines(lines) {
  if (!Array.isArray(lines)) return [];
  return lines.slice(0, 200).map(l => ({
    key: /^[a-z0-9-]{1,40}$/.test(l && l.key) ? l.key : '',
    name: clip(l && l.name, 120), type: clip(l && l.type, 120), note: clip(l && l.note, 400),
    qty: Number.isFinite(+l?.qty) ? +l.qty : 0, unit: clip(l && l.unit, 30)
  })).filter(l => l.name || l.note);
}

async function save(input, files = []) {
  const id = newRef(), at = Date.now();
  const e = {
    id, at, source: input.source === 'manual' ? 'manual' : 'website',
    via: clip(input.via, 30), topic: clip(input.topic, 60) || 'Material quotation',
    name: clip(input.name, 140), email: clip(input.email, 254), company: clip(input.company, 140), phone: clip(input.phone, 60),
    message: clip(input.message, 70000), lines: cleanLines(input.lines),
    date: clip(input.date, 20), location: clip(input.location, 140),
    files: files.map(f => ({name: f.filename, size: Math.round(f.content.length * 3 / 4)})),
    status: 'new', unread: input.source !== 'manual', notes: [], history: [{at, status: 'new'}]
  };
  if (files.length) e.filesUntil = at + FILE_DAYS * 864e5;
  const cmds = [['SET', 'is:e:' + id, JSON.stringify(e)], ['ZADD', 'is:idx', at, id]];
  files.forEach((f, n) => cmds.push(['SET', 'is:f:' + id + ':' + n, f.content, 'EX', FILE_DAYS * 86400]));
  try { await pipe(cmds); }
  catch (err) {
    // If the attachments were the problem (size or storage), keep the enquiry itself and say the files were not kept.
    if (!files.length) throw err;
    e.files = e.files.map(f => ({...f, dropped: true})); delete e.filesUntil;
    e.notes.push({at, text: 'The attached files could not be stored. Ask the customer to email them.'});
    await pipe([['SET', 'is:e:' + id, JSON.stringify(e)], ['ZADD', 'is:idx', at, id]]);
  }
  return e;
}
async function get(id) {
  if (!ID.test(id || '')) return null;
  const v = await cmd('GET', 'is:e:' + id);
  return v ? JSON.parse(v) : null;
}
async function list() {
  const ids = await cmd('ZREVRANGE', 'is:idx', 0, 999);
  if (!ids.length) return [];
  const vals = await cmd('MGET', ...ids.map(i => 'is:e:' + i));
  return vals.filter(Boolean).map(v => JSON.parse(v));
}
async function put(e) { await cmd('SET', 'is:e:' + e.id, JSON.stringify(e)); return e; }
async function remove(e) {
  const cmds = [['DEL', 'is:e:' + e.id], ['ZREM', 'is:idx', e.id]];
  e.files.forEach((_, n) => cmds.push(['DEL', 'is:f:' + e.id + ':' + n]));
  await pipe(cmds);
}
const file = (id, n) => cmd('GET', 'is:f:' + id + ':' + n);
// Fixed-window counter, used to slow down password guessing.
async function hit(key, limit, seconds) {
  const [n] = await pipe([['INCR', 'is:rl:' + key], ['EXPIRE', 'is:rl:' + key, seconds, 'NX']]);
  return n <= limit;
}
// Random signing secret kept in the store, used when ADMIN_SECRET is not set, so a session cookie can never be
// used to guess the password offline. Created once; deleting it signs everyone out.
let secret = '';
async function signingSecret() {
  if (secret) return secret;
  await cmd('SET', 'is:secret', crypto.randomBytes(32).toString('hex'), 'NX');
  return (secret = await cmd('GET', 'is:secret'));
}
module.exports = {ready, STAGES, FILE_DAYS, signingSecret, save, get, list, put, remove, file, hit, clip, cleanLines};
