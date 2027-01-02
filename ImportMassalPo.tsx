import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { fmtRp, todayISO } from './format';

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

const HEADER = ['Tanggal PO (dd/mm/yyyy)', 'No PO / No Faktur PI', 'Supplier', 'Nama Bahan', 'Satuan', 'Qty', 'Harga', 'Keterangan'];
const LOG_COLLECTION = 'sppg_log_import_po';
const PO_COLLECTION = 'sppg_po';

// ---------- CSV lama ----------
function parseCsv(text: string): string[][] {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const lines = clean.split(/\r\n|\r|\n/).filter((l) => l.trim() !== '');
  if (!lines.length) return [];
  const delim = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const rows: string[][] = [];
  for (const line of lines) {
    const cells: string[] = []; let cur = ''; let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
      else if (ch === delim && !inQ) { cells.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  return rows;
}
const csvCell = (v: string) => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const parseDdMmYyyy = (s: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '').trim());
  if (!m) return '';
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime()) || d.getFullYear() !== Number(m[3]) || d.getMonth() + 1 !== Number(m[2]) || d.getDate() !== Number(m[1])) return '';
  return iso;
};
// Serial tanggal Excel (1899-12-30) -> dd/mm/yyyy. Dipakai bila user mengetik tanggal sebagai Date di Excel.
const serialExcelKeTanggal = (raw: string) => {
  const s = String(raw || '').trim();
  if (!/^\d+(\.\d+)?$/.test(s)) return s;
  const n = Number(s);
  if (!(n >= 20000 && n <= 80000)) return s;
  const base = Date.UTC(1899, 11, 30);
  const d = new Date(base + Math.floor(n) * 86400000);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
};
const parseAngka = (raw: string, pakaiTitikKoma: boolean) => {
  let s = String(raw || '').trim().replace(/\s/g, '');
  if (!s) return NaN;
  if (pakaiTitikKoma) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = Number(s);
  return isFinite(n) ? n : NaN;
};
const fmtTanggalJam = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
const escXml = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const dedupSusun = (arr: string[]) => {
  const map = new Map<string, string>();
  (arr || []).forEach((x: any) => { const t = String(x || '').trim(); if (!t) return; const k = t.toLowerCase(); if (!map.has(k)) map.set(k, t); });
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'id'));
};
const colHuruf = (idx: number) => { let n = idx + 1; let s = ''; while (n > 0) { const mod = (n - 1) % 26; s = String.fromCharCode(65 + mod) + s; n = Math.floor((n - 1) / 26); } return s; };
const colKeIndex = (ref: string) => { const m = /^([A-Z]+)/.exec(String(ref || '').toUpperCase()); if (!m) return 0; let n = 0; for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };

