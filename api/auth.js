// Login for the admin panel (/admin), with a username and password instead
// of a GitHub account. The Log in button of /admin opens this page. On a correct
// username and password it hands the panel a GitHub token that can only
// change this repository.
//
// Set in Vercel → Project → Settings → Environment Variables:
//   CMS_USERNAME      the username
//   CMS_PASSWORD      the password
//   CMS_GITHUB_TOKEN  a fine-grained GitHub token for this repository only,
//                     with "Contents: Read and write"
// None of these are stored in the code.

import crypto from 'node:crypto';

const same = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

const page = (body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Admin login</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff;color:#000;font:16px/1.4 Arial,Helvetica,sans-serif}
form{width:min(320px,90vw);display:grid;gap:12px}
h1{font-size:16px;font-weight:400;text-transform:uppercase;letter-spacing:.02em;margin:0 0 8px}
label{display:grid;gap:4px;font-size:13px}
input{font:inherit;padding:10px;border:1px solid #000;border-radius:0}
button{font:inherit;padding:10px;border:0;background:#000;color:#fff;cursor:pointer}
.err{color:#000;font-size:13px;border-left:2px solid #000;padding-left:8px}
</style></head><body>${body}</body></html>`;

const form = (error) =>
  page(`<form method="post">
<h1>Fatmir Mustafa Karllo · Admin</h1>
${error ? `<p class="err">${error}</p>` : ''}
<label>Username<input name="username" autocomplete="username" required autofocus></label>
<label>Password<input name="password" type="password" autocomplete="current-password" required></label>
<button type="submit">Log in</button>
</form>`);

// After a correct login: save the session where Decap CMS looks for it
// (this page is on the same site as /admin) and go back to the panel.
// When opened as a popup, also send Decap the handshake it waits for.
const success = (token) => {
  const user = JSON.stringify({ token, backendName: 'github' });
  const message = 'authorization:github:success:' + JSON.stringify({ token, provider: 'github' });
  return page(`<p>Logged in…</p>
<script>
(function () {
  try { localStorage.setItem('decap-cms-user', ${JSON.stringify(user)}); } catch (e) {}
  var opener = window.opener;
  if (!opener) { window.location.replace('/admin/'); return; }
  var message = ${JSON.stringify(message)};
  function receive(e) {
    if (e.origin !== window.location.origin) return;
    opener.postMessage(message, e.origin);
    window.removeEventListener('message', receive);
    setTimeout(function () { window.close(); }, 300);
  }
  window.addEventListener('message', receive);
  opener.postMessage('authorizing:github', window.location.origin);
  // If the panel does not answer, go there in this window instead
  setTimeout(function () { window.location.replace('/admin/'); }, 4000);
})();
</script>`);
};

const readBody = (req) =>
  new Promise((resolve) => {
    if (req.body !== undefined) {
      resolve(typeof req.body === 'string' ? new URLSearchParams(req.body) : new URLSearchParams(req.body));
      return;
    }
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(new URLSearchParams(data)));
  });

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');

  const { CMS_USERNAME, CMS_PASSWORD, CMS_GITHUB_TOKEN } = process.env;
  if (!CMS_USERNAME || !CMS_PASSWORD || !CMS_GITHUB_TOKEN) {
    res.statusCode = 500;
    res.end(page('<p>The admin login is not set up yet (missing settings in Vercel).</p>'));
    return;
  }

  if (req.method !== 'POST') {
    res.end(form());
    return;
  }

  const body = await readBody(req);
  const okUser = same(body.get('username') || '', CMS_USERNAME);
  const okPass = same(body.get('password') || '', CMS_PASSWORD);
  if (!(okUser && okPass)) {
    // Slow down repeated guessing
    await new Promise((r) => setTimeout(r, 1500));
    res.statusCode = 401;
    res.end(form('Wrong username or password.'));
    return;
  }

  res.end(success(CMS_GITHUB_TOKEN));
}
