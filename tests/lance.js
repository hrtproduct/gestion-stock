// Démarre un vrai serveur sur une base vide et jetable.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
module.exports = async port => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stock-')); let p, sortie = '';
  const demarre = () => new Promise((ok, ko) => { sortie = ''; p = spawn(process.execPath, [path.join(__dirname, '../serveur.js')], { env: { ...process.env, PORT: port, DONNEES: dir } }); p.stderr.on('data', b => { if (!/ExperimentalWarning|trace-warnings/.test(b)) process.stderr.write(b); }); p.stdout.on('data', b => { sortie += b; if (sortie.endsWith('\n\n')) ok(); }); p.on('exit', ko); });
  await demarre(); const arrete = () => new Promise(r => { p.removeAllListeners('exit'); p.on('exit', r); p.kill(); });
  return { url: 'http://localhost:' + port, code: /installation : (\w+)/.exec(sortie)[1], redemarre: async () => { await arrete(); await demarre(); }, fin: async () => { await arrete(); fs.rmSync(dir, { recursive: true }); } }; };
