import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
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

// Header template: sama persis dengan form Tambah Operasional di aplikasi.
// Urutan kolom: Tanggal | Nomor Dokumen | Uraian | Kategori Transaksi | Subkategori | Item | Nominal | Biaya Admin | Keterangan.
// File lama (8 kolom, dengan Item tapi tanpa Biaya Admin) dan file lama
// (7 kolom, tanpa Item) tetap diterima saat import; Biaya Admin dianggap 0.
const HEADER = ['Tanggal', 'Nomor Dokumen', 'Uraian', 'Kategori Transaksi', 'Subkategori', 'Item', 'Nominal', 'Biaya Admin', 'Keterangan'];
const HEADER_TANPA_BIAYA_ADMIN = ['Tanggal', 'Nomor Dokumen', 'Uraian', 'Kategori Transaksi', 'Subkategori', 'Item', 'Nominal', 'Keterangan'];
const HEADER_LAMA = ['Tanggal', 'Nomor Dokumen', 'Uraian', 'Kategori Transaksi', 'Subkategori', 'Nominal', 'Keterangan'];
// Droplist sama persis dengan form Tambah Operasional di aplikasi (OPS_KATEGORI / OPS_ITEMS di App.tsx):
// Kategori Transaksi = 7 kategori; Subkategori = Operasional, PIC Sekolah, Kader, Survey Pasar;
// Item = daftar Item per Kategori (OPS_ITEMS) + 'Lainnya / Input Manual'.
const KATEGORI_TRANSAKSI_LIST = ['Bahan Bakar & Gas', 'Listrik Air Telepon & Internet', 'ATK & Keperluan Kantor', 'Perawatan & Service Alat Dapur', 'Transportasi & Distribusi', 'Kebersihan & Sanitasi', 'Lainnya Sesuai Juknis'];
const SUBKATEGORI_LIST = ['Operasional', 'PIC Sekolah', 'Kader', 'Survey Pasar'];
const OPS_ITEMS_IMPORT: Record<string, string[]> = {
  'Bahan Bakar & Gas': ['Gas LPG', 'BBM', 'Minyak Tanah'],
  'Listrik Air Telepon & Internet': ['Token / Tagihan Listrik', 'PDAM / Air', 'Pulsa / Paket Internet', 'Telepon'],
  'ATK & Keperluan Kantor': ['Kertas HVS', 'Tinta Printer', 'Fotocopy / Print', 'Map / Amplop', 'Pulpen / Spidol'],
  'Perawatan & Service Alat Dapur': ['Service Kompor', 'Service Freezer', 'Service Rice Cooker', 'Perawatan Peralatan Dapur'],
  'Transportasi & Distribusi': ['Ongkos Kirim / Transport Distribusi', 'Sewa Kendaraan Distribusi', 'Parkir / Tol Distribusi'],
  'Kebersihan & Sanitasi': ['Sabun Pel', 'Disinfektan', 'Sapu / Pel', 'Tempat Sampah'],
  'Lainnya Sesuai Juknis': ['Lainnya Sesuai Juknis'],
};
const OPS_ITEM_LAINNYA = 'Lainnya / Input Manual';
const itemListFor = (kat: string): string[] => (kat && OPS_ITEMS_IMPORT[kat] ? [...OPS_ITEMS_IMPORT[kat], OPS_ITEM_LAINNYA] : []);
// Daftar Item per Kategori diambil dari data Operasional yang sudah
// tersimpan di sistem (koleksi sppg_ops) — sumber yang sama dengan form
// Tambah Operasional. Bukan daftar hardcode pendek.
const opsItemsDariRecords = (recs: any[]): Record<string, string[]> => {
  const norm = (k: any) => { const s = String(k || '').trim(); return s === 'Lainnya' ? 'Lainnya Sesuai Juknis' : s; };
  const map: Record<string, Set<string>> = {};
  (recs || []).forEach((r: any) => {
    const v = r?.value || {};
    const kat = norm(v.kategoriTransaksi || v.kategori);
    const it = String(v.itemPilihan || v.item || '').trim();
    if (!kat || !it || it === OPS_ITEM_LAINNYA) return;
    if (!map[kat]) map[kat] = new Set();
    map[kat].add(it);
  });
  const out: Record<string, string[]> = {};
  Object.keys(map).forEach((k) => { out[k] = [...map[k]]; });
  return out;
};
const __itemRangeName = (kat: string) => 'Item_' + String(kat || '').replace(/ /g, '_').replace(/&/g, 'Dan').replace(/\//g, '_').replace(/-/g, '_');

const skOf = (iso: string) => {
  if (!iso) return '-';
  if (iso < '2026-10-14') return 'SK 401.1/2025';
  if (iso <= '2026-11-01') return 'SK 63539/2026';
  return 'SK 63551/2026';
};
const escXml = (v: string) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const validDate = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim()); if (!m) return false;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00`);
  return !isNaN(d.getTime()) && d.getFullYear() === Number(m[1]) && d.getMonth() + 1 === Number(m[2]) && d.getDate() === Number(m[3]);
};
const excelSerialToISO = (n: number) => {
  if (!isFinite(n) || n < 20000 || n > 90000) return '';
  const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
  return d.toISOString().slice(0, 10);
};
const normTanggal = (raw: string) => {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const num = Number(s);
  if (/^\d+(\.\d+)?$/.test(s) && isFinite(num)) { const iso = excelSerialToISO(num); if (iso) return iso; }
  return s;
};

// ---------- Template XLSX asli (ZIP) dengan droplist Excel ----------
// File .xlsx valid (Office Open XML) dibuat manual sebagai ZIP STORE
// agar bisa dibuka di Microsoft Excel, WPS, dan Google Sheets.
// Bukan CSV/teks/HTML diganti ekstensi.
const __crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const __crc32 = (bytes: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < bytes.length; i++) c = __crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const __dosDateTime = () => { const d = new Date(); const dosTime = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds() / 2)) & 31); const dosDate = (((Math.max(1980, d.getFullYear()) - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31); return { dosTime, dosDate }; };
const __zipStore = (files: { name: string; data: Uint8Array }[]): Blob => {
  const enc = new TextEncoder();
  const { dosTime, dosDate } = __dosDateTime();
  const chunks: Uint8Array[] = [];
  const centrals: { name: Uint8Array; crc: number; size: number; offset: number }[] = [];
  let offset = 0;
  const pushU16 = (v: number) => { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, v, true); chunks.push(b); offset += 2; };
  const pushU32 = (v: number) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v >>> 0, true); chunks.push(b); offset += 4; };
  const pushBytes = (b: Uint8Array) => { chunks.push(b); offset += b.length; };
  for (const f of files) {
    const nameBytes = enc.encode(f.name);
    const crc = __crc32(f.data);
    const localOffset = offset;
    pushU32(0x04034b50); pushU16(20); pushU16(0x0800); pushU16(0); pushU16(dosTime); pushU16(dosDate);
    pushU32(crc); pushU32(f.data.length); pushU32(f.data.length); pushU16(nameBytes.length); pushU16(0);
    pushBytes(nameBytes); pushBytes(f.data);
    centrals.push({ name: nameBytes, crc, size: f.data.length, offset: localOffset });
  }
  const centralStart = offset;
  for (const c of centrals) {
    pushU32(0x02014b50); pushU16(20); pushU16(20); pushU16(0x0800); pushU16(0); pushU16(dosTime); pushU16(dosDate);
    pushU32(c.crc); pushU32(c.size); pushU32(c.size); pushU16(c.name.length); pushU16(0); pushU16(0); pushU16(0); pushU16(0);
    pushU32(0); pushU32(c.offset); pushBytes(c.name);
  }
  const centralSize = offset - centralStart;
  pushU32(0x06054b50); pushU16(0); pushU16(0); pushU16(centrals.length); pushU16(centrals.length); pushU32(centralSize); pushU32(centralStart); pushU16(0);
  return new Blob(chunks as any, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};
const __excelSerial = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); const utc = Date.UTC(y, m - 1, d); return Math.round((utc - Date.UTC(1899, 11, 30)) / 86400000); };
const __inlineStr = (ref: string, val: string, style?: number) => `<c r="${ref}"${style != null ? ` s="${style}"` : ''} t="inlineStr"><is><t xml:space="preserve">${escXml(val)}</t></is></c>`;
const unduhTemplateXls = (mapTersimpan?: Record<string, string[]>) => {
  // Droplist Item selalu memuat daftar baku OPS_ITEMS_IMPORT per Kategori
  // (mis. Bahan Bakar & Gas -> Gas LPG) digabung data tersimpan, supaya
  // baris contoh D=Bahan Bakar & Gas, E=Operasional, F=Gas LPG selalu
  // persis ada di droplist dan tidak dianggap nilai tidak valid.
  const listEfektif = (kat: string): string[] => {
    const t = mapTersimpan?.[kat] || [];
    const gabung = [...(OPS_ITEMS_IMPORT[kat] || []), ...t];
    return [...new Set(gabung)];
  };
  const enc = new TextEncoder();
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`;
  const __definedNames = KATEGORI_TRANSAKSI_LIST.map((kat, i) => {
    const col = String.fromCharCode(74 + i);
    const last = 1 + listEfektif(kat).length + 1;
    return `<definedName name="${__itemRangeName(kat)}">Template!$${col}$2:$${col}$${last}</definedName>`;
  }).join('');
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Template" sheetId="1" r:id="rId1"/></sheets><definedNames>${__definedNames}</definedNames></workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/><numFmt numFmtId="165" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Template Import Operasional</dc:title></cp:coreProperties>`;
  const app = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>SPPG</Application></Properties>`;
  const headerCells = HEADER.map((h, i) => __inlineStr(`${String.fromCharCode(65 + i)}1`, h, 1)).join('');
  const __katLabelCells = KATEGORI_TRANSAKSI_LIST.map((kat, i) => __inlineStr(`${String.fromCharCode(74 + i)}1`, kat, 1)).join('');
  const __itemLists = KATEGORI_TRANSAKSI_LIST.map((kat) => [...listEfektif(kat), OPS_ITEM_LAINNYA]);
  const __maxItemRows = __itemLists.reduce((m, l) => Math.max(m, l.length), 0);
  const __lastLookupRow = 1 + __maxItemRows;
  const __lookupCellsForRow = (rowIdx: number) => __itemLists.map((list, i) => {
    const it = list[rowIdx];
    if (it == null) return '';
    const col = String.fromCharCode(74 + i);
    return __inlineStr(`${col}${rowIdx + 2}`, it);
  }).join('');
  const __lookupRow2Cells = __maxItemRows > 0 ? __lookupCellsForRow(0) : '';
  const __lookupExtraRowsXml = (() => {
    let xml = '';
    for (let r = 1; r < __maxItemRows; r++) {
      const cells = __lookupCellsForRow(r);
      if (cells) xml += `<row r="${r + 2}">${cells}</row>`;
    }
    return xml;
  })();
  const serial = __excelSerial('2026-12-01');
  const row2 = `<c r="A2" s="2"><v>${serial}</v></c>` + __inlineStr('B2', 'DOK-001') + __inlineStr('C2', 'Belanja gas elpiji') + __inlineStr('D2', 'Bahan Bakar & Gas') + __inlineStr('E2', 'Operasional') + __inlineStr('F2', 'Gas LPG') + `<c r="G2" s="3"><v>150000</v></c>` + `<c r="H2" s="3"><v>0</v></c>` + __inlineStr('I2', 'Untuk dapur (baris contoh, boleh dihapus)');
  const formulaKat = `"${KATEGORI_TRANSAKSI_LIST.join(',')}"`;
  const formulaSub = `"${SUBKATEGORI_LIST.join(',')}"`;
  const formulaItem = `INDIRECT("Item_"&SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(D2," ","_"),"&","Dan"),"/","_"),"-","_"))`;
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:P${__lastLookupRow}"/><sheetViews><sheetView workbookViewId="0"><selection activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="14" customWidth="1"/><col min="2" max="2" width="16" customWidth="1"/><col min="3" max="3" width="28" customWidth="1"/><col min="4" max="4" width="20" customWidth="1"/><col min="5" max="5" width="16" customWidth="1"/><col min="6" max="6" width="24" customWidth="1"/><col min="7" max="7" width="16" customWidth="1"/><col min="8" max="8" width="16" customWidth="1"/><col min="9" max="9" width="36" customWidth="1"/><col min="10" max="16" width="2" hidden="1" customWidth="1"/></cols><sheetData><row r="1">${headerCells}${__katLabelCells}</row><row r="2">${row2}${__lookupRow2Cells}</row>${__lookupExtraRowsXml}</sheetData><dataValidations count="3"><dataValidation type="list" allowBlank="1" showDropDown="false" showErrorMessage="1" errorTitle="Kategori Transaksi" error="Pilih Kategori Transaksi dari droplist." promptTitle="Kategori Transaksi" prompt="Pilih dari droplist." sqref="D2:D1000"><formula1>${escXml(formulaKat)}</formula1></dataValidation><dataValidation type="list" allowBlank="1" showDropDown="false" showErrorMessage="1" errorTitle="Subkategori" error="Pilih Subkategori dari droplist." promptTitle="Subkategori" prompt="Pilih dari droplist." sqref="E2:E1000"><formula1>${escXml(formulaSub)}</formula1></dataValidation><dataValidation type="list" allowBlank="1" showDropDown="false" showErrorMessage="1" errorTitle="Item" error="Pilih Item dari droplist sesuai Kategori Transaksi." promptTitle="Item" prompt="Pilih Item sesuai Kategori Transaksi." sqref="F2:F1000"><formula1>${escXml(formulaItem)}</formula1></dataValidation></dataValidations></worksheet>`;
  const blob = __zipStore([
    { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
    { name: '_rels/.rels', data: enc.encode(rels) },
    { name: 'xl/workbook.xml', data: enc.encode(workbook) },
    { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(workbookRels) },
    { name: 'xl/worksheets/sheet1.xml', data: enc.encode(sheet) },
    { name: 'xl/styles.xml', data: enc.encode(styles) },
    { name: 'docProps/core.xml', data: enc.encode(core) },
    { name: 'docProps/app.xml', data: enc.encode(app) },
  ]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'Template_Import_Operasional.xlsx';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
};

// ---------- Parser file XLS / XLSX ----------
const colIdx = (ref: string) => { const m = /^([A-Z]+)/i.exec(String(ref || '')); if (!m) return 0; let n = 0; for (const ch of m[1].toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };

async function unzipEntries(buf: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0; i--) { if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('File tidak dapat dibaca sebagai Excel.');
  const count = view.getUint16(eocd + 10, true);
  let off = view.getUint32(eocd + 16, true);
  const out = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i++) {
    if (view.getUint32(off, true) !== 0x02014b50) break;
    const method = view.getUint16(off + 10, true);
    const compSize = view.getUint32(off + 20, true);
    const nameLen = view.getUint16(off + 28, true);
    const extraLen = view.getUint16(off + 30, true);
    const commentLen = view.getUint16(off + 32, true);
    const localOff = view.getUint32(off + 42, true);
    const name = new TextDecoder().decode(bytes.slice(off + 46, off + 46 + nameLen));
    const lNameLen = view.getUint16(localOff + 26, true);
    const lExtraLen = view.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    const comp = bytes.slice(dataStart, dataStart + compSize);
    let data: Uint8Array = comp;
    if (method === 8) {
      try {
        const ds: any = new (window as any).DecompressionStream('deflate-raw');
        const decompressed = await new Response(new Blob([comp as any]).stream().pipeThrough(ds)).arrayBuffer();
        data = new Uint8Array(decompressed);
      } catch { throw new Error('File Excel tidak dapat dibaca. Simpan ulang sebagai .xlsx lalu coba lagi.'); }
    }
    out.set(name, data);
    off += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

function parseSheetXml(sheetText: string, shared: string[]): string[][] {
  const doc = new DOMParser().parseFromString(sheetText, 'application/xml');
  const rows: string[][] = [];
  const rowEls = doc.getElementsByTagName('row');
  for (let r = 0; r < rowEls.length; r++) {
    const cells: string[] = [];
    const cEls = rowEls[r].getElementsByTagName('c');
    for (let c = 0; c < cEls.length; c++) {
      const el: any = cEls[c];
      const idx = colIdx(el.getAttribute('r') || '');
      const t = el.getAttribute('t');
      let val = '';
      const vEl = el.getElementsByTagName('v')[0];
      const isEl = el.getElementsByTagName('is')[0];
      if (t === 's' && vEl) val = shared[Number(vEl.textContent) || 0] || '';
      else if (t === 'inlineStr' && isEl) val = isEl.textContent || '';
      else if (vEl) val = vEl.textContent || '';
      while (cells.length <= idx) cells.push('');
      cells[idx] = String(val);
    }
    rows.push(cells);
  }
  return rows;
}

async function bacaRowsDariFile(file: File): Promise<string[][]> {
  const name = String(file.name || '').toLowerCase();
  const isXlsx = name.endsWith('.xlsx');
  const isXls = name.endsWith('.xls');
  if (!isXlsx && !isXls) throw new Error('File harus .xls atau .xlsx. File lain tidak dapat diimport.');
  if (isXlsx) {
    const buf = await file.arrayBuffer();
    const entries = await unzipEntries(buf);
    let shared: string[] = [];
    const ss = entries.get('xl/sharedStrings.xml');
    if (ss) {
      const doc = new DOMParser().parseFromString(new TextDecoder().decode(ss), 'application/xml');
      shared = Array.from(doc.getElementsByTagName('si')).map((si: any) => si.textContent || '');
    }
    const sheetName = [...entries.keys()].find((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k)) || 'xl/worksheets/sheet1.xml';
    const sheet = entries.get(sheetName);
    if (!sheet) throw new Error('File Excel tidak memiliki sheet data.');
    return parseSheetXml(new TextDecoder().decode(sheet), shared);
  }
  // .xls : SpreadsheetML XML atau HTML table dari Excel
  const text = await file.text().catch(() => '');
  const trimmed = String(text || '').trim();
  if (!trimmed) throw new Error('File kosong.');
  if (trimmed.startsWith('\uFEFF')) return bacaRowsDariFileXlsText(trimmed.slice(1));
  return bacaRowsDariFileXlsText(trimmed);
}
function bacaRowsDariFileXlsText(text: string): string[][] {
  if (/D0CF11E0/.test(text.slice(0, 20))) throw new Error('File .xls biner lama tidak dapat dibaca. Simpan sebagai .xlsx lalu import lagi.');
  const isXml = /^<\?xml|^<Workbook/i.test(text.trim());
  const doc = new DOMParser().parseFromString(text, isXml ? 'application/xml' : 'text/html');
  const rowEls = doc.getElementsByTagName(isXml ? 'Row' : 'tr');
  const rows: string[][] = [];
  for (let r = 0; r < rowEls.length; r++) {
    const cellEls = rowEls[r].getElementsByTagName(isXml ? 'Cell' : 'td');
    const cells: string[] = [];
    // SpreadsheetML: ambil Data pertama tiap Cell
    if (isXml) {
      for (let c = 0; c < cellEls.length; c++) {
        const d = cellEls[c].getElementsByTagName('Data')[0];
        cells.push(d ? (d.textContent || '') : '');
      }
    } else {
      const thEls = rowEls[r].getElementsByTagName('th');
      const all = [...Array.from(cellEls), ...Array.from(thEls)];
      // urutkan sesuai urutan dokumen
      const ordered = Array.from(rowEls[r].querySelectorAll('td,th'));
      ordered.forEach((el: any) => cells.push(el.textContent || ''));
      void all;
    }
    if (cells.some((c) => String(c || '').trim() !== '')) rows.push(cells);
  }
  if (!rows.length) throw new Error('File tidak dapat dibaca sebagai Excel. Header tidak sesuai template.');
  return rows;
}

type PreviewRow = { tanggal: string; noDokumen: string; uraian: string; kategoriTransaksi: string; subkategori: string; item: string; nominal: number; nominalRaw: string; biayaAdmin: number; biayaAdminRaw: string; keterangan: string; sk: string; status: 'Valid' | 'Error' | 'Duplikat'; alasan: string };

export default function ImportMassalOps() {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [existingKeys, setExistingKeys] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [saving, setSaving] = useState(false);
  const [ringkasan, setRingkasan] = useState('');
  const [hasItemCol, setHasItemCol] = useState(false);
  const [opsItemMap, setOpsItemMap] = useState<Record<string, string[]>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let aktif = true;
    (async () => {
      try {
        const recs = await fetchAllLocal('sppg_ops').catch(() => [] as any[]);
        if (aktif) setOpsItemMap(opsItemsDariRecords(recs || []));
      } catch {}
    })();
    return () => { aktif = false; };
  }, []);
  const itemListForKat = (kat: string): string[] => {
    const t = opsItemMap[kat] || [];
    const gabung = [...(OPS_ITEMS_IMPORT[kat] || []), ...t];
    return [...new Set(gabung), OPS_ITEM_LAINNYA];
  };

  const hitungStatus = (rows: PreviewRow[], ada: Set<string>, hasItem: boolean): PreviewRow[] => {
    const diFile = new Set<string>();
    return rows.map((row) => {
      const alasan: string[] = [];
      if (!row.tanggal) alasan.push('Tanggal wajib diisi.');
      else if (!validDate(row.tanggal)) alasan.push('Tanggal tidak valid, pakai format YYYY-MM-DD.');
      if (!row.uraian) alasan.push('Uraian wajib diisi.');
      if (!row.kategoriTransaksi) alasan.push('Kategori Transaksi wajib diisi.');
      else if (!KATEGORI_TRANSAKSI_LIST.includes(row.kategoriTransaksi)) alasan.push('Kategori Transaksi tidak ada di daftar aplikasi, pilih dari droplist.');
      if (!row.subkategori) alasan.push('Subkategori wajib diisi.');
      else if (!SUBKATEGORI_LIST.includes(row.subkategori)) alasan.push('Subkategori tidak ada di daftar aplikasi, pilih dari droplist.');
      if (hasItem) {
        if (!row.item) alasan.push('Item wajib diisi.');
        else if (row.kategoriTransaksi && KATEGORI_TRANSAKSI_LIST.includes(row.kategoriTransaksi) && !itemListForKat(row.kategoriTransaksi).includes(row.item)) alasan.push('Item tidak ada di daftar aplikasi untuk Kategori Transaksi ini, pilih dari droplist.');
        else if (row.item === OPS_ITEM_LAINNYA && !row.uraian) alasan.push('Isi Uraian sebagai item manual.');
      } else if (row.item && row.kategoriTransaksi && KATEGORI_TRANSAKSI_LIST.includes(row.kategoriTransaksi) && !itemListForKat(row.kategoriTransaksi).includes(row.item)) {
        alasan.push('Item tidak ada di daftar aplikasi untuk Kategori Transaksi ini, pilih dari droplist.');
      }
      if (!String(row.nominalRaw || '').trim()) alasan.push('Nominal wajib diisi.');
      else if (!isFinite(row.nominal) || !(row.nominal > 0)) alasan.push('Nominal harus lebih dari 0.');
      if (String(row.biayaAdminRaw || '').trim() && (!isFinite(row.biayaAdmin) || row.biayaAdmin < 0)) alasan.push('Biaya Admin harus 0 atau lebih. Kosong dianggap 0.');
      const key = [row.tanggal, row.noDokumen.toLowerCase(), row.uraian.toLowerCase(), row.nominal].join('|');
      let status: PreviewRow['status'] = alasan.length ? 'Error' : 'Valid';
      let alasanTeks = alasan.join(' ');
      if (status === 'Valid') {
        if (ada.has(key)) { status = 'Duplikat'; alasanTeks = 'Sudah ada di data operasional yang tersimpan.'; }
        else if (diFile.has(key)) { status = 'Duplikat'; alasanTeks = 'Duplikat di dalam file yang sama.'; }
      }
      diFile.add(key);
      return { ...row, status, alasan: alasanTeks, sk: skOf(row.tanggal) };
    });
  };
  const refreshInfo = (rows: PreviewRow[]) => {
    const valid = rows.filter((r) => r.status === 'Valid').length;
    const dup = rows.filter((r) => r.status === 'Duplikat').length;
    const err = rows.filter((r) => r.status === 'Error').length;
    setInfo(`Total baris: ${rows.length} • Valid: ${valid} • Duplikat: ${dup} • Error: ${err}. Baris Error dan Duplikat tidak ikut tersimpan.`);
  };

  const prosesRows = async (rows: string[][]) => {
    setError(''); setInfo(''); setRingkasan('');
    if (!rows.length) { setError('Header tidak sesuai template. File tidak disimpan.'); setPreview([]); return; }
    const header = rows[0].map((h) => String(h || '').trim());
    const isHeaderBaru = header.length === HEADER.length && HEADER.every((h, i) => header[i] === h);
    const isHeaderTanpaBiayaAdmin = header.length === HEADER_TANPA_BIAYA_ADMIN.length && HEADER_TANPA_BIAYA_ADMIN.every((h, i) => header[i] === h);
    const isHeaderLama = header.length === HEADER_LAMA.length && HEADER_LAMA.every((h, i) => header[i] === h);
    if (!isHeaderBaru && !isHeaderTanpaBiayaAdmin && !isHeaderLama) { setError('Header tidak sesuai template. Header harus: ' + HEADER.join(' | ') + '. File tidak disimpan.'); setPreview([]); return; }
    const hasItem = isHeaderBaru || isHeaderTanpaBiayaAdmin;
    const hasBiayaAdmin = isHeaderBaru;
    setHasItemCol(hasItem);
    const data = rows.slice(1).filter((r) => r.some((c) => String(c || '').trim() !== ''));
    if (!data.length) { setError('Tidak ada baris data di file. File tidak disimpan.'); setPreview([]); return; }
    let existing: any[] = [];
    try { existing = await fetchAllLocal('sppg_ops').catch(() => []); } catch {}
    const ada = new Set((existing || []).map((r: any) => {
      const v = r.value || {};
      const t = String(v.tanggal || '').slice(0, 10);
      const no = String(v.noBukti || v.no || '').trim().toLowerCase();
      const ur = String(v.item || v.uraian || '').trim().toLowerCase();
      const nom = Number(v.nominal ?? v.total ?? v.jumlah ?? 0);
      return [t, no, ur, nom].join('|');
    }));
    setExistingKeys(ada);
    const out: PreviewRow[] = data.map((cells) => {
      const c = [...cells, '', '', '', '', '', '', '', ''];
      const tanggalRaw = c[0];
      const noDokumenRaw = c[1];
      const uraianRaw = c[2];
      const katRaw = c[3];
      const subRaw = c[4];
      const itemRaw = hasItem ? c[5] : '';
      const nominalRaw = hasItem ? c[6] : c[5];
      const biayaAdminRaw = hasBiayaAdmin ? c[7] : '';
      const keteranganRaw = hasBiayaAdmin ? c[8] : (hasItem ? c[7] : c[6]);
      const tanggal = normTanggal(String(tanggalRaw || ''));
      const nominal = Number(String(nominalRaw || '').trim().replace(/\s/g, '').replace(/,/g, ''));
      const biayaAdmin = String(biayaAdminRaw || '').trim() === '' ? 0 : Number(String(biayaAdminRaw || '').trim().replace(/\s/g, '').replace(/,/g, ''));
      return {
        tanggal, noDokumen: String(noDokumenRaw || '').trim(), uraian: String(uraianRaw || '').trim(),
        kategoriTransaksi: String(katRaw || '').trim(), subkategori: String(subRaw || '').trim(), item: String(itemRaw || '').trim(),
        nominal: isFinite(nominal) ? nominal : 0, nominalRaw: String(nominalRaw || '').trim(),
        biayaAdmin, biayaAdminRaw: String(biayaAdminRaw || '').trim(),
        keterangan: String(keteranganRaw || '').trim(), sk: skOf(tanggal), status: 'Valid' as const, alasan: '',
      };
    });
    const counted = hitungStatus(out, ada, hasItem);
    setPreview(counted); refreshInfo(counted);
  };

  const bacaFile = async (file: File) => {
    setError(''); setInfo('');
    try {
      const rows = await bacaRowsDariFile(file);
      await prosesRows(rows);
    } catch (e: any) { setError(e?.message || 'File tidak dapat dibaca.'); setPreview([]); }
  };

  const ubahDroplist = (idx: number, field: 'kategoriTransaksi' | 'subkategori' | 'item', value: string) => {
    setPreview((prev) => {
      const next = prev.map((r, i) => {
        if (i !== idx) return r;
        if (field === 'kategoriTransaksi') {
          const itemTetap = itemListForKat(value).includes(r.item) ? r.item : '';
          return { ...r, kategoriTransaksi: value, item: itemTetap };
        }
        return { ...r, [field]: value };
      });
      const counted = hitungStatus(next, existingKeys, hasItemCol);
      refreshInfo(counted);
      return counted;
    });
    setError('');
  };

  const simpan = async () => {
    if (saving) return;
    const valid = preview.filter((r) => r.status === 'Valid');
    if (!valid.length) { setError('Tidak ada baris Valid untuk disimpan.'); return; }
    setError(''); setSaving(true);
    let saved = 0; let errorMsg: string | null = null;
    try {
      for (const row of valid) {
        const value = {
          tanggal: row.tanggal, tanggalInput: todayISO, tanggalTransaksi: row.tanggal,
          no: row.noDokumen, noBukti: row.noDokumen,
          item: (row.item && row.item !== OPS_ITEM_LAINNYA) ? row.item : row.uraian, uraian: row.uraian, itemPilihan: row.item || '',
          kategoriTransaksi: row.kategoriTransaksi, subkategori: row.subkategori,
          kategori: row.kategoriTransaksi, kategoriHitung: 'Operasional', kategoriSAP: 'Operasional',
          nominal: row.nominal, total: row.nominal, jumlah: row.nominal, biayaAdmin: row.biayaAdmin,
          keterangan: row.keterangan, status: 'Belum Lunas', statusBayar: 'Belum Lunas',
          sk: row.sk, dasarHukum: row.sk, juknis: row.sk,
          sumber: 'Import Massal', sumber_import: 'Import Massal', tanggalImport: todayISO,
        };
        const keyBase = `${row.tanggal}-${row.noDokumen || 'tanpa-nomor'}-${row.uraian}-${row.nominal}`.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 80);
        await apiLocal('records.create', { collection: 'sppg_ops', value, idempotency_key: `ops-import-massal-${keyBase}-${Date.now()}` });
        saved += 1;
      }
    } catch (e: any) { errorMsg = e instanceof Error ? e.message : String(e); }
    const dup = preview.filter((r) => r.status === 'Duplikat').length;
    const errCount = preview.filter((r) => r.status === 'Error').length;
    setSaving(false);
    if (errorMsg) { setError(errorMsg); return; }
    const teksRingkasan = `${saved} baris tersimpan, ${dup} duplikat dilewati, ${errCount} error dilewati`;
    setRingkasan(teksRingkasan); setPreview([]); setOpen(false); setInfo('');
    setTimeout(() => { try { window.location.reload(); } catch {} }, 3500);
  };

  return <>
    <button type="button" className="btn btn-w" onClick={() => { setOpen(true); setError(''); setInfo(''); setRingkasan(''); }}>Import Massal</button>
    {ringkasan && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{ringkasan} — daftar operasional dimuat ulang…</p>}
    {open && <div className="card p-4 mt-4">
      <div className="flex flex-wrap justify-between gap-2 items-center"><h3 className="font-extrabold text-[14px]">Import Massal — Biaya Operasional</h3><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => { setOpen(false); setPreview([]); setError(''); setInfo(''); }}><X size={14} /> Batal</button></div>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">File Excel (.xls / .xlsx) dengan header: Tanggal | Nomor Dokumen | Uraian | Kategori Transaksi | Subkategori | Item | Nominal | Biaya Admin | Keterangan. Tanggal format YYYY-MM-DD. Nominal angka tanpa titik/koma ribuan, boleh desimal. Biaya Admin boleh kosong, dianggap 0. Nomor Dokumen boleh kosong. Kategori Transaksi, Subkategori, dan Item dipilih dari droplist — Item mengikuti Kategori Transaksi yang dipilih, sama persis dengan form Tambah Operasional di aplikasi. File lama tanpa kolom Biaya Admin tetap dapat diimport, Biaya Admin dianggap 0.</p>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">SK yang berlaku: sebelum 14 Okt 2026 — SK 401.1/2025; 14 Okt–1 Nov 2026 — SK 63539/2026; mulai 2 Nov 2026 — SK 63551/2026.</p>
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className="btn btn-w" onClick={async () => { try { const recs = await fetchAllLocal('sppg_ops').catch(() => [] as any[]); const map = opsItemsDariRecords(recs || []); setOpsItemMap(map); unduhTemplateXls(map); } catch { unduhTemplateXls(opsItemMap); } }}><Download size={16} /> Unduh Template XLSX</button>
        <button type="button" className="btn btn-w" onClick={() => fileRef.current?.click()}><Upload size={16} /> Pilih File XLS</button>
        <input ref={fileRef} type="file" accept=".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void bacaFile(f); e.target.value = ''; }} />
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      {info && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{info}</p>}
      {preview.length > 0 && <div className="mt-4"><div className="overflow-x-auto scroll-thin"><table className="w-full min-w-[1360px]"><thead><tr><th className="th">Tanggal</th><th className="th">Nomor Dokumen</th><th className="th">Uraian</th><th className="th">Kategori Transaksi</th><th className="th">Subkategori</th><th className="th">Item</th><th className="th">SK Berlaku</th><th className="th text-right">Nominal</th><th className="th text-right">Biaya Admin</th><th className="th">Keterangan</th><th className="th">Status</th><th className="th">Alasan</th></tr></thead><tbody>{preview.map((r, i) => <tr key={i}><td className="td whitespace-nowrap">{r.tanggal || '-'}</td><td className="td [overflow-wrap:anywhere]">{r.noDokumen || '-'}</td><td className="td [overflow-wrap:anywhere]">{r.uraian || '-'}</td><td className="td"><select className="input !w-auto min-w-[130px]" value={KATEGORI_TRANSAKSI_LIST.includes(r.kategoriTransaksi) ? r.kategoriTransaksi : ''} onChange={(e) => ubahDroplist(i, 'kategoriTransaksi', e.target.value)}><option value="">— Pilih —</option>{KATEGORI_TRANSAKSI_LIST.map((k) => <option key={k} value={k}>{k}</option>)}{r.kategoriTransaksi && !KATEGORI_TRANSAKSI_LIST.includes(r.kategoriTransaksi) ? <option value={r.kategoriTransaksi}>{r.kategoriTransaksi} (tidak ada di daftar)</option> : null}</select></td><td className="td"><select className="input !w-auto min-w-[130px]" value={SUBKATEGORI_LIST.includes(r.subkategori) ? r.subkategori : ''} onChange={(e) => ubahDroplist(i, 'subkategori', e.target.value)}><option value="">— Pilih —</option>{SUBKATEGORI_LIST.map((k) => <option key={k} value={k}>{k}</option>)}{r.subkategori && !SUBKATEGORI_LIST.includes(r.subkategori) ? <option value={r.subkategori}>{r.subkategori} (tidak ada di daftar)</option> : null}</select></td><td className="td"><select className="input !w-auto min-w-[160px]" disabled={!r.kategoriTransaksi} value={itemListForKat(r.kategoriTransaksi).includes(r.item) ? r.item : ''} onChange={(e) => ubahDroplist(i, 'item', e.target.value)}><option value="">{r.kategoriTransaksi ? '— Pilih Item —' : 'Pilih Kategori dulu'}</option>{itemListForKat(r.kategoriTransaksi).map((k) => <option key={k} value={k}>{k}</option>)}{r.item && !itemListForKat(r.kategoriTransaksi).includes(r.item) ? <option value={r.item}>{r.item} (tidak ada di daftar)</option> : null}</select></td><td className="td whitespace-nowrap">{r.sk}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.nominal)}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.biayaAdmin)}</td><td className="td [overflow-wrap:anywhere]">{r.keterangan || '-'}</td><td className="td"><span className="badge" style={{ background: r.status === 'Valid' ? '#e6f4ec' : r.status === 'Duplikat' ? '#fef3c7' : '#fdecec', color: r.status === 'Valid' ? '#0f6a4a' : r.status === 'Duplikat' ? '#b45309' : '#dc2626' }}>{r.status}</span></td><td className="td [overflow-wrap:anywhere]">{r.alasan || '-'}</td></tr>)}</tbody></table></div></div>}
      {preview.length > 0 && <div className="flex flex-wrap gap-2 mt-4"><button type="button" className="btn btn-p" disabled={saving || !preview.some((r) => r.status === 'Valid')} onClick={simpan}>{saving ? 'Menyimpan…' : 'Simpan yang Valid'}</button><button type="button" className="btn btn-w" onClick={() => { setOpen(false); setPreview([]); setError(''); setInfo(''); }}>Batal</button></div>}
    </div>}
  </>;
}
