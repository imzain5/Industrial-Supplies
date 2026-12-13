// Every inline <script> must be allowed by a hash in vercel.json, or browsers will block it in production.
// If you change one, recompute: echo -n '<script body>' | openssl dgst -sha256 -binary | base64
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
test('inline scripts match the Content-Security-Policy hashes', () => {
  const csp = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).headers[0].headers
    .find(h => h.key === 'Content-Security-Policy').value;
  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(root, f), 'utf8');
    for (const [, body] of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
      const h = crypto.createHash('sha256').update(body).digest('base64');
      assert.ok(csp.includes("'sha256-" + h + "'"), f + ' has an inline script that the policy does not allow');
    }
    assert.ok(!/\son[a-z]+="/i.test(html.replace(/<meta[^>]*>/g, '')), f + ' uses an inline event handler, which the policy blocks');
  }
});
