// Lit la première feuille d’un fichier .xlsx avec ce que le navigateur sait déjà faire : aucun programme extérieur.
self.lisExcel = async tampon => {
  const refus = m => { throw { saisie: m }; }, u8 = new Uint8Array(tampon), v = new DataView(tampon), MAX = 80e6; let total = 0;
  if (u8.length < 22 || v.getUint32(0, true) !== 0x04034b50) refus('Ce fichier n’est pas un Excel « .xlsx ». Dans Excel, choisissez « Enregistrer sous », puis « Classeur Excel (.xlsx) ».');
  let fin = u8.length - 22; while (fin > 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
  const abime = 'Ce fichier Excel est abîmé. Enregistrez-le de nouveau, puis réessayez.'; if (v.getUint32(fin, true) !== 0x06054b50 || v.getUint32(fin + 16, true) >= fin) refus(abime);
  const F = {}, texte = new TextDecoder(); let p = v.getUint32(fin + 16, true);
  for (let n = v.getUint16(fin + 10, true); n-- && v.getUint32(p, true) === 0x02014b50;) { const l = v.getUint16(p + 28, true); F[texte.decode(u8.subarray(p + 46, p + 46 + l))] = { mode: v.getUint16(p + 10, true), taille: v.getUint32(p + 20, true), debut: v.getUint32(p + 42, true) }; p += 46 + l + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  const xml = async nom => {
    const f = F[nom]; if (!f) return null; const d = f.debut + 30 + v.getUint16(f.debut + 26, true) + v.getUint16(f.debut + 28, true), brut = u8.subarray(d, d + f.taille); let s;
    if (f.mode === 0) s = texte.decode(brut); else if (f.mode === 8) {
      const lit = new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), dec = new TextDecoder(); s = '';
      for (let r; !(r = await lit.read()).done;) { total += r.value.length; if (total > MAX) { lit.cancel(); refus('Ce fichier est trop gros. Gardez seulement la feuille des articles.'); } s += dec.decode(r.value, { stream: true }); } s += dec.decode();
    } else refus(abime);
    return new DOMParser().parseFromString(s, 'application/xml');
  };
  try {
    const T = (e, n) => [...e.getElementsByTagNameNS('*', n)], bout = e => T(e, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent.replace(/_x000D_/g, '')).join('');
    const c = await xml('xl/workbook.xml'), id = [...T(c, 'sheet')[0].attributes].find(a => a.localName === 'id' && a.prefix).value, cible = T(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').find(r => r.getAttribute('Id') === id).getAttribute('Target');
    const S = await xml('xl/sharedStrings.xml'), mots = S ? T(S, 'si').map(bout) : [], L = [];
    for (const r of T(await xml(cible.startsWith('/') ? cible.slice(1) : 'xl/' + cible), 'row')) {
      const l = []; let k = 0;
      for (const x of T(r, 'c')) {
        const ref = /^[A-Z]+/.exec(x.getAttribute('r') || ''); if (ref) k = [...ref[0]].reduce((a, y) => a * 26 + y.charCodeAt(0) - 64, 0) - 1; if (k > 500) break;
        const t = x.getAttribute('t'), val = T(x, 'v')[0]?.textContent ?? ''; l[k++] = t === 's' ? mots[val] ?? '' : t === 'inlineStr' ? bout(x) : t === 'e' ? '' : t || val === '' ? val : String(Number(val));
      }
      L.push(Array.from(l, x => x ?? ''));
    }
    return L;
  } catch (e) { if (e?.saisie) throw e; refus(abime); }
};
