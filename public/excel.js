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
// Écrit un vrai fichier Excel : titres fixes, filtres, colonnes à la bonne largeur, vraies dates et vrais nombres.
// colonnes : [titre, largeur, genre], genre « date », « heure » ou rien. Une colonne toujours vide n’est pas écrite.
self.ecrisExcel = (feuille, colonnes, lignes) => {
  const plein = colonnes.map((_, k) => lignes.some(l => l[k] !== undefined && l[k] !== null && l[k] !== '')), C = colonnes.filter((_, k) => plein[k]), R = lignes.map(l => l.filter((_, k) => plein[k]));
  const x = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const col = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const jour = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 25569, mot = (ref, s, v) => `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  const cel = (v, k, r) => { const ref = col(k) + r, g = C[k][2]; if (v === undefined || v === null || v === '') return `<c r="${ref}" s="2"/>`;
    if (g === 'date') return `<c r="${ref}" s="3"><v>${jour(new Date(v))}</v></c>`; if (g === 'heure') { const d = new Date(v); return `<c r="${ref}" s="4"><v>${(d.getHours() * 60 + d.getMinutes()) / 1440}</v></c>`; }
    return typeof v === 'number' && isFinite(v) ? `<c r="${ref}" s="5"><v>${v}</v></c>` : mot(ref, 2, v); };
  const zone = `A1:${col(C.length - 1)}${R.length + 1}`, fixe = zone.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2'), N = 'http://schemas.openxmlformats.org/', M = N + 'spreadsheetml/2006/main';
  const bord = '<border><left/><right/><top/><bottom style="thin"><color rgb="FFD0D7DE"/></bottom><diagonal/></border>', xf = (nf, f, fi, b, al) => `<xf numFmtId="${nf}" fontId="${f}" fillId="${fi}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"${al}/></xf>`;
  const F = {
    '[Content_Types].xml': `<Types xmlns="${N}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="rId1" Type="${N}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${M}" xmlns:r="${N}officeDocument/2006/relationships"><sheets><sheet name="${x(feuille)}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${x(feuille)}'!${fixe}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'${x(feuille)}'!$1:$1</definedName></definedNames></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="rId1" Type="${N}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${N}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `<styleSheet xmlns="${M}"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="hh:mm"/></numFmts><fonts count="2"><font><sz val="12"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B57A4"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>${bord}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(0, 1, 2, 0, ' wrapText="1"')}${xf(0, 0, 0, 1, ' wrapText="1"')}${xf(164, 0, 0, 1, ' horizontal="left"')}${xf(165, 0, 0, 1, ' horizontal="left"')}${xf(0, 0, 0, 1, ' horizontal="right" indent="1"')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${M}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="${zone}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${C.map((c, k) => `<col min="${k + 1}" max="${k + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1" ht="36" customHeight="1">${C.map((c, k) => mot(col(k) + 1, 1, c[0])).join('')}</row>${R.map((l, i) => `<row r="${i + 2}">${l.map((v, k) => cel(v, k, i + 2)).join('')}</row>`).join('')}</sheetData><autoFilter ref="${zone}"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>` };
  return archive(F);
};
// Même tableau que la « Feuille article » de l’ERP (Navision) : titres en ligne 3, colonnes, ordre et noms identiques.
self.ecrisErp = (titre, lignes) => {
  const N = 'http://schemas.openxmlformats.org/', M = N + 'spreadsheetml/2006/main', O = N + 'officeDocument/2006/relationships', P = N + 'package/2006/';
  const C = [['Date comptabilisation', 23, 1], ['Type écriture', 17, 0], ['N° document', 15, 2], ['N° article', 13, 2], ['Quantité', 11, 0], ['Désignation', 55, 2], ['Code magasin', 16, 2], ['Code unité', 13, 2], ['Montant unitaire', 18, 0], ['Montant', 11, 0], ['Montant remise', 17, 0], ['Coût unitaire', 15, 0], ['N° commande service', 23, 2], ['Code Analytique', 18, 2], ['Code motif', 13, 2]];
  const x = s => String(s).replace(/[\u0000-\u001f\ufffe\uffff]/g, ' ').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), lettre = k => String.fromCharCode(65 + k), mot = (k, r, s, v) => `<c r="${lettre(k)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  const cel = (v, k, r) => v === undefined || v === null || v === '' ? `<c r="${lettre(k)}${r}" s="${C[k][2]}"/>` : v instanceof Date ? `<c r="${lettre(k)}${r}" s="1"><v>${Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()) / 864e5 + 25569}</v></c>` : typeof v === 'number' ? `<c r="${lettre(k)}${r}"><v>${v}</v></c>` : mot(k, r, C[k][2], v);
  const fin = lignes.length + 3, zone = `A3:O${fin}`;
  return archive({
    '[Content_Types].xml': `<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[['workbook', 'sheet.main'], ['worksheets/sheet1', 'worksheet'], ['styles', 'styles'], ['tables/table1', 'table']].map(([f, t]) => `<Override PartName="/xl/${f}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${t}+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${M}" xmlns:r="${O}"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${O}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${O}/styles" Target="styles.xml"/></Relationships>`,
    'xl/worksheets/_rels/sheet1.xml.rels': `<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${O}/table" Target="../tables/table1.xml"/></Relationships>`,
    'xl/tables/table1.xml': `<table xmlns="${M}" id="1" name="NavDataRegion" displayName="NavDataRegion" ref="${zone}" totalsRowShown="0"><autoFilter ref="${zone}"/><tableColumns count="15">${C.map((c, k) => `<tableColumn id="${k + 1}" name="${c[0]}"/>`).join('')}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
    'xl/styles.xml': `<styleSheet xmlns="${M}"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${M}" xmlns:r="${O}"><dimension ref="A1:O${fin}"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${C.map((c, k) => `<col min="${k + 1}" max="${k + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData>${titre.map((t, k) => `<row r="${k + 1}">${mot(0, k + 1, 0, t)}</row>`).join('')}<row r="3">${C.map((c, k) => mot(k, 3, 0, c[0])).join('')}</row>${lignes.map((l, i) => `<row r="${i + 4}">${C.map((_, k) => cel(l[k], k, i + 4)).join('')}</row>`).join('')}</sheetData><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>` });
};
function archive(F) {
  const T = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  // Un .xlsx est une archive : chaque fichier y est rangé tel quel, avec sa somme de contrôle.
  const tab = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n; }), somme = b => { let c = ~0; for (const o of b) c = c >>> 8 ^ tab[(c ^ o) & 255]; return ~c >>> 0; };
  const enc = new TextEncoder(), bloc = l => { const v = new DataView(new ArrayBuffer(l.reduce((a, [n]) => a + n, 0))); let p = 0; for (const [n, y] of l) { n === 2 ? v.setUint16(p, y, true) : v.setUint32(p, y, true); p += n; } return new Uint8Array(v.buffer); }, D = [], I = []; let p = 0;
  for (const [n, t] of Object.entries(F)) { const nom = enc.encode(n), b = enc.encode(T + t), e = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x5c21], [4, somme(b)], [4, b.length], [4, b.length], [2, nom.length], [2, 0]]; D.push(bloc([[4, 0x04034b50], ...e]), nom, b); I.push(bloc([[4, 0x02014b50], [2, 20], ...e, [2, 0], [2, 0], [2, 0], [4, 0], [4, p]]), nom); p += 30 + nom.length + b.length; }
  const t = I.reduce((a, b) => a + b.length, 0), n = Object.keys(F).length; return new Blob([...D, ...I, bloc([[4, 0x06054b50], [2, 0], [2, 0], [2, n], [2, n], [4, t], [4, p], [2, 0]])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