// ---------- CRC32 + ZIP STORE (untuk .xlsx) ----------
const CRC_TABLE = (() => { const t: number[] = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (data: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const enc = new TextEncoder();
function buildZip(files: { name: string; data: Uint8Array }[]): Blob {
  const chunks: Uint8Array[] = []; const central: Uint8Array[] = []; let offset = 0;
  const push = (u: Uint8Array) => { chunks.push(u); offset += u.length; };
  const dv32 = (n: number) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n >>> 0, true); return b; };
  const dv16 = (n: number) => { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, n & 0xffff, true); return b; };
  for (const f of files) {
    const nameBytes = enc.encode(f.name); const crc = crc32(f.data); const localOffset = offset;
    const local = new Uint8Array(30);
    const lv = new DataView(local.buffer); lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true); lv.setUint16(10, 0, true); lv.setUint16(12, 0, true); lv.setUint32(14, crc, true); lv.setUint32(18, f.data.length, true); lv.setUint32(22, f.data.length, true); lv.setUint16(26, nameBytes.length, true); lv.setUint16(28, 0, true);
    push(local); push(nameBytes); push(f.data);
    const cen = new Uint8Array(46);
    const cv = new DataView(cen.buffer); cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint16(12, 0, true); cv.setUint16(14, 0, true); cv.setUint32(16, crc, true); cv.setUint32(20, f.data.length, true); cv.setUint32(24, f.data.length, true); cv.setUint16(28, nameBytes.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true); cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, localOffset, true);
    central.push(cen); central.push(nameBytes);
  }
  const centralOffset = offset;
  central.forEach((c) => { chunks.push(c); offset += c.length; });
  const eocd = new Uint8Array(22); const ev = new DataView(eocd.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, offset - centralOffset, true); ev.setUint32(16, centralOffset, true);
  chunks.push(eocd);
  return new Blob(chunks as any, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// ---------- UNZIP .xlsx ----------
async function unzipXlsx(buf: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buf); const out = new Map<string, Uint8Array>();
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('File .xlsx tidak valid (bukan ZIP).');
  const total = dv.getUint16(eocd + 10, true); let centralOff = dv.getUint32(eocd + 16, true);
  for (let k = 0; k < total; k++) {
    if (dv.getUint32(centralOff, true) !== 0x02014b50) break;
    const method = dv.getUint16(centralOff + 10, true); const compSize = dv.getUint32(centralOff + 20, true);
    const nameLen = dv.getUint16(centralOff + 28, true); const extraLen = dv.getUint16(centralOff + 30, true); const commentLen = dv.getUint16(centralOff + 32, true);
    const localOff = dv.getUint32(centralOff + 42, true);
    const name = new TextDecoder().decode(bytes.slice(centralOff + 46, centralOff + 46 + nameLen));
    const lNameLen = dv.getUint16(localOff + 26, true); const lExtraLen = dv.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    const comp = bytes.slice(dataStart, dataStart + compSize);
    let raw: Uint8Array;
    if (method === 0) raw = comp;
    else if (method === 8) { const ds = new DecompressionStream('deflate-raw' as any); const dec = await new Response(new Blob([comp as any]).stream().pipeThrough(ds as any)).arrayBuffer(); raw = new Uint8Array(dec); }
    else throw new Error('Metode kompresi .xlsx tidak didukung.');
    out.set(name, raw);
    centralOff += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}
const xmlDoc = (u: Uint8Array) => new DOMParser().parseFromString(new TextDecoder().decode(u), 'text/xml');
async function parseXlsx(buf: ArrayBuffer): Promise<string[][]> {
  const files = await unzipXlsx(buf);
  const wb = files.get('xl/workbook.xml'); if (!wb) throw new Error('File .xlsx tidak berisi workbook.');
  const wbDoc = xmlDoc(wb);
  const sheets = Array.from(wbDoc.getElementsByTagName('sheet')).map((s: any) => ({ name: String(s.getAttribute('name') || ''), rid: String(s.getAttribute('r:id') || s.getAttribute('id') || '') }));
  const rels = files.get('xl/_rels/workbook.xml.rels'); const relMap = new Map<string, string>();
  if (rels) { const rd = xmlDoc(rels); Array.from(rd.getElementsByTagName('Relationship')).forEach((r: any) => relMap.set(String(r.getAttribute('Id') || ''), String(r.getAttribute('Target') || ''))); }
  let target = '';
  const template = sheets.find((s) => s.name === 'TEMPLATE_PO');
  const pilih = template || sheets[0];
  if (!pilih) throw new Error('File .xlsx tidak berisi sheet.');
  const relTarget = relMap.get(pilih.rid) || '';
  if (relTarget.startsWith('worksheets/')) target = 'xl/' + relTarget;
  else if (relTarget.startsWith('/')) target = relTarget.slice(1);
  else if (relTarget) target = 'xl/worksheets/' + relTarget.split('/').pop();
  else target = 'xl/worksheets/sheet1.xml';
  const sheetBytes = files.get(target) || files.get('xl/worksheets/sheet1.xml');
  if (!sheetBytes) throw new Error('Sheet .xlsx tidak ditemukan.');
  // Shared strings
  const shared: string[] = [];
  const ss = files.get('xl/sharedStrings.xml');
  if (ss) { const sd = xmlDoc(ss); Array.from(sd.getElementsByTagName('si')).forEach((si: any) => { const ts = Array.from(si.getElementsByTagName('t')).map((t: any) => String(t.textContent || '')); shared.push(ts.join('')); }); }
  const sd2 = xmlDoc(sheetBytes);
  const rows: string[][] = [];
  Array.from(sd2.getElementsByTagName('row')).forEach((rowEl: any) => {
    const cells: string[] = [];
    Array.from(rowEl.getElementsByTagName('c')).forEach((c: any) => {
      const ref = String(c.getAttribute('r') || ''); const idx = colKeIndex(ref);
      const t = String(c.getAttribute('t') || '');
      const vEl = c.getElementsByTagName('v')[0]; const isEl = c.getElementsByTagName('is')[0];
      let val = '';
      if (t === 's' && vEl) { const n = Number(String(vEl.textContent || '').trim()); val = isFinite(n) ? String(shared[n] ?? '') : ''; }
      else if (t === 'inlineStr' && isEl) { val = Array.from(isEl.getElementsByTagName('t')).map((tt: any) => String(tt.textContent || '')).join(''); }
      else if (t === 'str' && vEl) val = String(vEl.textContent || '');
      else if (t === 'b' && vEl) val = String(vEl.textContent || '') === '1' ? 'TRUE' : 'FALSE';
      else if (vEl) val = String(vEl.textContent || '');
      else if (isEl) val = Array.from(isEl.getElementsByTagName('t')).map((tt: any) => String(tt.textContent || '')).join('');
      while (cells.length < idx) cells.push('');
      cells[idx] = val;
    });
    rows.push(cells);
  });
  return rows;
}

// ---------- Parser .xls (BIFF8 minimal) ----------
function rkKeAngka(raw: number): number {
  const isInt = (raw & 2) !== 0; const div100 = (raw & 1) !== 0;
  let v: number;
  if (isInt) { let iv = raw >> 2; if (iv & 0x20000000) iv -= 0x40000000; v = iv; }
  else { const b = new ArrayBuffer(8); const dv = new DataView(b); dv.setUint32(0, raw & 0xfffffffc, true); dv.setUint32(4, 0, true); v = dv.getFloat64(0, true); }
  return div100 ? v / 100 : v;
}
function parseXls(buf: ArrayBuffer): string[][] {
  const dv = new DataView(buf); const total = buf.byteLength;
  // Kumpulkan record mentah (opcode + data), gabungkan CONTINUE untuk SST secara stateful di bawah.
  type Rec = { op: number; data: Uint8Array };
  const recs: Rec[] = [];
  let off = 0;
  while (off + 4 <= total) {
    const op = dv.getUint16(off, true); const len = dv.getUint16(off + 2, true);
    if (off + 4 + len > total) break;
    recs.push({ op, data: new Uint8Array(buf, off + 4, len) });
    off += 4 + len;
  }
  // SST: baca string dengan penanganan CONTINUE (chunk lanjutan).
  const sst: string[] = [];
  for (let ri = 0; ri < recs.length; ri++) {
    if (recs[ri].op !== 0x00fc) continue;
    // Bangun daftar chunk: SST lalu CONTINUE berurutan.
    const chunks: Uint8Array[] = [recs[ri].data]; let j = ri + 1;
    while (j < recs.length && recs[j].op === 0x003c) { chunks.push(recs[j].data); j++; }
    // Reader melintasi chunk; bila pindah chunk di tengah string, lewati 1 byte flag opsi.
    let ci = 0; let pos = 0; let diTengahString = false;
    const baca = (n: number): Uint8Array => {
      const out = new Uint8Array(n); let got = 0;
      while (got < n && ci < chunks.length) {
        if (pos >= chunks[ci].length) { ci++; pos = 0; if (diTengahString && ci < chunks.length) pos = 1; continue; }
        const take = Math.min(n - got, chunks[ci].length - pos);
        out.set(chunks[ci].subarray(pos, pos + take), got); got += take; pos += take;
      }
      return out;
    };
    const bacaU16 = () => { const b = baca(2); return b[0] | (b[1] << 8); };
    const bacaU32 = () => { const b = baca(4); return (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0; };
    const bacaU8 = () => baca(1)[0];
    const sisaChunk = () => { let s = 0; for (let k = ci; k < chunks.length; k++) s += chunks[k].length - (k === ci ? pos : 0); return s; };
    try {
      if (sisaChunk() < 8) break;
      bacaU32(); const unik = bacaU32();
      for (let si = 0; si < unik; si++) {
        if (sisaChunk() < 3) break;
        const charCount = bacaU16(); const flags = bacaU8(); diTengahString = true;
        const is16 = (flags & 1) !== 0; const rich = (flags & 4) !== 0; const ext = (flags & 8) !== 0;
        let teks = '';
        if (is16) { const raw = baca(charCount * 2); teks = new TextDecoder('utf-16le').decode(raw); }
        else { const raw = baca(charCount); teks = Array.from(raw).map((c) => String.fromCharCode(c)).join(''); }
        if (rich) { const run = bacaU16(); baca(run * 4); }
        if (ext) { const elen = bacaU32(); baca(elen); }
        diTengahString = false;
        sst.push(teks);
      }
    } catch {}
    break;
  }
  // Sel: hanya sheet pertama.
  const grid = new Map<string, string>();
  let sheetKe = 0; let diSheet = false; let pendingFormulaString: { r: number; c: number } | null = null;
  const setSel = (r: number, c: number, v: string) => { grid.set(`${r}|${c}`, v); };
  for (const rec of recs) {
    if (rec.op === 0x0809) { const tipe = rec.data.length >= 4 ? (rec.data[2] | (rec.data[3] << 8)) : 0; if (tipe === 0x0010) { sheetKe++; diSheet = sheetKe === 1; } continue; }
    if (rec.op === 0x000a) { if (diSheet) break; continue; }
    if (!diSheet) continue;
    const d = rec.data; const dv2 = new DataView(d.buffer, d.byteOffset, d.byteLength);
    const u16 = (p: number) => dv2.getUint16(p, true); const u32 = (p: number) => dv2.getUint32(p, true);
    if (rec.op === 0x0207 && pendingFormulaString) { const len = u16(0); const flags = d.length > 2 ? d[2] : 0; let teks = ''; if (flags & 1) teks = new TextDecoder('utf-16le').decode(d.slice(3, 3 + len * 2)); else teks = Array.from(d.slice(3, 3 + len)).map((c) => String.fromCharCode(c)).join(''); setSel(pendingFormulaString.r, pendingFormulaString.c, teks); pendingFormulaString = null; }
    else if (rec.op === 0x00fd && d.length >= 10) { const r = u16(0); const c = u16(2); const idx = u32(6); setSel(r, c, String(sst[idx] ?? '')); }
    else if (rec.op === 0x0203 && d.length >= 14) { const r = u16(0); const c = u16(2); setSel(r, c, String(dv2.getFloat64(6, true))); }
    else if (rec.op === 0x027e && d.length >= 10) { const r = u16(0); const c = u16(2); setSel(r, c, String(rkKeAngka(u32(6)))); }
    else if (rec.op === 0x0204 && d.length >= 8) { const r = u16(0); const c = u16(2); const len = u16(6); const flags = d[8] || 0; let teks = ''; if (flags & 1) teks = new TextDecoder('utf-16le').decode(d.slice(9, 9 + len * 2)); else teks = Array.from(d.slice(9, 9 + len)).map((c) => String.fromCharCode(c)).join(''); setSel(r, c, teks); }
    else if (rec.op === 0x00bd && d.length >= 6) { const r = u16(0); const cAwal = u16(2); const cAkhir = u16(d.length - 2); let p = 4; let c = cAwal; while (c <= cAkhir && p + 6 <= d.length - 2) { const rk = u32(p + 2); setSel(r, c, String(rkKeAngka(rk))); p += 6; c++; } }
    else if (rec.op === 0x0006 && d.length >= 20) { const r = u16(0); const c = u16(2); const hasil = dv2.getFloat64(6, true); const isString = (d[14] & 2) !== 0; if (isString) pendingFormulaString = { r, c }; else setSel(r, c, String(hasil)); }
    else if (rec.op === 0x0205) { /* BOOLERR: abaikan */ }
  }
  let maxR = -1; let maxC = -1;
  grid.forEach((_v, k) => { const [r, c] = k.split('|').map(Number); if (r > maxR) maxR = r; if (c > maxC) maxC = c; });
  const rows: string[][] = [];
  for (let r = 0; r <= maxR; r++) { const row: string[] = []; for (let c = 0; c <= Math.max(maxC, 7); c++) row.push(grid.get(`${r}|${c}`) || ''); rows.push(row); }
  return rows;
}

export default function ImportMassalPo() {
  const [namaPembuat, setNamaPembuat] = useState('');
  const [namaFile, setNamaFile] = useState('');
  const [previewValid, setPreviewValid] = useState<any[]>([]);
  const [previewGagal, setPreviewGagal] = useState<any[]>([]);
  const [previewInfo, setPreviewInfo] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [logs, setLogs] = useState<any[]>([]);
  const [loadingLog, setLoadingLog] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasil, setHasil] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [refSupplier, setRefSupplier] = useState<string[]>([]);
  const [refBahan, setRefBahan] = useState<string[]>([]);
  const [refSatuan, setRefSatuan] = useState<string[]>([]);
  const [cekSupplier, setCekSupplier] = useState('');
  const [cekBahan, setCekBahan] = useState('');
  const [cekSatuan, setCekSatuan] = useState('');
  const [templateError, setTemplateError] = useState('');
  const [templateMsg, setTemplateMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const dataValidasiRef = useRef<any>(null);

  const muatReferensi = async () => {
    const supplierKumpul: string[] = []; const bahanKumpul: string[] = []; const satuanKumpul: string[] = [];
    let contoh: any = null;
    const tanggalKeDdMmYyyy = (raw: any) => { const s = String(raw || '').trim(); const mDd = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s); if (mDd) return s.slice(0, 10); const mIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (mIso) return `${mIso[3]}/${mIso[2]}/${mIso[1]}`; return ''; };
    try { (await fetchAllLocal('sppg_supplier').catch(() => [])).forEach((r: any) => { const v = r.value || {}; supplierKumpul.push(String(v.nama || v.namaSupplier || v.supplier || '')); }); } catch {}
    const poRecs = await fetchAllLocal(PO_COLLECTION).catch(() => []);
    poRecs.forEach((r: any) => { const v = r.value || {}; const supplierPo = String(v.supplier || v.namaSupplier || '').trim(); supplierKumpul.push(supplierPo); (Array.isArray(v.items) ? v.items : []).forEach((it: any) => { const namaIt = String(it?.nama || it?.namaBarang || it?.namaBahan || it?.item || '').trim(); const satuanIt = String(it?.satuan || it?.unit || '').trim(); bahanKumpul.push(namaIt); satuanKumpul.push(satuanIt); if (!contoh && supplierPo && namaIt && satuanIt) { const qtyIt = Number(it?.qty ?? it?.jumlah ?? 0); const hargaIt = Number(it?.harga ?? it?.hargaSatuan ?? 0); if (qtyIt > 0 && hargaIt >= 0 && isFinite(qtyIt) && isFinite(hargaIt)) contoh = { supplier: supplierPo, bahan: namaIt, satuan: satuanIt, qty: qtyIt, harga: hargaIt, tanggal: tanggalKeDdMmYyyy(v.tanggal || v.tanggalTransaksi || v.tanggalPO || '') || '28/12/2026' }; } }); });
    for (const coll of ['sppg_master_bahan_baku', 'sppg_master_bahan', 'sppg_bahan_baku', 'sppg_bahan', 'sppg_master', 'sppg_master_bahan_pangan']) {
      try { (await fetchAllLocal(coll).catch(() => [])).forEach((r: any) => { const v = r.value || {}; bahanKumpul.push(String(v.nama || v.namaBarang || v.namaBahan || v.item || '')); satuanKumpul.push(String(v.satuan || v.unit || '')); (Array.isArray(v.items) ? v.items : []).forEach((it: any) => { bahanKumpul.push(String(it?.nama || it?.namaBarang || it?.namaBahan || '')); satuanKumpul.push(String(it?.satuan || it?.unit || '')); }); }); } catch {}
    }
    // Satuan juga dari PO / bahan yang sudah pernah dipakai sudah terkumpul di atas.
    const s = dedupSusun(supplierKumpul); const b = dedupSusun(bahanKumpul); const u = dedupSusun(satuanKumpul);
    setRefSupplier(s); setRefBahan(b); setRefSatuan(u);
    return { supplier: s, bahan: b, satuan: u, contoh };
  };

  const muatLog = async () => { setLoadingLog(true); try { setLogs(await fetchAllLocal(LOG_COLLECTION).catch(() => [])); } catch {} finally { setLoadingLog(false); } };
  useEffect(() => {
    muatLog();
    void muatReferensi().catch(() => {});
    (async () => {
      try {
        const st = await fetchAllLocal('sppg_settings').catch(() => []);
        const s = st.length ? (st[0].value || {}) : {};
        const nama = String(s.admin || s.namaAdmin || s.namaPengguna || s.namaUser || s.pengguna || '').trim();
        if (nama) setNamaPembuat(nama);
      } catch {}
      // Riwayat Versi Step 27 (idempotent).
      try {
        const targetTanggal = '28/12/2026'; const targetVersi = 'Step 27, Tambah Template + Import Massal PO di Admin';
        const targetPerubahan = 'Tambah Template + Import Massal PO di Admin dengan preview, validasi duplikat, tolak periode terkunci, status Draft, log audit, tanpa ubah PO manual / jurnal / laporan.';
        const targetPeminta = 'User';
        let done = false;
        for (const coll of ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi']) {
          try {
            const ex = await fetchAllLocal(coll).catch(() => []);
            if (ex.some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal && String(v.versi || v.namaVersi || '') === targetVersi; })) { done = true; break; }
            if (ex.length > 0) { try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-step27-import-massal-po-2026-12-28' }); done = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done = true; break; } } }
          } catch {}
        }
        if (!done) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-step27-import-massal-po-2026-12-28' }); } catch {} }
      } catch {}
      // Riwayat Versi Step 28 (idempotent).
      try {
        const targetTanggal = '28/12/2026'; const targetVersi = 'Step 28, Template Import PO diubah ke XLS dengan 2 sheet + droplist dari data aplikasi';
        const targetPerubahan = 'Template Import PO diubah ke XLS dengan 2 sheet (TEMPLATE_PO + REFERENSI) + droplist Supplier / Nama Bahan / Satuan dari data aplikasi + perbaikan di preview + dukung xls/xlsx/csv, tanpa ubah PO manual / jurnal / laporan.';
        const targetPeminta = 'User';
        let done = false;
        for (const coll of ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi']) {
          try {
            const ex = await fetchAllLocal(coll).catch(() => []);
            if (ex.some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal && String(v.versi || v.namaVersi || '') === targetVersi; })) { done = true; break; }
            if (ex.length > 0) { try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-step28-template-import-po-xls-droplist-2026-12-28' }); done = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done = true; break; } } }
          } catch {}
        }
        if (!done) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-step28-template-import-po-xls-droplist-2026-12-28' }); } catch {} }
      } catch {}
      // Riwayat Versi Step 29 (idempotent). Hanya Template PO yang diperbaiki.
      try {
        const targetTanggal = '28/12/2026'; const targetVersi = 'Step 29, Perbaiki Template PO kosong';
        const targetPerubahan = 'Perbaiki Template PO kosong: TEMPLATE_PO selalu ada header + 1 baris contoh CONTOH - HAPUS SEBELUM IMPORT yang nilainya koheren dari PO / referensi, REFERENSI selalu ada header + data live atau 1 baris (Belum ada data - isi di Master / PO dulu) per kolom, tambah sheet PETUNJUK, droplist tetap mengacu ke REFERENSI, gagal buat XLS tampilkan error dan jangan unduh file kosong. Validasi import, PO Draft, Sumber Import Massal, tanpa jurnal, dan Log Import tidak berubah.';
        const targetPeminta = 'User';
        let done = false;
        for (const coll of ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi']) {
          try {
            const ex = await fetchAllLocal(coll).catch(() => []);
            if (ex.some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal && String(v.versi || v.namaVersi || '') === targetVersi; })) { done = true; break; }
            if (ex.length > 0) { try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-step29-perbaiki-template-po-kosong-2026-12-28' }); done = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done = true; break; } } }
          } catch {}
        }
        if (!done) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-step29-perbaiki-template-po-kosong-2026-12-28' }); } catch {} }
      } catch {}
    })();
  }, []);

  const unduhTemplate = async () => {
    setTemplateError(''); setTemplateMsg('');
    try {
      const refs: any = await muatReferensi().catch(() => ({ supplier: refSupplier, bahan: refBahan, satuan: refSatuan, contoh: null }));
      const supplierLive: string[] = Array.isArray(refs?.supplier) ? refs.supplier : refSupplier;
      const bahanLive: string[] = Array.isArray(refs?.bahan) ? refs.bahan : refBahan;
      const satuanLive: string[] = Array.isArray(refs?.satuan) ? refs.satuan : refSatuan;
      // Baris contoh harus koheren: 1 item PO nyata (supplier + bahan + satuan + qty + harga dari transaksi yang sama).
      let contohData: any = refs?.contoh || null;
      if (!contohData) {
        if (!supplierLive.length || !bahanLive.length || !satuanLive.length) {
          contohData = { supplier: 'Pak Dery - UD Kapareksa', bahan: 'Beras Premium', satuan: 'kg', qty: 150, harga: 15400, tanggal: '28/12/2026' };
        } else {
          contohData = { supplier: supplierLive[0], bahan: bahanLive[0], satuan: satuanLive[0], qty: 1, harga: 0, tanggal: '28/12/2026' };
        }
      }
      const contohTanggal = /^\d{2}\/\d{2}\/\d{4}$/.test(String(contohData?.tanggal || '')) ? String(contohData.tanggal) : '28/12/2026';
      const contohQty = Number(contohData?.qty) > 0 ? Number(contohData.qty) : 1;
      const contohHarga = Number(contohData?.harga) >= 0 && isFinite(Number(contohData?.harga)) ? Number(contohData.harga) : 0;
      const contohSupplier = String(contohData?.supplier || '').trim() || 'Pak Dery - UD Kapareksa';
      const contohBahan = String(contohData?.bahan || '').trim() || 'Beras Premium';
      const contohSatuan = String(contohData?.satuan || '').trim() || 'kg';
      // No contoh tidak boleh sama dengan PO yang sudah ada, supaya tidak terkecoh sebagai duplikat.
      let contohNo = 'PI.2026.12.00999';
      try { const poAda = await fetchAllLocal(PO_COLLECTION).catch(() => []); const ada = new Set((poAda || []).map((r: any) => String(r.value?.no || r.value?.noBukti || r.value?.noPO || r.value?.pi || '').trim().toLowerCase()).filter(Boolean)); let n = 999; while (ada.has(contohNo.toLowerCase()) && n > 900) { n -= 1; contohNo = `PI.2026.12.${String(n).padStart(5, '0')}`; } if (ada.has(contohNo.toLowerCase())) contohNo = 'PI.2026.12.00999-CONTOH'; } catch {}
      // REFERENSI: data live; kolom yang masih kosong tampilkan 1 baris keterangan, bukan sel kosong.
      // Nilai contoh selalu dimasukkan ke REFERENSI bila belum ada, supaya contoh sesuai daftar REFERENSI.
      const placeholder = '(Belum ada data - isi di Master / PO dulu)';
      const refSupplierSheet: string[] = supplierLive.length ? [...supplierLive] : [placeholder];
      const refBahanSheet: string[] = bahanLive.length ? [...bahanLive] : [placeholder];
      const refSatuanSheet: string[] = satuanLive.length ? [...satuanLive] : [placeholder];
      const tambahJikaBelum = (arr: string[], val: string) => { if (!arr.some((x) => String(x).toLowerCase() === String(val).toLowerCase())) arr.push(val); };
      tambahJikaBelum(refSupplierSheet, contohSupplier); tambahJikaBelum(refBahanSheet, contohBahan); tambahJikaBelum(refSatuanSheet, contohSatuan);
      // Shared strings
      const ssMap = new Map<string, number>(); const ssArr: string[] = [];
      const ssIdx = (s: string) => { const t = String(s ?? ''); if (!ssMap.has(t)) { ssMap.set(t, ssArr.length); ssArr.push(t); } return ssMap.get(t)!; };
      const selS = (ref: string, val: string, style = 0) => `<c r="${ref}" t="s" s="${style}"><v>${ssIdx(val)}</v></c>`;
      const selN = (ref: string, val: number, style = 0) => `<c r="${ref}" s="${style}"><v>${val}</v></c>`;
      const instruksi = 'Hapus baris contoh (baris 3), jangan ubah header (baris 2). Pilih Supplier / Nama Bahan / Satuan dari droplist — jangan ketik bebas. Lihat sheet PETUNJUK.';
      // Sheet TEMPLATE_PO: baris 1 instruksi, baris 2 header, baris 3 contoh.
      let tRows = `<row r="1" ht="30"><c r="A1" t="s" s="2"><v>${ssIdx(instruksi)}</v></c></row>`;
      tRows += `<row r="2">${HEADER.map((h, i) => selS(`${colHuruf(i)}2`, h, 1)).join('')}</row>`;
      const contoh: (string | number)[] = [contohTanggal, contohNo, contohSupplier, contohBahan, contohSatuan, contohQty, contohHarga, 'CONTOH - HAPUS SEBELUM IMPORT'];
      tRows += `<row r="3">${contoh.map((v, i) => typeof v === 'number' ? selN(`${colHuruf(i)}3`, v) : selS(`${colHuruf(i)}3`, String(v))).join('')}</row>`;
      const supAkhir = Math.max(2, refSupplierSheet.length + 1); const bahanAkhir = Math.max(2, refBahanSheet.length + 1); const satuanAkhir = Math.max(2, refSatuanSheet.length + 1);
      const validations = `<dataValidations count="3"><dataValidation type="list" allowBlank="1" showDropDown="false" sqref="C3:C1002"><formula1>REFERENSI!$A$2:$A$${supAkhir}</formula1></dataValidation><dataValidation type="list" allowBlank="1" showDropDown="false" sqref="D3:D1002"><formula1>REFERENSI!$B$2:$B$${bahanAkhir}</formula1></dataValidation><dataValidation type="list" allowBlank="1" showDropDown="false" sqref="E3:E1002"><formula1>REFERENSI!$C$2:$C$${satuanAkhir}</formula1></dataValidation></dataValidations>`;
      const sheet1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:H1002"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="18"/><col min="2" max="2" width="22"/><col min="3" max="3" width="30"/><col min="4" max="4" width="30"/><col min="5" max="5" width="12"/><col min="6" max="6" width="10"/><col min="7" max="7" width="14"/><col min="8" max="8" width="32"/></cols><sheetData>${tRows}</sheetData><mergeCells count="1"><mergeCell ref="A1:H1"/></mergeCells>${validations}</worksheet>`;
      // Sheet REFERENSI
      const maxRef = Math.max(refSupplierSheet.length, refBahanSheet.length, refSatuanSheet.length, 1);
      let rRows = `<row r="1">${['Daftar Supplier', 'Daftar Nama Bahan', 'Daftar Satuan'].map((h, i) => selS(`${colHuruf(i)}1`, h, 1)).join('')}</row>`;
      for (let i = 0; i < maxRef; i++) {
        const cells = [refSupplierSheet[i] || '', refBahanSheet[i] || '', refSatuanSheet[i] || ''].map((v, ci) => v ? selS(`${colHuruf(ci)}${i + 2}`, v) : `<c r="${colHuruf(ci)}${i + 2}"/>`).join('');
        rRows += `<row r="${i + 2}">${cells}</row>`;
      }
      const sheet2 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:C${maxRef + 1}"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="30"/><col min="2" max="2" width="30"/><col min="3" max="3" width="16"/></cols><sheetData>${rRows}</sheetData></worksheet>`;
      // Sheet PETUNJUK
      const petunjukBaris = ['PETUNJUK IMPORT MASSAL PO', '1. Isi hanya di sheet TEMPLATE_PO, mulai baris 4 (baris 3 adalah contoh).', '2. Hapus baris CONTOH (baris 3 di TEMPLATE_PO) sebelum import — baris CONTOH ditolak dan tidak tersimpan.', '3. Pilih Supplier / Nama Bahan / Satuan dari droplist yang mengacu ke sheet REFERENSI — jangan ketik bebas.', '4. Format tanggal dd/mm/yyyy, contoh 28/12/2026.', '5. Qty harus lebih dari 0 (Qty > 0).', '6. Harga harus 0 atau lebih (Harga >= 0).', '7. No PO / No Faktur PI tidak boleh duplikat di dalam file dan tidak boleh sama dengan PO yang sudah ada.', '8. Periode Tutup Buku / Tutup Periode ditolak. Hanya baris Valid yang disimpan sebagai PO Draft, Sumber = Import Massal, tanpa jurnal langsung.', '9. Kalau REFERENSI masih menampilkan (Belum ada data - isi di Master / PO dulu), isi dulu di Master / PO, lalu unduh ulang template.'];
      let pRows = '';
      petunjukBaris.forEach((teks, i) => { pRows += `<row r="${i + 1}"${i === 0 ? ' ht="20"' : ' ht="30"'}><c r="A${i + 1}" t="s" s="${i === 0 ? 1 : 0}"><v>${ssIdx(teks)}</v></c></row>`; });
      const sheet3 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:A${petunjukBaris.length}"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="120"/></cols><sheetData>${pRows}</sheetData></worksheet>`;
      const sharedXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${ssArr.length}" uniqueCount="${ssArr.length}">${ssArr.map((s) => `<si><t xml:space="preserve">${escXml(s)}</t></si>`).join('')}</sst>`;
      const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="TEMPLATE_PO" sheetId="1" r:id="rId1"/><sheet name="REFERENSI" sheetId="2" r:id="rId2"/><sheet name="PETUNJUK" sheetId="3" r:id="rId3"/></sheets></workbook>`;
      const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
      const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;
      const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
      const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF9C0006"/><name val="Calibri"/></font></fonts><fills><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9E1F2"/><bgColor rgb="FFD9E1F2"/></patternFill></fill></fills><borders><border><left/><right/><top/><bottom/></border></borders><cellStyleXfs><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0"/></cellXfs><cellStyles><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
      // Validasi isi sebelum unduh: file kosong / sheet kosong tidak boleh terunduh.
      // Teks tersimpan di sharedStrings (ssArr), sheet XML hanya berisi indeks — jadi cek ssArr, bukan literal di sheet XML.
      if (!sheet1 || !sheet1.includes('<row r="3"') || !ssArr.includes('CONTOH - HAPUS SEBELUM IMPORT') || !HEADER.every((h) => ssArr.includes(h))) throw new Error('Template gagal dibuat: isi TEMPLATE_PO tidak lengkap.');
      if (!sheet2 || !ssArr.includes('Daftar Supplier') || !ssArr.includes('Daftar Nama Bahan') || !ssArr.includes('Daftar Satuan') || !ssArr.includes(contohSupplier) || !ssArr.includes(contohBahan) || !ssArr.includes(contohSatuan)) throw new Error('Template gagal dibuat: isi REFERENSI tidak lengkap.');
      if (!sheet3 || !ssArr.includes('PETUNJUK IMPORT MASSAL PO') || !ssArr.some((x) => x.includes('Qty > 0')) || !ssArr.some((x) => x.includes('Harga >= 0'))) throw new Error('Template gagal dibuat: isi PETUNJUK tidak lengkap.');
      if (!sharedXml || ssArr.length < 10) throw new Error('Template gagal dibuat: isi file tidak lengkap.');
      const blob = buildZip([
        { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
        { name: '_rels/.rels', data: enc.encode(rootRels) },
        { name: 'xl/workbook.xml', data: enc.encode(workbook) },
        { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(rels) },
        { name: 'xl/worksheets/sheet1.xml', data: enc.encode(sheet1) },
        { name: 'xl/worksheets/sheet2.xml', data: enc.encode(sheet2) },
        { name: 'xl/worksheets/sheet3.xml', data: enc.encode(sheet3) },
        { name: 'xl/sharedStrings.xml', data: enc.encode(sharedXml) },
        { name: 'xl/styles.xml', data: enc.encode(styles) },
      ]);
      if (!blob || blob.size <= 0) throw new Error('Template gagal dibuat: file kosong (0KB) tidak diunduh. Coba lagi.');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'Template_Import_Massal_PO.xlsx'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setTemplateMsg(`Template berhasil diunduh: TEMPLATE_PO (header + 1 baris contoh), REFERENSI (${refSupplierSheet.length} supplier, ${refBahanSheet.length} bahan, ${refSatuanSheet.length} satuan), PETUNJUK. Hapus baris CONTOH sebelum import.`);
    } catch (e: any) {
      setTemplateError(e?.message || 'Gagal membuat Template PO. File kosong tidak diunduh. Coba lagi.');
    }
  };

  const validasiBaris = (rowsInput: any[], ctx: any) => {
    const valid: any[] = []; const gagal: any[] = []; const noDiFile = new Set<string>();
    const { noAda, supplierSet, bahanSet, satuanSet, terkunci } = ctx;
    [...rowsInput].sort((a, b) => (a.barisKe || 0) - (b.barisKe || 0)).forEach((src) => {
      const row = { ...src };
      const alasan: string[] = []; let supplierSalah = false; let namaSalah = false; let satuanSalah = false;
      const keterangan = String(row.keterangan || '').trim();
      if (/CONTOH/i.test(keterangan) || /CONTOH/i.test(String(row.no || ''))) alasan.push('Baris masih bertanda CONTOH — hapus baris contoh sebelum import.');
      const iso = parseDdMmYyyy(serialExcelKeTanggal(row.tanggalRaw));
      if (!String(row.tanggalRaw || '').trim()) alasan.push('Tanggal kosong.');
      else if (!iso) alasan.push('Format Tanggal bukan dd/mm/yyyy.');
      else if (terkunci.has(iso.slice(0, 7))) alasan.push(`Tanggal masuk periode terkunci (Tutup Buku / Tutup Periode ${iso.slice(0, 7)}).`);
      const no = String(row.no || '').trim();
      if (!no) alasan.push('No PO / No Faktur PI kosong.');
      else if (noDiFile.has(no.toLowerCase())) alasan.push('No PO / No Faktur PI duplikat di dalam file yang sama.');
      else if (noAda.has(no.toLowerCase())) alasan.push('No PO / No Faktur PI sudah ada di database.');
      const supplier = String(row.supplier || '').trim();
      if (!supplier) { alasan.push('Supplier kosong.'); supplierSalah = true; }
      else if (supplierSet.size > 0 && !supplierSet.has(supplier.toLowerCase())) { alasan.push('Supplier tidak ada di master supplier / PO yang sudah ada.'); supplierSalah = true; }
      const nama = String(row.nama || '').trim();
      if (!nama) { alasan.push('Nama Bahan kosong.'); namaSalah = true; }
      else if (bahanSet.size > 0 && !bahanSet.has(nama.toLowerCase())) { alasan.push('Nama Bahan tidak ada di Master Bahan Baku / PO yang sudah ada.'); namaSalah = true; }
      const satuan = String(row.satuan || '').trim();
      if (!satuan) { alasan.push('Satuan kosong.'); satuanSalah = true; }
      else if (satuanSet.size > 0 && !satuanSet.has(satuan.toLowerCase())) { alasan.push('Satuan tidak ada di Master Bahan Baku / PO yang sudah ada.'); satuanSalah = true; }
      const qty = parseAngka(row.qtyRaw, !!row.pakaiTitikKoma);
      if (!String(row.qtyRaw ?? '').trim()) alasan.push('Qty kosong.');
      else if (!(qty > 0)) alasan.push('Qty harus lebih dari 0.');
      const harga = parseAngka(row.hargaRaw, !!row.pakaiTitikKoma);
      if (!String(row.hargaRaw ?? '').trim()) alasan.push('Harga kosong.');
      else if (harga < 0 || !isFinite(harga)) alasan.push('Harga tidak boleh kurang dari 0.');
      if (no) noDiFile.add(no.toLowerCase());
      const out = { ...row, tanggal: iso, qty: isFinite(qty) ? qty : row.qty, harga: isFinite(harga) ? harga : row.harga, total: isFinite(qty) && isFinite(harga) ? Math.round(qty * harga) : (row.total || 0) };
      if (alasan.length) gagal.push({ ...out, alasan: alasan.join(' '), supplierSalah, namaSalah, satuanSalah });
      else valid.push(out);
    });
    return { valid, gagal };
  };

  const bacaFile = async (file: File) => {
    setPreviewError(''); setPreviewInfo(''); setHasil(null); setMsg(''); setErr('');
    const isCsv = /\.csv$/i.test(file.name); const isXlsx = /\.xlsx$/i.test(file.name); const isXls = /\.xls$/i.test(file.name);
    if (!isCsv && !isXlsx && !isXls) { setPreviewError('Pilih file .xls, .xlsx, atau .csv (template di atas). Tipe file lain ditolak.'); return; }
    let semua: string[][] = []; let pakaiTitikKoma = false;
    try {
      if (isCsv) {
        const teks = await file.text().catch(() => '');
        pakaiTitikKoma = teks.split(/\r?\n/)[0].includes(';');
        semua = parseCsv(teks).filter((r) => !(r.length === 1 && String(r[0] || '').trim().startsWith('#')));
      } else {
        const buf = await file.arrayBuffer();
        semua = isXlsx ? await parseXlsx(buf) : parseXls(buf);
        semua = semua.filter((r) => r.some((c) => String(c || '').trim() !== ''));
      }
    } catch (e: any) { setPreviewError(e?.message || 'Gagal membaca file.'); return; }
    if (!semua.length) { setPreviewError(isCsv ? 'File CSV kosong.' : 'File kosong.'); return; }
    const headerIdx = semua.findIndex((r) => HEADER.every((h, i) => String(r[i] || '').trim() === h));
    if (headerIdx < 0) { setPreviewError(`Header tidak sesuai template. Header harus persis: ${HEADER.join(' | ')}`); return; }
    const refs = await muatReferensi().catch(() => ({ supplier: refSupplier, bahan: refBahan, satuan: refSatuan }));
    let poAda: any[] = [];
    try { poAda = await fetchAllLocal(PO_COLLECTION).catch(() => []); } catch {}
    const noAda = new Set(poAda.map((r: any) => String(r.value?.no || r.value?.noBukti || r.value?.noPO || r.value?.pi || '').trim().toLowerCase()).filter(Boolean));
    const supplierSet = new Set((refs.supplier || []).map((x: string) => x.toLowerCase()));
    const bahanSet = new Set((refs.bahan || []).map((x: string) => x.toLowerCase()));
    const satuanSet = new Set((refs.satuan || []).map((x: string) => x.toLowerCase()));
    const terkunci = new Set<string>();
    for (const coll of ['sppg_kunci_periode', 'sppg_kunci', 'sppg_periode_terkunci', 'sppg_tutup_periode', 'sppg_tutup_buku', 'sppg_tutup_buku_harian']) {
      try { (await fetchAllLocal(coll).catch(() => [])).forEach((r: any) => { const v = r.value || {}; const b = String(v.bulan || v.periode || v.tanggal || '').slice(0, 7); if (!/^\d{4}-\d{2}$/.test(b)) return; const status = String(v.status || v.statusPeriode || '').trim().toLowerCase(); const terk = v.terkunci === true || v.dikunci === true || v.terkunciPeriode === true || ['terkunci', 'dikunci', 'tutup', 'tertutup', 'locked', 'closed'].includes(status); if (terk) terkunci.add(b); }); } catch {}
    }
    const ctx = { noAda, supplierSet, bahanSet, satuanSet, terkunci };
    dataValidasiRef.current = ctx;
    const mentah = semua.slice(headerIdx + 1).map((cells, idx) => {
      const [tanggalRaw, noRaw, supplierRaw, namaRaw, satuanRaw, qtyRaw, hargaRaw, ketRaw] = [...cells, '', '', '', '', '', '', '', ''].slice(0, 8);
      return { barisKe: headerIdx + idx + 2, tanggalRaw: String(tanggalRaw || '').trim(), no: String(noRaw || '').trim(), supplier: String(supplierRaw || '').trim(), nama: String(namaRaw || '').trim(), satuan: String(satuanRaw || '').trim(), qtyRaw: String(qtyRaw ?? '').trim(), hargaRaw: String(hargaRaw ?? '').trim(), keterangan: String(ketRaw || '').trim(), pakaiTitikKoma, qty: 0, harga: 0, total: 0, tanggal: '' };
    }).filter((r) => [r.tanggalRaw, r.no, r.supplier, r.nama, r.satuan, r.qtyRaw, r.hargaRaw, r.keterangan].some((x) => String(x || '').trim() !== ''));
    const { valid, gagal } = validasiBaris(mentah, ctx);
    setNamaFile(file.name); setPreviewValid(valid); setPreviewGagal(gagal);
    setPreviewInfo(`File: ${file.name} • ${valid.length} baris Valid • ${gagal.length} baris Gagal. Baris Gagal tidak ikut tersimpan.`);
  };

  const perbaikiBarisGagal = (barisKe: number, field: 'supplier' | 'nama' | 'satuan', nilai: string) => {
    const ctx = dataValidasiRef.current;
    if (!ctx) return;
    const semua = [...previewValid, ...previewGagal].map((r: any) => r.barisKe === barisKe ? { ...r, [field]: nilai } : { ...r });
    const { valid, gagal } = validasiBaris(semua, ctx);
    setPreviewValid(valid); setPreviewGagal(gagal);
    setPreviewInfo(`File: ${namaFile || 'preview'} • ${valid.length} baris Valid • ${gagal.length} baris Gagal. Baris Gagal tidak ikut tersimpan.`);
  };

  const simpan = async () => {
    if (saving) return;
    setErr(''); setMsg(''); setHasil(null);
    const pembuat = String(namaPembuat || '').trim();
    if (!pembuat) { setErr('Nama pembuat (Admin) wajib diisi.'); return; }
    if (!previewValid.length) { setErr('Tidak ada baris Valid untuk disimpan.'); return; }
    const now = new Date();
    const batchId = `IMPORT-PO-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
    const batchLabel = `${fmtTanggalJam(now)} — ${pembuat}`;
    setSaving(true);
    let saved = 0; let error: string | null = null;
    try {
      for (const row of previewValid) {
        const value = {
          tanggal: row.tanggal, tanggalInput: todayISO, tanggalTransaksi: row.tanggal,
          no: row.no, noBukti: row.no, noPO: row.no, pi: row.no,
          supplier: row.supplier, namaSupplier: row.supplier,
          items: [{ nama: row.nama, namaBarang: row.nama, qty: row.qty, jumlah: row.qty, satuan: row.satuan, harga: row.harga, hargaSatuan: row.harga, subtotal: row.total, total: row.total }],
          total: row.total, grandTotal: row.total, nominal: row.total,
          keterangan: row.keterangan, status: 'Draft', statusBayar: 'Draft',
          sumber: 'Import Massal', sumber_import: 'Import Massal', batch_import: batchLabel, batchImport: batchLabel, batchId,
          pembuat, penyetuju: '', dibuatOleh: pembuat, namaFile, tanggalImport: todayISO,
        };
        await apiLocal('records.create', { collection: PO_COLLECTION, value, idempotency_key: `po-import-massal-${batchId}-${String(row.no).replace(/[^A-Za-z0-9]+/g, '-')}` });
        saved += 1;
      }
    } catch (e: any) { error = e instanceof Error ? e.message : String(e); }
    let reloadError: string | null = null;
    try {
      await muatLog();
      await apiLocal('records.create', { collection: LOG_COLLECTION, value: { tanggal: todayISO, waktu: fmtTanggalJam(now), user: pembuat, nama: pembuat, jabatan: 'Admin', namaFile, jumlahValid: previewValid.length, sukses: saved, jumlahGagal: previewGagal.length, gagal: previewGagal.length, totalBaris: previewValid.length + previewGagal.length, batchId, batch_import: batchLabel, batch: batchLabel, status: error ? 'Sebagian tersimpan' : 'Selesai' }, idempotency_key: `log-import-po-${batchId}` });
      await muatLog();
    } catch (e: any) { reloadError = e instanceof Error ? e.message : String(e); }
    setHasil({ saved, remaining: previewValid.length - saved, error, reloadError });
    if (!error) { setMsg(`Import selesai: ${saved} PO tersimpan sebagai Draft.`); setPreviewValid([]); setPreviewGagal([]); setNamaFile(''); if (fileRef.current) fileRef.current.value = ''; }
    setSaving(false);
  };

  const statusCek = (nilai: string, daftar: string[]) => {
    const t = String(nilai || '').trim(); if (!t) return '';
    return daftar.some((x) => x.toLowerCase() === t.toLowerCase()) ? 'Cocok dengan data aplikasi.' : 'Tidak cocok dengan data aplikasi — pilih dari droplist.';
  };

  return <section className="card p-4 mt-4">
    <h3 className="font-extrabold text-[15px] [overflow-wrap:anywhere]">Import Massal PO (Admin)</h3>
    <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">PO hasil import berstatus Draft, Sumber Import Massal, tanpa jurnal. Jurnal baru muncul nanti saat BAST / Invoice / pembayaran seperti biasa, basis kas. Penyetuju masih kosong sampai disetujui terpisah.</p>
    <div className="flex flex-wrap gap-2 mt-3">
      <button type="button" className="btn btn-w" onClick={() => void unduhTemplate()}><Download size={16} /> Download Template</button>
      <button type="button" className="btn btn-w" onClick={() => fileRef.current?.click()}><Upload size={16} /> Import Massal</button>
      <input ref={fileRef} type="file" accept=".csv,.xls,.xlsx" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void bacaFile(f); }} />
    </div>
    {templateError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{templateError}</p>}
    {templateMsg && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{templateMsg}</p>}
    <div className="mt-4 rounded-xl border border-slate-200 p-3">
      <h4 className="font-extrabold text-[13px]">Cek Ejaan Referensi (dari data aplikasi)</h4>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Ketik / cari di droplist untuk cek ejaan yang benar sebelum isi template. Daftar diambil live dari Master Bahan Baku / supplier yang ada di aplikasi.</p>
      <div className="grid sm:grid-cols-3 gap-4 mt-3">
        <div><label className="label">Supplier</label><input className="input" list="ref-supplier-list" value={cekSupplier} onChange={(e) => setCekSupplier(e.target.value)} placeholder="Cari supplier…" /><datalist id="ref-supplier-list">{refSupplier.map((x) => <option key={x} value={x} />)}</datalist>{cekSupplier && <p className="text-[11px] mt-1 [overflow-wrap:anywhere]" style={{ color: statusCek(cekSupplier, refSupplier).startsWith('Cocok') ? '#0f6a4a' : '#dc2626' }}>{statusCek(cekSupplier, refSupplier)}</p>}</div>
        <div><label className="label">Nama Bahan</label><input className="input" list="ref-bahan-list" value={cekBahan} onChange={(e) => setCekBahan(e.target.value)} placeholder="Cari nama bahan…" /><datalist id="ref-bahan-list">{refBahan.map((x) => <option key={x} value={x} />)}</datalist>{cekBahan && <p className="text-[11px] mt-1 [overflow-wrap:anywhere]" style={{ color: statusCek(cekBahan, refBahan).startsWith('Cocok') ? '#0f6a4a' : '#dc2626' }}>{statusCek(cekBahan, refBahan)}</p>}</div>
        <div><label className="label">Satuan</label><input className="input" list="ref-satuan-list" value={cekSatuan} onChange={(e) => setCekSatuan(e.target.value)} placeholder="Cari satuan…" /><datalist id="ref-satuan-list">{refSatuan.map((x) => <option key={x} value={x} />)}</datalist>{cekSatuan && <p className="text-[11px] mt-1 [overflow-wrap:anywhere]" style={{ color: statusCek(cekSatuan, refSatuan).startsWith('Cocok') ? '#0f6a4a' : '#dc2626' }}>{statusCek(cekSatuan, refSatuan)}</p>}</div>
      </div>
      <p className="text-[11px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Supplier: {refSupplier.length} • Nama Bahan: {refBahan.length} • Satuan: {refSatuan.length}. Kalau daftar kosong, data diambil dari nilai unik PO yang sudah ada.</p>
    </div>
    <div className="grid sm:grid-cols-2 gap-4 mt-4">
      <div><label className="label">Nama Pembuat (Admin) *</label><input className="input" value={namaPembuat} onChange={(e) => setNamaPembuat(e.target.value)} placeholder="Nama Admin yang import" /></div>
      <div><label className="label">Penyetuju</label><input className="input" readOnly value="" placeholder="Kosong sampai disetujui terpisah" /></div>
    </div>
    {previewError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{previewError}</p>}
    {previewInfo && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{previewInfo}</p>}
    {previewValid.length > 0 && <div className="mt-4"><h4 className="font-extrabold text-[14px]">Preview — Baris Valid ({previewValid.length})</h4><div className="overflow-x-auto scroll-thin mt-2"><table className="w-full min-w-[860px]"><thead><tr><th className="th">Baris</th><th className="th">Tanggal</th><th className="th">No PO / No Faktur PI</th><th className="th">Supplier</th><th className="th">Nama Bahan</th><th className="th">Satuan</th><th className="th text-right">Qty</th><th className="th text-right">Harga</th><th className="th text-right">Total</th></tr></thead><tbody>{previewValid.map((r: any, i: number) => <tr key={i}><td className="td num">{r.barisKe}</td><td className="td whitespace-nowrap">{r.tanggalRaw}</td><td className="td [overflow-wrap:anywhere]">{r.no}</td><td className="td [overflow-wrap:anywhere]">{r.supplier}</td><td className="td [overflow-wrap:anywhere]">{r.nama}</td><td className="td [overflow-wrap:anywhere]">{r.satuan}</td><td className="td num text-right">{Number(r.qty).toLocaleString('id-ID')}</td><td className="td num text-right">{fmtRp(r.harga)}</td><td className="td num text-right font-bold">{fmtRp(r.total)}</td></tr>)}</tbody></table></div></div>}
    {previewGagal.length > 0 && <div className="mt-4"><h4 className="font-extrabold text-[14px]">Preview — Baris Gagal ({previewGagal.length}) — tidak ikut tersimpan</h4><p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Sel yang salah menampilkan droplist dari data aplikasi — pilih nilai yang valid untuk memperbaiki baris tanpa upload ulang.</p><div className="overflow-x-auto scroll-thin mt-2"><table className="w-full min-w-[980px]"><thead><tr><th className="th">Baris</th><th className="th">No PO / No Faktur PI</th><th className="th">Supplier</th><th className="th">Nama Bahan</th><th className="th">Satuan</th><th className="th">Alasan Gagal</th></tr></thead><tbody>{previewGagal.map((r: any, i: number) => <tr key={i}><td className="td num">{r.barisKe}</td><td className="td [overflow-wrap:anywhere]">{r.no || '-'}</td><td className="td [overflow-wrap:anywhere]">{r.supplierSalah ? <select className="input" value="" onChange={(e) => { if (e.target.value) perbaikiBarisGagal(r.barisKe, 'supplier', e.target.value); }}><option value="">{r.supplier ? `Salah: ${r.supplier} — pilih yang benar` : 'Pilih Supplier'}</option>{refSupplier.map((x) => <option key={x} value={x}>{x}</option>)}</select> : (r.supplier || '-')}</td><td className="td [overflow-wrap:anywhere]">{r.namaSalah ? <select className="input" value="" onChange={(e) => { if (e.target.value) perbaikiBarisGagal(r.barisKe, 'nama', e.target.value); }}><option value="">{r.nama ? `Salah: ${r.nama} — pilih yang benar` : 'Pilih Nama Bahan'}</option>{refBahan.map((x) => <option key={x} value={x}>{x}</option>)}</select> : (r.nama || '-')}</td><td className="td [overflow-wrap:anywhere]">{r.satuanSalah ? <select className="input" value="" onChange={(e) => { if (e.target.value) perbaikiBarisGagal(r.barisKe, 'satuan', e.target.value); }}><option value="">{r.satuan ? `Salah: ${r.satuan} — pilih yang benar` : 'Pilih Satuan'}</option>{refSatuan.map((x) => <option key={x} value={x}>{x}</option>)}</select> : (r.satuan || '-')}</td><td className="td font-bold text-red-600 [overflow-wrap:anywhere]">{r.alasan}</td></tr>)}</tbody></table></div></div>}
    <div className="flex flex-wrap gap-2 mt-4"><button type="button" className="btn btn-p" disabled={saving || previewValid.length === 0} onClick={simpan}>{saving ? 'Menyimpan…' : `Simpan ${previewValid.length} Baris Valid`}</button><button type="button" className="btn btn-w" onClick={() => { setPreviewValid([]); setPreviewGagal([]); setPreviewInfo(''); setNamaFile(''); if (fileRef.current) fileRef.current.value = ''; }}>Batal / Bersihkan Preview</button></div>
    {err && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{err}</p>}
    {msg && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{msg}</p>}
    {hasil && <p className="text-[13px] font-bold mt-3 [overflow-wrap:anywhere]">Tersimpan: {hasil.saved} • Belum tersimpan: {hasil.remaining}{hasil.error ? ` • Error: ${hasil.error}` : ''}{hasil.reloadError ? ` • Error muat ulang: ${hasil.reloadError}` : ''}</p>}
    <div className="mt-5"><h4 className="font-extrabold text-[14px]">Log Import</h4><div className="overflow-x-auto scroll-thin mt-2"><table className="w-full min-w-[860px]"><thead><tr><th className="th">Tanggal</th><th className="th">User</th><th className="th">Nama File</th><th className="th text-right">Sukses</th><th className="th text-right">Gagal</th><th className="th">Batch</th></tr></thead><tbody>{[...logs].sort((a: any, b: any) => String(b.value?.waktu || '').localeCompare(String(a.value?.waktu || ''))).map((r: any) => { const v = r.value || {}; return <tr key={r.id}><td className="td whitespace-nowrap">{String(v.waktu || v.tanggal || '-')}</td><td className="td [overflow-wrap:anywhere]">{String(v.user || v.nama || '-')}</td><td className="td [overflow-wrap:anywhere]">{String(v.namaFile || '-')}</td><td className="td num text-right">{Number(v.sukses ?? v.jumlahValid ?? 0)}</td><td className="td num text-right">{Number(v.gagal ?? v.jumlahGagal ?? 0)}</td><td className="td [overflow-wrap:anywhere]">{String(v.batch_import || v.batch || v.batchId || '-')}</td></tr>; })}{!loadingLog && logs.length === 0 && <tr><td className="td" colSpan={6}>Belum ada Log Import.</td></tr>}{loadingLog && <tr><td className="td" colSpan={6}>Memuat Log Import…</td></tr>}</tbody></table></div></div>
  </section>;
}
