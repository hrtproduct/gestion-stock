// Fabrique un petit .xlsx fictif, compressé comme le fait Excel.
const z = require('zlib'), u16 = n => Buffer.from([n & 255, n >> 8]), u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
module.exports = () => {
  const N = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', F = {
    'xl/workbook.xml': `<workbook ${N} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Articles" sheetId="4" r:id="rId9"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId9" Target="worksheets/sheet4.xml"/></Relationships>',
    'xl/sharedStrings.xml': `<sst ${N}><si><t>N°</t></si><si><t>Désignation</t></si><si><t>Solde période Stock</t></si><si><r><t>Vanne </t></r><r><t>&lt;b&gt;</t></r></si></sst>`,
    'xl/worksheets/sheet4.xml': `<worksheet ${N}><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="D1" t="s"><v>2</v></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>X1</t></is></c><c r="B2" t="s"><v>3</v></c><c r="D2"><v>1.25E1</v></c></row></sheetData></worksheet>` };
  const A = [], C = []; let p = 0;
  for (const [n, t] of Object.entries(F)) { const nom = Buffer.from(n), brut = Buffer.from(t), d = z.deflateRawSync(brut), e = [u16(20), u16(0), u16(8), u32(0), u32(z.crc32(brut)), u32(d.length), u32(brut.length), u16(nom.length), u16(0)], l = Buffer.concat([u32(0x04034b50), ...e, nom, d]); A.push(l); C.push(Buffer.concat([u32(0x02014b50), u16(20), ...e, u16(0), u16(0), u16(0), u32(0), u32(p), nom])); p += l.length; }
  const c = Buffer.concat(C); return Buffer.concat([...A, c, u32(0x06054b50), u32(0), u16(C.length), u16(C.length), u32(c.length), u32(p), u16(0)]);
};
