// Conditions d’un hébergeur : code choisi, HTTPS devant le serveur, icône d’application.
const assert = require('assert'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
(async () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stock-')), p = spawn(process.execPath, ['serveur.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: 8134, DONNEES: dir, CODE_INSTALLATION: 'Mon-Code' } }); let s = ''; p.stdout.on('data', b => s += b);
  const U = 'http://localhost:8134', post = (code, h = {}) => fetch(U + '/api/installer', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-proto': 'https', ...h }, body: JSON.stringify({ code, nom: 'A', identifiant: 'a', mdp: 'motdepasse1' }) });
  try { for (let k = 0; k < 50 && !s; k++) await new Promise(r => setTimeout(r, 100));
    assert(!/mon-code/i.test(s)); assert.equal((await fetch(U + '/api/etat')).status, 200); assert.equal((await post('')).status, 400);
    const r = await post('mon-code'); assert.equal(r.status, 200); assert(/Secure/.test(r.headers.get('set-cookie'))); assert.equal((await post('mon-code')).status, 400);
    const m = await (await fetch(U + '/app.webmanifest')).json(); for (const i of m.icons) assert.equal((await fetch(U + '/' + i.src)).headers.get('content-type'), 'image/png'); console.log('en ligne ok');
  } finally { p.kill(); await new Promise(r => p.on('exit', r)); fs.rmSync(dir, { recursive: true }); } })().catch(e => { console.error(e); process.exit(1); });
