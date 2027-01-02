import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { todayISO } from './format';
import { ensureRiwayatVersiRealisasiKosongAslap } from './riwayatPecahModul';

const apiLocal = async (action: string, args: any) => {
  const res = await fetch('actions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, args }) });
  const j: any = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(String(j.error || 'Gagal memuat data'));
  return j.data;
};
const fetchAllLocal = async (collection: string) => {
  const out: any[] = []; let cur: any = undefined;
  do { const d: any = await apiLocal('records.list', { collection, limit: 100, cursor: cur }); out.push(...(d?.records || [])); cur = d?.next_cursor; } while (cur);
  return out;
};
const DAILY_COLLECTION = 'sppg_daily';
export const IMPORT_DAILY_HEADER = ['Tanggal Distribusi', 'Nama Sekolah', 'Jenjang', 'PM Ditetapkan', 'PM Kecil Realisasi', 'PM Besar Realisasi'];
const JENJANG_FALLBACK = ['TK', 'SD Kelas 1-3', 'SD Kelas 4-6', 'SMP', 'SMA', 'SMK', 'SLB', 'PAUD', 'Campuran', 'Kecil', 'Besar'];
const escXml = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s: string) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'sekolah';
const normKey = (s: string) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
// ---------- tanggal ----------
const excelSerialToISO = (n: number) => { if (!isFinite(n) || n < 20000 || n > 90000) return ''; const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000); return d.toISOString().slice(0, 10); };
const validISO = (s: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim()); if (!m) return false; const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00`); return !isNaN(d.getTime()) && d.getFullYear() === Number(m[1]) && d.getMonth() + 1 === Number(m[2]) && d.getDate() === Number(m[3]); };
const parseTanggal = (raw: string): string => {
  const s = String(raw || '').trim(); if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(s);
  if (m) { const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return validISO(iso) ? iso : ''; }
  if (/^\d+(\.\d+)?$/.test(s)) return excelSerialToISO(Number(s));
  return '';
};
// ---------- angka Indonesia ----------
const parseAngkaId = (raw: any): { ok: boolean; value: number } => {
  const s = String(raw ?? '').trim().replace(/\u00A0/g, '').replace(/\s/g, '').replace(/^Rp/i, '');
  if (s === '') return { ok: true, value: 0 };
  let t = s;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(,\d{3})+$/.test(t)) t = t.replace(/,/g, '');
  else if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
  else t = t.replace(/,/g, '');
  const n = Number(t);
  if (!isFinite(n)) return { ok: false, value: 0 };
  return { ok: true, value: n };
};
// ---------- CSV / TSV ----------
function parseDelimited(text: string): string[][] {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const lines = clean.split(/\r\n|\r|\n/).filter((l) => l.trim() !== '');
  if (!lines.length) return [];
  const delim = lines[0].includes('\t') ? '\t' : (lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',');
  const rows: string[][] = [];
  for (const line of lines) { const cells: string[] = []; let cur = ''; let inQ = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; } else if (ch === delim && !inQ) { cells.push(cur.trim()); cur = ''; } else cur += ch; } cells.push(cur.trim()); rows.push(cells); }
  return rows;
}
// ---------- XLSX baca (ZIP store/deflate) ----------
async function unzipXlsx(buf: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buf); const out = new Map<string, Uint8Array>(); const dv = new DataView(buf); let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('File .xlsx tidak valid (bukan ZIP).');
  const total = dv.getUint16(eocd + 10, true); let centralOff = dv.getUint32(eocd + 16, true);
  for (let k = 0; k < total; k++) {
    if (dv.getUint32(centralOff, true) !== 0x02014b50) break;
    const method = dv.getUint16(centralOff + 10, true); const compSize = dv.getUint32(centralOff + 20, true);
    const nameLen = dv.getUint16(centralOff + 28, true); const extraLen = dv.getUint16(centralOff + 30, true); const commentLen = dv.getUint16(centralOff + 32, true);
    const localOff = dv.getUint32(centralOff + 42, true); const name = new TextDecoder().decode(bytes.slice(centralOff + 46, centralOff + 46 + nameLen));
    const lNameLen = dv.getUint16(localOff + 26, true); const lExtraLen = dv.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen; const comp = bytes.slice(dataStart, dataStart + compSize); let raw: Uint8Array;
    if (method === 0) raw = comp; else if (method === 8) { const ds = new DecompressionStream('deflate-raw' as any); const dec = await new Response(new Blob([comp as any]).stream().pipeThrough(ds as any)).arrayBuffer(); raw = new Uint8Array(dec); } else throw new Error('Metode kompresi .xlsx tidak didukung.');
    out.set(name, raw); centralOff += 46 + nameLen + extraLen + commentLen;
  } return out;
}
const colKeIndex = (ref: string) => { const m = /^([A-Z]+)/.exec(String(ref || '').toUpperCase()); if (!m) return 0; let n = 0; for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
async function parseXlsx(buf: ArrayBuffer): Promise<string[][]> {
  const files = await unzipXlsx(buf); const wb = files.get('xl/workbook.xml'); if (!wb) throw new Error('File .xlsx tidak berisi workbook.');
  const wbDoc = new DOMParser().parseFromString(new TextDecoder().decode(wb), 'text/xml');
  const sheets = Array.from(wbDoc.getElementsByTagName('sheet')).map((s: any) => ({ name: String(s.getAttribute('name') || ''), rid: String(s.getAttribute('r:id') || s.getAttribute('id') || '') }));
  const rels = files.get('xl/_rels/workbook.xml.rels'); const relMap = new Map<string, string>();
  if (rels) { const rd = new DOMParser().parseFromString(new TextDecoder().decode(rels), 'text/xml'); Array.from(rd.getElementsByTagName('Relationship')).forEach((r: any) => relMap.set(String(r.getAttribute('Id') || ''), String(r.getAttribute('Target') || ''))); }
  const pilih = sheets[0]; if (!pilih) throw new Error('File .xlsx tidak berisi sheet.');
  const relTarget = relMap.get(pilih.rid) || ''; let target = 'xl/worksheets/sheet1.xml';
  if (relTarget.startsWith('worksheets/')) target = 'xl/' + relTarget; else if (relTarget.startsWith('/')) target = relTarget.slice(1); else if (relTarget) target = 'xl/worksheets/' + relTarget.split('/').pop();
  const sheetBytes = files.get(target) || files.get('xl/worksheets/sheet1.xml'); if (!sheetBytes) throw new Error('Sheet .xlsx tidak ditemukan.');
  const shared: string[] = []; const ss = files.get('xl/sharedStrings.xml');
  if (ss) { const sd = new DOMParser().parseFromString(new TextDecoder().decode(ss), 'text/xml'); Array.from(sd.getElementsByTagName('si')).forEach((si: any) => { shared.push(Array.from(si.getElementsByTagName('t')).map((t: any) => String(t.textContent || '')).join('')); }); }
  const sd2 = new DOMParser().parseFromString(new TextDecoder().decode(sheetBytes), 'text/xml'); const rows: string[][] = [];
  Array.from(sd2.getElementsByTagName('row')).forEach((rowEl: any) => { const cells: string[] = []; Array.from(rowEl.getElementsByTagName('c')).forEach((c: any) => { const idx = colKeIndex(String(c.getAttribute('r') || '')); const t = String(c.getAttribute('t') || ''); const vEl = c.getElementsByTagName('v')[0]; const isEl = c.getElementsByTagName('is')[0]; let val = ''; if (t === 's' && vEl) { const n = Number(String(vEl.textContent || '').trim()); val = isFinite(n) ? String(shared[n] ?? '') : ''; } else if (t === 'inlineStr' && isEl) val = Array.from(isEl.getElementsByTagName('t')).map((tt: any) => String(tt.textContent || '')).join(''); else if (vEl) val = String(vEl.textContent || ''); else if (isEl) val = Array.from(isEl.getElementsByTagName('t')).map((tt: any) => String(tt.textContent || '')).join(''); while (cells.length < idx) cells.push(''); cells[idx] = val; }); rows.push(cells); });
  return rows;
}
// ---------- XLSX tulis template (ZIP store, inlineStr) ----------
const CRC_TABLE: number[] = (() => { const t: number[] = []; for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t.push(c >>> 0); } return t; })();
const crc32 = (data: Uint8Array) => { let c = 0xFFFFFFFF; for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const buildZip = (files: { name: string; data: Uint8Array }[]) => {
  const enc = new TextEncoder(); const parts: Uint8Array[] = []; const central: Uint8Array[] = []; let offset = 0; let centralSize = 0; const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)) & 0xFFFF; const dosDate = ((((now.getFullYear() - 1980) & 0x7F) << 9) | (((now.getMonth() + 1) & 0xF) << 5) | (now.getDate() & 0x1F)) & 0xFFFF;
  files.forEach((f) => { const nameBytes = enc.encode(f.name); const crc = crc32(f.data); const local = new Uint8Array(30); const lv = new DataView(local.buffer); lv.setUint32(0, 0x04034B50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true); lv.setUint16(10, dosTime, true); lv.setUint16(12, dosDate, true); lv.setUint32(14, crc, true); lv.setUint32(18, f.data.length, true); lv.setUint32(22, f.data.length, true); lv.setUint16(26, nameBytes.length, true); lv.setUint16(28, 0, true); parts.push(local, nameBytes, f.data); const cen = new Uint8Array(46); const cv = new DataView(cen.buffer); cv.setUint32(0, 0x02014B50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true); cv.setUint32(16, crc, true); cv.setUint32(20, f.data.length, true); cv.setUint32(24, f.data.length, true); cv.setUint16(28, nameBytes.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true); cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true); central.push(cen, nameBytes); centralSize += 46 + nameBytes.length; offset += 30 + nameBytes.length + f.data.length; });
  const cdOffset = offset; const eocd = new Uint8Array(22); const ev = new DataView(eocd.buffer); ev.setUint32(0, 0x06054B50, true); ev.setUint16(4, 0, true); ev.setUint16(6, 0, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, centralSize, true); ev.setUint32(16, cdOffset, true); ev.setUint16(20, 0, true);
  const all = [...parts, ...central, eocd]; const total = all.reduce((a, b) => a + b.length, 0); const out = new Uint8Array(total); let pos = 0; all.forEach((b) => { out.set(b, pos); pos += b.length; }); return out;
};
const colLetter = (n: number) => { let s = ''; let x = n; while (x > 0) { const m = (x - 1) % 26; s = String.fromCharCode(65 + m) + s; x = Math.floor((x - 1) / 26); } return s; };
const unduhTemplate = (tanggalDefault: string) => {
  const fmtTgl = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : iso; };
  const data: string[][] = [IMPORT_DAILY_HEADER, [fmtTgl(tanggalDefault), 'SD NEGERI 1 CONTOH', 'SD Kelas 1-3', '120', '120', '0'], [fmtTgl(tanggalDefault), 'SMP NEGERI 1 CONTOH', 'SMP', '200', '0', '200']];
  let rowsXml = '';
  data.forEach((row, ri) => { let sel = ''; row.forEach((v, ci) => { sel += `<c r="${colLetter(ci + 1)}${ri + 1}" t="inlineStr"><is><t xml:space="preserve">${escXml(v)}</t></is></c>`; }); rowsXml += `<row r="${ri + 1}">${sel}</row>`; });
  const enc = new TextEncoder();
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Template" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts><font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font></fonts><fills><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders><border/></borders><cellStyleXfs><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml}</sheetData></worksheet>`;
  const bytes = buildZip([{ name: '[Content_Types].xml', data: enc.encode(contentTypes) }, { name: '_rels/.rels', data: enc.encode(rels) }, { name: 'xl/workbook.xml', data: enc.encode(workbook) }, { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(wbRels) }, { name: 'xl/styles.xml', data: enc.encode(styles) }, { name: 'xl/worksheets/sheet1.xml', data: enc.encode(sheet) }]);
  const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `template-import-data-harian-pm-${tanggalDefault}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
};
// ---------- header mapping ----------
const normHeader = (s: string) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const ALIAS: Record<string, string[]> = {
  tanggal: ['tanggal distribusi', 'tanggal', 'tgl distribusi', 'tgl', 'tanggal distribusi (dd/mm/yyyy)', 'tanggal distribusi dd/mm/yyyy'],
  sekolah: ['nama sekolah', 'sekolah', 'nama', 'satuan pendidikan', 'nama satuan pendidikan'],
  jenjang: ['jenjang', 'jenjang / kategori', 'kategori', 'jenjang kategori', 'tingkat'],
  ditetapkan: ['pm ditetapkan', 'ditetapkan', 'pm ditetapkan total', 'total pm ditetapkan', 'pm', 'jumlah ditetapkan'],
  kecil: ['pm kecil realisasi', 'pm kecil', 'kecil realisasi', 'kecil', 'pm kecil (realisasi)', 'realisasi kecil', 'porsi kecil', 'pm kecil ditetapkan'],
  besar: ['pm besar realisasi', 'pm besar', 'besar realisasi', 'besar', 'pm besar (realisasi)', 'realisasi besar', 'porsi besar', 'pm besar ditetapkan'],
};
type PreviewRow = { no: number; tanggal: string; sekolah: string; jenjang: string; ditetapkanRaw: string; kecilRaw: string; besarRaw: string; ditetapkan: number; kecil: number; besar: number; errors: string[]; status: 'Baru' | 'Update' | 'Duplikat'; existingId: string | null };
export default function ImportMassalDaily() {
  const [open, setOpen] = useState(false);
  const [tanggal, setTanggal] = useState(todayISO);
  const [paste, setPaste] = useState('');
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [existing, setExisting] = useState<any[]>([]);
  const [jenjangOptions, setJenjangOptions] = useState<string[]>(JENJANG_FALLBACK);
  const [error, setError] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const loadExisting = async () => { try { const recs = await fetchAllLocal(DAILY_COLLECTION); setExisting(recs || []); const opts = new Set<string>(JENJANG_FALLBACK); (recs || []).forEach((r: any) => { const j = String(r.value?.jenjang || r.value?.jenjangKategori || '').trim(); if (j) opts.add(j); }); setJenjangOptions([...opts]); return recs || []; } catch { return []; } };
  useEffect(() => { if (open) { void loadExisting(); } }, [open]);
  useEffect(() => { try { void ensureRiwayatVersiRealisasiKosongAslap(); } catch {} }, []);
  const jenjangNorm = (raw: string): string => { const s = String(raw || '').trim(); if (!s) return ''; const low = s.toLowerCase(); const found = jenjangOptions.find((o) => o.toLowerCase() === low); if (found) return found; if (low === 'sd kelas 1-3' || low === 'sd 1-3' || low === 'kecil') return 'SD Kelas 1-3'; if (low === 'sd kelas 4-6' || low === 'sd 4-6' || low === 'besar') return 'SD Kelas 4-6'; if (low === 'campuran' || low === 'gabungan') return 'Campuran'; return s; };
  const buildPreview = (grid: string[][], existingRecs: any[]) => {
    if (!grid.length) { setError('File / tempelan kosong.'); return; }
    const headerIdx: Record<string, number> = {}; const headerRow = grid[0] || [];
    headerRow.forEach((h, i) => { const nh = normHeader(h); (Object.keys(ALIAS) as string[]).forEach((key) => { if (ALIAS[key].some((a) => normHeader(a) === nh)) { if (!(key in headerIdx)) headerIdx[key] = i; } }); });
    if (headerIdx.sekolah == null) { setError('Header Nama Sekolah tidak ditemukan. Pakai template agar header sama persis.'); return; }
    const byKey = new Map<string, any>(); (existingRecs || []).forEach((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalDistribusi || '').slice(0, 10); const k = `${t}|${normKey(v.sekolah || v.namaSekolah || '')}`; if (t && !byKey.has(k)) byKey.set(k, r); });
    const seenFile = new Map<string, number>(); const out: PreviewRow[] = [];
    grid.slice(1).forEach((cells, idx) => { const no = idx + 2; if (!cells.some((c) => String(c || '').trim())) return;
      const get = (k: string) => (headerIdx[k] == null ? '' : String(cells[headerIdx[k]] ?? '').trim());
      const tanggalRaw = get('tanggal'); const tanggalIso = tanggalRaw ? parseTanggal(tanggalRaw) : tanggal;
      const sekolah = get('sekolah'); const jenjangRaw = get('jenjang'); const jenjang = jenjangRaw ? jenjangNorm(jenjangRaw) : '';
      const ditetapkanRaw = get('ditetapkan'); const kecilRaw = get('kecil'); const besarRaw = get('besar');
      const errors: string[] = [];
      if (!sekolah) errors.push(`Baris ${no}: Nama Sekolah kosong`);
      if (tanggalRaw && !tanggalIso) errors.push(`Baris ${no}: Tanggal Distribusi tidak valid`);
      if (!tanggalIso) errors.push(`Baris ${no}: Tanggal Distribusi kosong`);
      if (!jenjang) errors.push(`Baris ${no}: Jenjang kosong`);
      else if (!jenjangOptions.some((o) => o.toLowerCase() === jenjang.toLowerCase()) && !JENJANG_FALLBACK.some((o) => o.toLowerCase() === jenjang.toLowerCase())) errors.push(`Baris ${no}: Jenjang tidak dikenal`);
      const det = parseAngkaId(ditetapkanRaw); const kec = parseAngkaId(kecilRaw); const bes = parseAngkaId(besarRaw);
      if (ditetapkanRaw === '') errors.push(`Baris ${no}: PM Ditetapkan kosong`);
      else if (!det.ok) errors.push(`Baris ${no}: PM Ditetapkan bukan angka`);
      else if (!Number.isInteger(det.value) || det.value < 0) errors.push(`Baris ${no}: PM Ditetapkan bukan angka bulat >= 0`);
      if (kecilRaw !== '' && !kec.ok) errors.push(`Baris ${no}: PM Kecil bukan angka`);
      else if (kec.ok && (!Number.isInteger(kec.value) || kec.value < 0)) errors.push(`Baris ${no}: PM Kecil bukan angka bulat >= 0`);
      if (besarRaw !== '' && !bes.ok) errors.push(`Baris ${no}: PM Besar bukan angka`);
      else if (bes.ok && (!Number.isInteger(bes.value) || bes.value < 0)) errors.push(`Baris ${no}: PM Besar bukan angka bulat >= 0`);
      const key = `${tanggalIso}|${normKey(sekolah)}`; const isDupFile = seenFile.has(key); if (!isDupFile) seenFile.set(key, no);
      const exist = byKey.get(key) || null;
      let status: PreviewRow['status'] = exist ? 'Update' : 'Baru'; if (isDupFile) status = 'Duplikat'; if (isDupFile) errors.push(`Baris ${no}: Duplikat — ${sekolah} sudah ada di file ini untuk tanggal yang sama, hanya baris pertama yang diimport`);
      // Realisasi kosong tetap kosong (''), bukan 0 — disimpan apa adanya, agregasi memakai Number('') = 0.
      out.push({ no, tanggal: tanggalIso, sekolah, jenjang, ditetapkanRaw, kecilRaw, besarRaw, ditetapkan: det.ok ? det.value : 0, kecil: kecilRaw === '' ? '' : (kec.ok ? kec.value : 0), besar: besarRaw === '' ? '' : (bes.ok ? bes.value : 0), errors, status, existingId: exist ? String(exist.id) : null });
    });
    setRows(out); setResult(null); setError(out.length ? '' : 'Tidak ada baris data.'); setMsg('');
  };
  const prosesGrid = async (grid: string[][]) => { const recs = await loadExisting(); buildPreview(grid, recs); };
  const onFile = async (file: File | null) => { if (!file) return; setError(''); setMsg(''); try { if (/\.xlsx$/i.test(file.name)) { const buf = await file.arrayBuffer(); const grid = await parseXlsx(buf); await prosesGrid(grid); } else { const teks = await file.text(); await prosesGrid(parseDelimited(teks)); } } catch (e: any) { setError(e?.message || 'Gagal membaca file. Coba Tempel dari Excel.'); } };
  const onPaste = async () => { if (!paste.trim()) { setError('Tempel dulu data dari Excel.'); return; } setError(''); await prosesGrid(parseDelimited(paste)); };
  const updateRow = (no: number, patch: Partial<PreviewRow>) => { setRows((prev) => prev.map((r) => { if (r.no !== no) return r; const next = { ...r, ...patch }; const errors: string[] = []; if (!String(next.sekolah || '').trim()) errors.push(`Baris ${no}: Nama Sekolah kosong`); if (!next.tanggal || !validISO(next.tanggal)) errors.push(`Baris ${no}: Tanggal Distribusi tidak valid`); if (!String(next.jenjang || '').trim()) errors.push(`Baris ${no}: Jenjang kosong`); if (!(next.ditetapkan >= 0) || !Number.isInteger(next.ditetapkan)) errors.push(`Baris ${no}: PM Ditetapkan bukan angka`); // Realisasi kosong ('') = isi manual belum diisi, tetap valid dan bisa disimpan.
    if (next.kecil !== '' && (!(next.kecil >= 0) || !Number.isInteger(next.kecil))) errors.push(`Baris ${no}: PM Kecil bukan angka`); if (next.besar !== '' && (!(next.besar >= 0) || !Number.isInteger(next.besar))) errors.push(`Baris ${no}: PM Besar bukan angka`); if (next.status === 'Duplikat') errors.push(`Baris ${no}: Duplikat — hanya baris pertama yang diimport`); return { ...next, errors }; })); };
  const validRows = rows.filter((r) => r.errors.length === 0 && r.status !== 'Duplikat');
  const errorRows = rows.filter((r) => r.errors.length > 0);
  const duplikatRows = rows.filter((r) => r.status === 'Duplikat');
  const updateCount = validRows.filter((r) => r.status === 'Update').length; const baruCount = validRows.filter((r) => r.status === 'Baru').length;
  const doImport = async () => {
    if (busy) return; if (!validRows.length) { setError('Tidak ada baris valid untuk diimport. Perbaiki baris error dulu.'); return; }
    setBusy(true); setError(''); setMsg(''); let saved = 0; let errorMsg: string | null = null; let baru = 0; let diperbarui = 0; let gagal = 0; const gagalAlasan: string[] = [];
    const createRow = async (row: PreviewRow) => {
      // Sama seperti Tambah Sekolah: seluruh PM Ditetapkan masuk ditetapkanKecil, ditetapkanBesar 0, Total = Kecil + Besar.
      const value: any = { tanggal: row.tanggal, tanggalDistribusi: row.tanggal, sekolah: row.sekolah.trim(), namaSekolah: row.sekolah.trim(), jenjang: row.jenjang, ditetapkan: row.ditetapkan, pmDitetapkan: row.ditetapkan, ditetapkanKecil: row.ditetapkan, ditetapkanBesar: 0, kecil: row.kecil === '' ? '' : Number(row.kecil), besar: row.besar === '' ? '' : Number(row.besar), total: (Number(row.kecil) || 0) + (Number(row.besar) || 0), jenis: 'Reguler', menu: '', keterangan: '', ujiKpm: 0, ujiKpmKecil: 0, ujiKpmBesar: 0, isExtra: true };
      if (row.status === 'Update' && row.existingId) { const lama = (existing || []).find((r: any) => String(r.id) === row.existingId); const lamaVal = lama?.value || {}; await apiLocal('records.replace', { collection: DAILY_COLLECTION, id: row.existingId, value: { ...lamaVal, ...value } }); diperbarui += 1; }
      else { await apiLocal('records.create', { collection: DAILY_COLLECTION, value, idempotency_key: `import-daily-${row.tanggal}-${slug(row.sekolah)}-${row.no}` }); baru += 1; }
    };
    try { for (const row of validRows) { try { await createRow(row); saved += 1; } catch (e: any) { errorMsg = e?.message || String(e); gagal += 1; gagalAlasan.push(`Baris ${row.no}: ${errorMsg}`); break; } } } catch (e: any) { errorMsg = e?.message || String(e); }
    let reloadError: string | null = null; try { await loadExisting(); } catch (e: any) { reloadError = e?.message || String(e); }
    const gagalTotal = validRows.length - saved + (errorMsg ? 0 : 0); const remaining = validRows.length - saved;
    setResult({ saved, remaining, error: errorMsg, reloadError, baru, diperbarui, gagal: gagalTotal, gagalAlasan, totalValid: validRows.length });
    setBusy(false);
    if (saved > 0 && !errorMsg) { setMsg(`${baru} baru, ${diperbarui} diperbarui, ${gagalTotal} gagal.`); setRows([]); setPaste(''); setOpen(false); }
    else if (saved > 0) { setMsg(`${saved} baris tersimpan (${baru} baru, ${diperbarui} diperbarui). ${remaining} belum dicoba.`); }
  };
  if (!open) return <div className="card p-4 mt-4"><div className="flex flex-wrap gap-2 items-center"><button type="button" className="btn btn-w" onClick={() => { setOpen(true); setResult(null); }}><Upload size={16} /> Import Massal</button>{result && <span className="text-[13px] font-bold text-emerald-700 [overflow-wrap:anywhere]">{result.baru} baru, {result.diperbarui} diperbarui, {result.gagal} gagal{result.error ? ` — ${result.error}` : ''}</span>}{msg && !result && <span className="text-[13px] font-bold text-emerald-700 [overflow-wrap:anywhere]">{msg}</span>}</div><p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Import banyak sekolah sekaligus untuk Data Harian PM — sesuai kolom form.</p></div>;
  return <div className="card p-4 mt-4"><div className="flex flex-wrap justify-between gap-2 items-center"><h3 className="font-extrabold text-[14px]">Import Massal Data Harian PM</h3><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => { setOpen(false); setRows([]); setPaste(''); setError(''); }}><X size={14} /> Tutup</button></div>
    <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Kolom persis form: Tanggal Distribusi | Nama Sekolah | Jenjang | PM Ditetapkan | PM Kecil Realisasi | PM Besar Realisasi. Tanggal kosong memakai Tanggal Distribusi di bawah.</p>
    <div className="grid sm:grid-cols-2 gap-3 mt-3 items-end"><div><label className="label">Tanggal Distribusi (default)</label><input type="date" className="input" value={tanggal} onChange={(e) => setTanggal(e.target.value)} /></div><div className="flex flex-wrap gap-2"><button type="button" className="btn btn-w" onClick={() => unduhTemplate(tanggal)}><Download size={16} /> Unduh Template</button><button type="button" className="btn btn-w" onClick={() => fileRef.current?.click()}><Upload size={16} /> Pilih File .csv / .xlsx</button><input ref={fileRef} type="file" accept=".csv,.xlsx,.tsv,.txt" style={{ display: 'none' }} aria-label="Pilih file import Data Harian PM" onChange={(e) => { void onFile(e.target.files && e.target.files[0] ? e.target.files[0] : null); if (e.target) e.target.value = ''; }} /></div></div>
    <div className="mt-3"><label className="label">Tempel dari Excel (TSV)</label><textarea className="input" rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Tempel baris dari Excel di sini — header + data" /><button type="button" className="btn btn-p mt-2" onClick={() => void onPaste()}>Proses Tempelan</button></div>
    {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
    {msg && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{msg}</p>}
    {rows.length > 0 && <><div className="flex flex-wrap gap-2 mt-4 text-[12px] font-bold"><span className="badge" style={{ background: '#e6f4ec', color: '#0f6a4a' }}>Valid: {validRows.length} ({baruCount} Baru • {updateCount} Update)</span><span className="badge" style={{ background: '#fdecec', color: '#dc2626' }}>Error: {errorRows.length}</span><span className="badge" style={{ background: '#fef3c7', color: '#b45309' }}>Duplikat: {duplikatRows.length}</span></div>
    <div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[900px]"><thead><tr><th className="th">Baris</th><th className="th">Tanggal Distribusi</th><th className="th">Nama Sekolah</th><th className="th">Jenjang</th><th className="th">PM Ditetapkan</th><th className="th">PM Kecil</th><th className="th">PM Besar</th><th className="th">Total</th><th className="th">Status</th><th className="th">Pesan</th></tr></thead><tbody>{rows.map((r) => <tr key={r.no} style={r.errors.length ? { background: '#fef2f2' } : {}}><td className="td num">{r.no}</td><td className="td"><input type="date" className="input !py-1" value={r.tanggal} onChange={(e) => updateRow(r.no, { tanggal: e.target.value })} /></td><td className="td"><input className="input !py-1" value={r.sekolah} onChange={(e) => updateRow(r.no, { sekolah: e.target.value })} /></td><td className="td"><select className="input !py-1" value={jenjangOptions.includes(r.jenjang) ? r.jenjang : ''} onChange={(e) => updateRow(r.no, { jenjang: e.target.value })}><option value="">Pilih Jenjang</option>{jenjangOptions.map((j) => <option key={j} value={j}>{j}</option>)}</select></td><td className="td"><input className="input !py-1" inputMode="numeric" value={String(r.ditetapkan)} onChange={(e) => { const p = parseAngkaId(e.target.value); updateRow(r.no, { ditetapkan: p.ok ? p.value : NaN, ditetapkanRaw: e.target.value }); }} /></td><td className="td"><input className="input !py-1" inputMode="numeric" value={r.kecil === '' ? '' : String(r.kecil)} onChange={(e) => { if (e.target.value === '') { updateRow(r.no, { kecil: '' as any, kecilRaw: '' }); return; } const p = parseAngkaId(e.target.value); updateRow(r.no, { kecil: p.ok ? p.value : NaN, kecilRaw: e.target.value }); }} /></td><td className="td"><input className="input !py-1" inputMode="numeric" value={r.besar === '' ? '' : String(r.besar)} onChange={(e) => { if (e.target.value === '') { updateRow(r.no, { besar: '' as any, besarRaw: '' }); return; } const p = parseAngkaId(e.target.value); updateRow(r.no, { besar: p.ok ? p.value : NaN, besarRaw: e.target.value }); }} /></td><td className="td num font-bold">{r.kecil === '' && r.besar === '' ? '-' : (Number(r.kecil) || 0) + (Number(r.besar) || 0)}</td><td className="td"><span className="badge" style={{ background: r.status === 'Update' ? '#eef2ff' : r.status === 'Duplikat' ? '#fef3c7' : '#e6f4ec', color: r.status === 'Update' ? '#2563eb' : r.status === 'Duplikat' ? '#b45309' : '#0f6a4a' }}>{r.status}</span></td><td className="td text-red-600 font-bold text-[11px] [overflow-wrap:anywhere]">{r.errors.join(' • ') || '-'}</td></tr>)}</tbody></table></div>
    <div className="flex flex-wrap gap-2 mt-4"><button type="button" className="btn btn-p" disabled={busy || !validRows.length} onClick={() => void doImport()}>{busy ? 'Mengimport…' : `Import ${validRows.length} Baris Valid`}</button><button type="button" className="btn btn-w" onClick={() => { setRows([]); setPaste(''); }}>Bersihkan Preview</button></div></>}
    {result && <div className="mt-3"><p className="text-[13px] font-bold [overflow-wrap:anywhere]">Hasil import: {result.baru} baru, {result.diperbarui} diperbarui, {result.gagal} gagal. Tersimpan {result.saved}, belum dicoba {result.remaining}.</p>{result.error && <p className="text-[13px] font-bold text-red-600 mt-1 [overflow-wrap:anywhere]">{result.error}</p>}{result.reloadError && <p className="text-[13px] font-bold text-red-600 mt-1 [overflow-wrap:anywhere]">Muat ulang gagal: {result.reloadError}</p>}{result.gagalAlasan?.map((g: string, i: number) => <p key={i} className="text-[12px] text-red-600 mt-1 [overflow-wrap:anywhere]">{g}</p>)}</div>}
  </div>;
}
