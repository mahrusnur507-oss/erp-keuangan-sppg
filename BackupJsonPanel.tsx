import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { todayISO } from './format';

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
// Ringkasan ringan: hanya 1 halaman kecil per koleksi, tidak memuat semua record.
const fetchRingkasanLocal = async (collection: string, limit = 20) => {
  const d: any = await apiLocal('records.list', { collection, limit });
  return { records: (d?.records || []) as any[], next_cursor: d?.next_cursor as any };
};
// Jangan tampilkan pesan error mentah (mis. batas record) di halaman ini.
const pesanNetral = (e: any, fallback = 'Sebagian data masih dimuat. Coba lagi sebentar lagi.') => {
  const m = String(e?.message || e || '');
  if (/artifact record limit|record limit|limit reached/i.test(m)) return 'Sebagian data masih dimuat. Coba lagi sebentar lagi.';
  return m && m.length < 120 ? m : fallback;
};

const BACKUP_LOG_COLLECTION = 'sppg_backup_log';
// Semua koleksi yang dipakai aplikasi ini. Koleksi yang belum pernah
// dipakai mengembalikan daftar kosong dan tidak mengubah data apa pun.
// Hanya koleksi yang benar-benar ada datanya (18 koleksi).
// Koleksi kosong tidak lagi ikut dimuat saat backup / ringkasan.
const KOLEKSI_BACKUP = [
  'sppg_settings',
  'sppg_saldo_awal_bulan',
  'sppg_po',
  'sppg_log_import_po',
  'sppg_ops',
  'sppg_backup_log',
  'sppg_sptjm_aktivitas',
  'sppg_sptjm',
  'sppg_lampiran_xg_draf',
  'sppg_laporan_arsip',
  'sppg_pembayaran_insentif',
  'sppg_insentif_401',
  'sppg_insentif_63551',
  'sppg_insentif_kader',
  'sppg_ttd_pengesahan',
  'sppg_log_aktivitas',
  'sppg_riwayat_versi',
  'sppg_master_bahan',
  'sppg_daily',
];

const slugNama = (s: string) => String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'SPPG';
const fmtTanggalJam = (d: Date) => d.toLocaleString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const fmtJam = (d: Date) => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

// Pembangun file .xlsx minimal (ZIP stored, inline strings) — tanpa
// dependensi tambahan, agar 1 file Excel berisi semua koleksi.
const xmlEscape = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const colLetter = (n: number) => { let s = ''; let x = n; while (x > 0) { const m = (x - 1) % 26; s = String.fromCharCode(65 + m) + s; x = Math.floor((x - 1) / 26); } return s; };
const CRC_TABLE: number[] = (() => { const t: number[] = []; for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) { c = c & 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); } t.push(c >>> 0); } return t; })();
const crc32 = (data: Uint8Array) => { let c = 0xFFFFFFFF; for (let i = 0; i < data.length; i++) { c = CRC_TABLE[(c ^ data[i]) & 0xFF] ^ (c >>> 8); } return (c ^ 0xFFFFFFFF) >>> 0; };
const buildZip = (files: { name: string; data: Uint8Array }[]) => {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  let centralSize = 0;
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)) & 0xFFFF;
  const dosDate = ((((now.getFullYear() - 1980) & 0x7F) << 9) | (((now.getMonth() + 1) & 0xF) << 5) | (now.getDate() & 0x1F)) & 0xFFFF;
  files.forEach((f) => {
    const nameBytes = enc.encode(f.name);
    const crc = crc32(f.data);
    const local = new Uint8Array(30);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034B50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true);
    lv.setUint16(10, dosTime, true); lv.setUint16(12, dosDate, true); lv.setUint32(14, crc, true);
    lv.setUint32(18, f.data.length, true); lv.setUint32(22, f.data.length, true);
    lv.setUint16(26, nameBytes.length, true); lv.setUint16(28, 0, true);
    parts.push(local, nameBytes, f.data);
    const cen = new Uint8Array(46);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014B50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true); cv.setUint32(16, crc, true);
    cv.setUint32(20, f.data.length, true); cv.setUint32(24, f.data.length, true);
    cv.setUint16(28, nameBytes.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true);
    central.push(cen, nameBytes);
    centralSize += 46 + nameBytes.length;
    offset += 30 + nameBytes.length + f.data.length;
  });
  const cdOffset = offset;
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054B50, true); ev.setUint16(4, 0, true); ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true); ev.setUint32(16, cdOffset, true); ev.setUint16(20, 0, true);
  const all = [...parts, ...central, eocd];
  const total = all.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  all.forEach((b) => { out.set(b, pos); pos += b.length; });
  return out;
};
const flattenRecord = (rec: any) => {
  const out: Record<string, any> = { id: rec?.id ?? '', created_at: rec?.created_at ?? '', updated_at: rec?.updated_at ?? '' };
  const walk = (obj: any, prefix: string) => {
    Object.entries(obj || {}).forEach(([k, v]: [string, any]) => {
      let key = prefix ? `${prefix}.${k}` : k;
      if (key === 'id' || key === 'created_at' || key === 'updated_at') key = `value_${key}`;
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) walk(v, key);
      else if (Array.isArray(v)) out[key] = JSON.stringify(v);
      else out[key] = v;
    });
  };
  walk(rec?.value || {}, '');
  return out;
};
const buildXlsx = (tabel: Record<string, any[]>) => {
  const enc = new TextEncoder();
  const sheetNames: string[] = [];
  const used = new Set<string>();
  const sheetXmls: string[] = [];
  Object.keys(tabel).forEach((coll) => {
    let nama = String(coll || '').replace(/[\[\]:*?\/\\]/g, '-').trim() || 'Sheet';
    if (nama.length > 31) nama = nama.slice(0, 31);
    let unik = nama; let n = 2;
    while (used.has(unik.toLowerCase())) { const suffix = `_${n}`; const dasar = nama.slice(0, 31 - suffix.length); unik = `${dasar}${suffix}`; n += 1; }
    used.add(unik.toLowerCase());
    sheetNames.push(unik);
    const recs = tabel[coll] || [];
    const flat = recs.map((r: any) => flattenRecord(r));
    const cols: string[] = ['id', 'created_at', 'updated_at'];
    flat.forEach((f: any) => { Object.keys(f).forEach((k) => { if (!cols.includes(k)) cols.push(k); }); });
    let rowsXml = '';
    const tulisBaris = (nilai: any[], nomor: number) => {
      let sel = '';
      nilai.forEach((v: any, idx: number) => {
        const ref = `${colLetter(idx + 1)}${nomor}`;
        if (typeof v === 'number' && isFinite(v)) sel += `<c r="${ref}"><v>${v}</v></c>`;
        else sel += `<c r="${ref}" t="inlineStr"><is><t>${xmlEscape(v === null || v === undefined ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(v))}</t></is></c>`;
      });
      rowsXml += `<row r="${nomor}">${sel}</row>`;
    };
    tulisBaris(cols, 1);
    flat.forEach((f: any, i: number) => { tulisBaris(cols.map((c) => (c in f ? f[c] : '')), i + 2); });
    sheetXmls.push(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml}</sheetData></worksheet>`);
  });
  const overrides = sheetNames.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('');
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${overrides}</Types>`;
  const sheetsXml = sheetNames.map((nama, i) => `<sheet name="${xmlEscape(nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('');
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheetsXml}</sheets></workbook>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const wbRelsInner = sheetNames.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheetNames.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRelsInner}</Relationships>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts><font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font></fonts><fills><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders><border/></borders><cellStyleXfs><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const files: { name: string; data: Uint8Array }[] = [
    { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
    { name: '_rels/.rels', data: enc.encode(rels) },
    { name: 'xl/workbook.xml', data: enc.encode(workbook) },
    { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(wbRels) },
    { name: 'xl/styles.xml', data: enc.encode(styles) },
  ];
  sheetXmls.forEach((xml, i) => { files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc.encode(xml) }); });
  return buildZip(files);
};

export default function BackupJsonPanel() {
  const [terakhir, setTerakhir] = useState('');
  const [backingUp, setBackingUp] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [ringkasan, setRingkasan] = useState<Record<string, number | null>>({});
  const [ringkasanProses, setRingkasanProses] = useState(0);
  const [ringkasanSelesai, setRingkasanSelesai] = useState(false);
  const [backupProses, setBackupProses] = useState('');
  const [koleksiPilihan, setKoleksiPilihan] = useState(KOLEKSI_BACKUP[0]);
  const [ringkasanMemuat, setRingkasanMemuat] = useState(false);
  const batalRef = useRef(false);
  const batalkanBackup = () => { batalRef.current = true; };
  // Restore JSON — hanya tambahan di panel ini, tombol Backup di atas tidak diubah.
  const SPPG_ID_APP = 'SPPG-SUKODONO-KEBONAGUNG-1';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [restoreFileName, setRestoreFileName] = useState('');
  const [restoreData, setRestoreData] = useState<any | null>(null);
  const [restoreError, setRestoreError] = useState('');
  const [restoreMsg, setRestoreMsg] = useState('');
  const [restoreConfirm, setRestoreConfirm] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState('');
  const [restoreResult, setRestoreResult] = useState<any | null>(null);
  const [parsingFile, setParsingFile] = useState(false);
  const [pilihInfo, setPilihInfo] = useState('');

  const stringifyStabil = (v: any): string => {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return `[${v.map((x: any) => stringifyStabil(x)).join(',')}]`;
    return `{${Object.keys(v).sort().map((k: string) => `${JSON.stringify(k)}:${stringifyStabil(v[k])}`).join(',')}}`;
  };
  const restoreSppgIdFile = restoreData ? String(restoreData.sppgId || restoreData.sppg_id || restoreData.idSppg || restoreData.id_sppg || restoreData.kodeSppg || '').trim() : '';
  const restoreSppgCocok = !!restoreData && restoreSppgIdFile.toUpperCase() === SPPG_ID_APP;
  const restoreTabel: Record<string, any[]> = restoreData && (restoreData.tabel || restoreData.tables || restoreData.data || restoreData.collections) && typeof (restoreData.tabel || restoreData.tables || restoreData.data || restoreData.collections) === 'object' && !Array.isArray(restoreData.tabel || restoreData.tables || restoreData.data || restoreData.collections) ? (restoreData.tabel || restoreData.tables || restoreData.data || restoreData.collections) : {};
  const restoreJumlahFile = Object.keys(restoreTabel).reduce((a: number, c: string) => a + (Array.isArray(restoreTabel[c]) ? restoreTabel[c].length : 0), 0);
  const restoreTanggalJam = restoreData ? String(restoreData.tanggalDanJamBackup || restoreData.tanggalJamBackup || restoreData.tanggalJam || [restoreData.tanggalBackup, restoreData.jamBackup].filter(Boolean).join(' ').trim() || restoreData.tanggal || '-') : '';

  const batalRestore = () => {
    setPilihInfo('');
    setRestoreData(null); setRestoreFileName(''); setRestoreConfirm(false);
    setRestoreError(''); setRestoreMsg(''); setRestoreResult(null); setRestoreProgress('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const pilihFileRestore = async (file: File | null) => {
    if (!file) return;
    batalRestore();
    setParsingFile(true); setRestoreFileName(file.name);
    try {
      const teks = await file.text();
      let parsed: any;
      try { parsed = JSON.parse(teks); } catch { throw new Error('File bukan JSON yang valid. Pilih 1 file JSON hasil Backup JSON.'); }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Format file tidak dikenali. Pilih 1 file JSON hasil Backup JSON.');
      const tabel = parsed.tabel || parsed.tables || parsed.data || parsed.collections;
      if (!tabel || typeof tabel !== 'object' || Array.isArray(tabel)) throw new Error('File ini tidak berisi daftar tabel / koleksi. Pilih file JSON hasil Backup JSON.');
      const sppgIdFile = String(parsed.sppgId || parsed.sppg_id || parsed.idSppg || parsed.id_sppg || parsed.kodeSppg || '').trim();
      if (!sppgIdFile) throw new Error('Restore ditolak: sppg_id tidak ditemukan di file. File ini bukan hasil Backup JSON yang valid.');
      if (sppgIdFile.toUpperCase() !== SPPG_ID_APP) {
        setRestoreData(parsed);
        setRestoreError(`Restore ditolak: sppg_id di file (${sppgIdFile}) tidak sama dengan sppg_id aplikasi ini (${SPPG_ID_APP}). Tidak ada data yang dipulihkan dan tidak ada data yang ditimpa.`);
        return;
      }
      setRestoreData(parsed);
      setRestoreError('');
      setRestoreMsg('');
    } catch (e: any) {
      setRestoreData(null);
      setRestoreError(e?.message || 'Gagal membaca file restore.');
    } finally { setParsingFile(false); }
  };

  const jalankanRestore = async () => {
    if (restoring || backingUp) return;
    if (!restoreData) { setRestoreError('Pilih dulu 1 file JSON hasil Backup JSON.'); return; }
    if (!restoreSppgCocok) { setRestoreError(`Restore ditolak: sppg_id di file (${restoreSppgIdFile || '-'}) tidak sama dengan sppg_id aplikasi ini (${SPPG_ID_APP}). Tidak ada data yang dipulihkan.`); return; }
    if (!restoreConfirm) { setRestoreError('Centang dulu persetujuan restore sebelum restore dijalankan.'); return; }
    setRestoreError(''); setRestoreMsg(''); setRestoreResult(null);
    setRestoring(true); setRestoreProgress('Memeriksa data yang sudah ada…');
    let saved = 0; let skipped = 0; let error: string | null = null;
    const perTabel: { koleksi: string; masuk: number; sudahAda: number; gagal: number }[] = [];
    try {
      // Bangun daftar baris yang benar-benar perlu dibuat, setelah
      // membuang duplikat: id sudah ada ATAU isi persis sama dengan yang tersimpan.
      // Data lama tidak pernah dihapus / ditimpa oleh restore ini.
      const rows: { koleksi: string; value: any; key: string }[] = [];
      const perTabelAwal: Record<string, { masuk: number; sudahAda: number; gagal: number }> = {};
      for (const coll of KOLEKSI_BACKUP) {
        if (coll === BACKUP_LOG_COLLECTION) continue; // Log backup tidak dipulihkan.
        const daftar = Array.isArray(restoreTabel[coll]) ? restoreTabel[coll] : [];
        if (!daftar.length) continue;
        perTabelAwal[coll] = { masuk: 0, sudahAda: 0, gagal: 0 };
        let existing: any[] = [];
        try { existing = await fetchAllLocal(coll).catch(() => [] as any[]); } catch { existing = []; }
        const idAda = new Set((existing || []).map((r: any) => String(r?.id || '')));
        const isiAda = new Set((existing || []).map((r: any) => stringifyStabil(r?.value ?? null)));
        const idDiFile = new Set<string>();
        daftar.forEach((rec: any, idx: number) => {
          const value = rec && typeof rec === 'object' && 'value' in rec ? rec.value : rec;
          if (!value || typeof value !== 'object' || Array.isArray(value)) { perTabelAwal[coll].gagal += 1; return; }
          const idAsli = String(rec?.id || '').trim();
          if (idAsli && (idAda.has(idAsli) || idDiFile.has(idAsli))) { perTabelAwal[coll].sudahAda += 1; return; }
          if (isiAda.has(stringifyStabil(value))) { perTabelAwal[coll].sudahAda += 1; return; }
          if (idAsli) idDiFile.add(idAsli);
          rows.push({ koleksi: coll, value, key: `restore-json-${SPPG_ID_APP}-${coll}-${idAsli || `baris-${idx}`}-${restoreFileName}` });
        });
      }
      const createRow = async (row: { koleksi: string; value: any; key: string }) => {
        await apiLocal('records.create', { collection: row.koleksi, value: row.value, idempotency_key: row.key });
      };
      // Pola operasi multi-record: satu baris gagal menghentikan seluruh loop,
      // data yang sudah tersimpan dipertahankan, lalu muat ulang.
      for (const row of rows) {
        setRestoreProgress(`Memulihkan ${saved + 1} dari ${rows.length} record baru…`);
        try {
          await createRow(row);
          saved += 1;
          perTabelAwal[row.koleksi].masuk += 1;
        } catch (e: any) {
          const pesan = e?.message || String(e);
          if (pesan.includes('idempotency key reused')) {
            // Baris ini sudah tersimpan dari percobaan restore yang sama — anggap sudah ada.
            perTabelAwal[row.koleksi].sudahAda += 1; continue;
          }
          error = pesan;
          perTabelAwal[row.koleksi].gagal += 1;
          break;
        }
      }
      Object.keys(perTabelAwal).forEach((coll: string) => {
        const r = perTabelAwal[coll];
        perTabel.push({ koleksi: coll, masuk: r.masuk, sudahAda: r.sudahAda, gagal: r.gagal });
        skipped += r.sudahAda;
      });
      let reloadError: string | null = null;
      try { await fetchAllLocal(BACKUP_LOG_COLLECTION).catch(() => [] as any[]); } catch (e: any) { reloadError = e?.message || String(e); }
      const hasil = { saved, skipped, remaining: rows.length - saved, error, reloadError, perTabel: perTabel.filter((r: any) => r.masuk > 0 || r.sudahAda > 0 || r.gagal > 0) };
      setRestoreResult(hasil);
      if (error) setRestoreError(`Restore berhenti karena: ${error}. ${saved} record berhasil masuk dan tetap tersimpan. ${hasil.remaining} record belum dicoba.`);
      else if (reloadError) setRestoreError(`Restore selesai, tetapi muat ulang gagal: ${reloadError}.`);
      else setRestoreMsg(`Restore berhasil. ${saved} record masuk${skipped ? `, ${skipped} record sudah ada sehingga tidak diduplikasi` : ''}. Data lama tidak dihapus dan tidak ditimpa.`);
    } catch (e: any) {
      const pesan = pesanNetral(e, 'Gagal menjalankan restore. Sebagian data masih dimuat.');
      setRestoreError(pesan);
      setRestoreResult({ saved, skipped, remaining: 0, error: pesan, reloadError: null, perTabel });
    } finally { setRestoreProgress(''); setRestoring(false); }
  };

  const unduhJson = (namaFile: string, isi: string) => {
    const blob = new Blob([isi], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = namaFile;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
  };
  const jeda = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  // Muat 1 koleksi per halaman (limit 100, pakai cursor). Kalau 1 halaman
  // gagal, coba lagi 1x; kalau tetap gagal, halaman itu dilewati dan
  // data yang berhasil tetap dipakai.
  const muatSatuKoleksi = async (coll: string, onHalaman?: (n: number) => void) => {
    const out: any[] = []; let cur: any = undefined; let halaman = 0;
    const halamanDilewati: number[] = [];
    do {
      halaman += 1;
      if (onHalaman) onHalaman(halaman);
      let data: any = null; let gagal = false;
      for (let percobaan = 0; percobaan < 2; percobaan += 1) {
        if (batalRef.current) break;
        try { data = await apiLocal('records.list', { collection: coll, limit: 100, cursor: cur }); break; }
        catch { if (percobaan === 1) gagal = true; }
      }
      if (batalRef.current) break;
      if (gagal || !data) { halamanDilewati.push(halaman); break; }
      out.push(...(data?.records || []));
      cur = data?.next_cursor;
    } while (cur);
    return { records: out, halamanDilewati };
  };
  // Ringkasan HANYA dimuat kalau user klik "Lihat Ringkasan".
  // Saat halaman dibuka, tidak ada auto-load ringkasan.
  const muatRingkasan = async () => {
    if (ringkasanMemuat) return;
    setRingkasanMemuat(true); setRingkasanSelesai(false); setRingkasan({}); setRingkasanProses(0);
    setError(''); setMsg('');
    try {
      const d = await fetchRingkasanLocal(BACKUP_LOG_COLLECTION, 20).catch(() => ({ records: [] as any[] }));
      const sorted = [...(d.records || [])].sort((a: any, b: any) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
      const v = sorted[0]?.value || {};
      const teks = String(v.tanggalDanJamBackup || v.tanggalJamBackup || v.tanggalJam || '');
      if (teks) setTerakhir(teks);
      const hasil: Record<string, number | null> = {};
      for (let i = 0; i < KOLEKSI_BACKUP.length; i++) {
        const coll = KOLEKSI_BACKUP[i];
        setRingkasanProses(i + 1);
        try {
          const dd = await fetchRingkasanLocal(coll, 20);
          hasil[coll] = dd.next_cursor ? 20 : (dd.records || []).length;
        } catch { hasil[coll] = null; }
        setRingkasan({ ...hasil });
      }
      setRingkasanSelesai(true);
    } catch (e: any) {
      setError(pesanNetral(e, 'Gagal memuat ringkasan. Sebagian data masih dimuat.'));
    } finally {
      setRingkasanMemuat(false);
    }
  };
  useEffect(() => {
    let aktif = true;
    (async () => {
      try {
        const d = await fetchRingkasanLocal(BACKUP_LOG_COLLECTION, 20).catch(() => ({ records: [] as any[] }));
        if (!aktif) return;
        const sorted = [...(d.records || [])].sort((a: any, b: any) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
        const v = sorted[0]?.value || {};
        const teks = String(v.tanggalDanJamBackup || v.tanggalJamBackup || v.tanggalJam || '');
        if (teks) setTerakhir(teks);
      } catch {}
    })();
    return () => { aktif = false; };
  }, []);

  const backupPerKoleksi = async () => {
    if (backingUp) return;
    batalRef.current = false;
    setError(''); setMsg(''); setBackingUp(true);
    try {
      const now = new Date();
      const tanggal = todayISO;
      const tanggalDanJam = fmtTanggalJam(now);
      const jam = fmtJam(now);
      const st = await fetchAllLocal('sppg_settings').catch(() => [] as any[]);
      const s = st.length ? (st[0].value || {}) : {};
      const namaSppg = String(s.sppg || s.namaSppg || s.nama || 'SPPG SUKODONO KEBONAGUNG 1').trim() || 'SPPG SUKODONO KEBONAGUNG 1';
      const sppgId = String(s.idSppg || s.id_sppg || s.kodeSppg || s.sppgId || s.id || 'SPPG-SUKODONO-KEBONAGUNG-1').trim() || 'SPPG-SUKODONO-KEBONAGUNG-1';
      const coll = koleksiPilihan;
      const { records, halamanDilewati } = await muatSatuKoleksi(coll, (n) => setBackupProses(`Memuat ${coll}... halaman ${n}`));
      if (batalRef.current) { setMsg('Backup dibatalkan, file yang sudah terunduh tetap aman'); return; }
      const payload = { namaSppg, sppgId, tanggalBackup: tanggal, jamBackup: jam, tanggalDanJamBackup: tanggalDanJam, jumlahKoleksi: 1, jumlahRecord: records.length, tabel: { [coll]: records } };
      const isi = JSON.stringify(payload, null, 2);
      if (!isi || isi.length < 10) throw new Error('Backup gagal dibuat: isi file kosong.');
      const namaFile = `backup-${coll}-${tanggal}.json`;
      // Download dulu, baru simpan log di background — log gagal tidak boleh blokir download.
      unduhJson(namaFile, isi);
      setBackupProses('');
      const infoDilewati = halamanDilewati.length ? ` Halaman ${halamanDilewati.join(', ')} dilewati.` : '';
      apiLocal('records.create', {
        collection: BACKUP_LOG_COLLECTION,
        value: { tanggal, jam, tanggalDanJamBackup: tanggalDanJam, tanggalJamBackup: tanggalDanJam, namaSppg, sppgId, namaFile, jumlahKoleksi: 1, jumlahRecord: records.length, jenis: 'Backup Per Koleksi' },
        idempotency_key: `backup-koleksi-${coll}-${tanggal}-${String(now.getTime())}`,
      }).then(() => { setTerakhir(tanggalDanJam); setMsg(`Backup ${coll} berhasil diunduh.${infoDilewati}`); }).catch(() => { setMsg(`Backup berhasil diunduh, log tidak tersimpan.${infoDilewati}`); });
    } catch (e: any) {
      if (!batalRef.current) setError(pesanNetral(e, 'Gagal membuat Backup Koleksi. Sebagian data masih dimuat.'));
    } finally {
      setBackupProses('');
      setBackingUp(false);
    }
  };

  const backupCepat = async () => {
    if (backingUp) return;
    batalRef.current = false;
    setError(''); setMsg(''); setBackingUp(true);
    let selesai = 0; let total = 0;
    const dilewatiSemua: string[] = [];
    try {
      const now = new Date();
      const tanggal = todayISO;
      const tanggalDanJam = fmtTanggalJam(now);
      const jam = fmtJam(now);
      const st = await fetchAllLocal('sppg_settings').catch(() => [] as any[]);
      const s = st.length ? (st[0].value || {}) : {};
      const namaSppg = String(s.sppg || s.namaSppg || s.nama || 'SPPG SUKODONO KEBONAGUNG 1').trim() || 'SPPG SUKODONO KEBONAGUNG 1';
      const sppgId = String(s.idSppg || s.id_sppg || s.kodeSppg || s.sppgId || s.id || 'SPPG-SUKODONO-KEBONAGUNG-1').trim() || 'SPPG-SUKODONO-KEBONAGUNG-1';
      for (let i = 0; i < KOLEKSI_BACKUP.length; i++) {
        if (batalRef.current) break;
        const coll = KOLEKSI_BACKUP[i];
        const { records, halamanDilewati } = await muatSatuKoleksi(coll, (n) => setBackupProses(`Memuat ${coll}... halaman ${n}`));
        if (batalRef.current) break;
        const payload = { namaSppg, sppgId, tanggalBackup: tanggal, jamBackup: jam, tanggalDanJamBackup: tanggalDanJam, jumlahKoleksi: 1, jumlahRecord: records.length, tabel: { [coll]: records } };
        unduhJson(`backup-${coll}-${tanggal}.json`, JSON.stringify(payload, null, 2));
        selesai += 1; total += records.length;
        if (halamanDilewati.length) dilewatiSemua.push(`${coll} halaman ${halamanDilewati.join(', ')}`);
        setBackupProses(`${selesai} dari ${KOLEKSI_BACKUP.length} koleksi — ${coll} selesai`);
        if (i < KOLEKSI_BACKUP.length - 1) await jeda(300);
        if (batalRef.current) break;
      }
      if (batalRef.current) { setMsg('Backup dibatalkan, file yang sudah terunduh tetap aman'); return; }
      const infoDilewati = dilewatiSemua.length ? ` Halaman ${dilewatiSemua.join('; ')} dilewati.` : '';
      apiLocal('records.create', {
        collection: BACKUP_LOG_COLLECTION,
        value: { tanggal, jam, tanggalDanJamBackup: tanggalDanJam, tanggalJamBackup: tanggalDanJam, namaSppg, sppgId, namaFile: `backup-cepat-${tanggal}`, jumlahKoleksi: KOLEKSI_BACKUP.length, jumlahRecord: total, jenis: 'Backup Cepat (JSON)' },
        idempotency_key: `backup-cepat-${tanggal}-${String(now.getTime())}`,
      }).then(() => { setTerakhir(tanggalDanJam); setMsg(`Backup Cepat berhasil diunduh: ${selesai} dari ${KOLEKSI_BACKUP.length} koleksi.${infoDilewati}`); }).catch(() => { setMsg(`Backup berhasil diunduh, log tidak tersimpan.${infoDilewati}`); });
    } catch (e: any) {
      if (!batalRef.current) setError(pesanNetral(e, 'Gagal membuat Backup Cepat. Sebagian data masih dimuat.'));
    } finally {
      setBackupProses('');
      setBackingUp(false);
    }
  };

  const backupJson = async () => {
    if (backingUp) return;
    batalRef.current = false;
    setError(''); setMsg(''); setBackingUp(true);
    try {
      const now = new Date();
      const tanggal = todayISO;
      const tanggalDanJam = fmtTanggalJam(now);
      const jam = fmtJam(now);
      const st = await fetchAllLocal('sppg_settings').catch(() => [] as any[]);
      const s = st.length ? (st[0].value || {}) : {};
      const namaSppg = String(s.sppg || s.namaSppg || s.nama || 'SPPG SUKODONO KEBONAGUNG 1').trim() || 'SPPG SUKODONO KEBONAGUNG 1';
      const sppgId = String(s.idSppg || s.id_sppg || s.kodeSppg || s.sppgId || s.id || 'SPPG-SUKODONO-KEBONAGUNG-1').trim() || 'SPPG-SUKODONO-KEBONAGUNG-1';
      const tabel: Record<string, any[]> = {};
      let jumlahRecord = 0;
      for (const coll of KOLEKSI_BACKUP) {
        if (batalRef.current) break;
        setBackupProses(`Memuat ${coll}…`);
        try { const recs = await fetchAllLocal(coll); tabel[coll] = [...(recs || [])]; jumlahRecord += (recs || []).length; }
        catch { tabel[coll] = []; }
      }
      if (batalRef.current) { setMsg('Backup dibatalkan, file yang sudah terunduh tetap aman'); return; }
      setBackupProses('');
      const payload = {
        namaSppg,
        sppgId,
        tanggalBackup: tanggal,
        jamBackup: jam,
        tanggalDanJamBackup: tanggalDanJam,
        jumlahKoleksi: KOLEKSI_BACKUP.length,
        jumlahRecord,
        tabel,
      };
      const isi = JSON.stringify(payload, null, 2);
      if (!isi || isi.length < 10) throw new Error('Backup gagal dibuat: isi file kosong.');
      const namaFile = `backup-${slugNama(namaSppg)}-${tanggal}.json`;
      // Download DULU, baru simpan log di background — log gagal tidak boleh blokir download.
      unduhJson(namaFile, isi);
      apiLocal('records.create', {
        collection: BACKUP_LOG_COLLECTION,
        value: { tanggal, jam, tanggalDanJamBackup: tanggalDanJam, tanggalJamBackup: tanggalDanJam, namaSppg, sppgId, namaFile, jumlahKoleksi: KOLEKSI_BACKUP.length, jumlahRecord, jenis: 'Backup JSON' },
        idempotency_key: `backup-json-${tanggal}-${String(now.getTime())}`,
      }).then(() => { setTerakhir(tanggalDanJam); setMsg('Backup JSON berhasil diunduh.'); }).catch(() => { setMsg('Backup berhasil diunduh, log tidak tersimpan'); });
    } catch (e: any) {
      if (!batalRef.current) setError(pesanNetral(e, 'Gagal membuat Backup JSON. Sebagian data masih dimuat.'));
    } finally {
      setBackupProses('');
      setBackingUp(false);
    }
  };

  const backupExcel = async () => {
    if (backingUp) return;
    batalRef.current = false;
    setError(''); setMsg(''); setBackingUp(true);
    try {
      const now = new Date();
      const tanggal = todayISO;
      const tanggalDanJam = fmtTanggalJam(now);
      const jam = fmtJam(now);
      const st = await fetchAllLocal('sppg_settings').catch(() => [] as any[]);
      const s = st.length ? (st[0].value || {}) : {};
      const namaSppg = String(s.sppg || s.namaSppg || s.nama || 'SPPG SUKODONO KEBONAGUNG 1').trim() || 'SPPG SUKODONO KEBONAGUNG 1';
      const sppgId = String(s.idSppg || s.id_sppg || s.kodeSppg || s.sppgId || s.id || 'SPPG-SUKODONO-KEBONAGUNG-1').trim() || 'SPPG-SUKODONO-KEBONAGUNG-1';
      const tabel: Record<string, any[]> = {};
      let jumlahRecord = 0;
      for (const coll of KOLEKSI_BACKUP) {
        if (batalRef.current) break;
        setBackupProses(`Memuat ${coll}…`);
        try { const recs = await fetchAllLocal(coll); tabel[coll] = [...(recs || [])]; jumlahRecord += (recs || []).length; }
        catch { tabel[coll] = []; }
      }
      if (batalRef.current) { setMsg('Backup dibatalkan, file yang sudah terunduh tetap aman'); return; }
      setBackupProses('');
      const xlsxBytes = buildXlsx(tabel);
      if (!xlsxBytes || xlsxBytes.length < 10) throw new Error('Backup gagal dibuat: isi file kosong.');
      const namaFile = `backup-${slugNama(namaSppg)}-${tanggal}.xlsx`;
      // Download DULU, baru simpan log di background — log gagal tidak boleh blokir download.
      const blob = new Blob([xlsxBytes as unknown as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = namaFile;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
      apiLocal('records.create', {
        collection: BACKUP_LOG_COLLECTION,
        value: { tanggal, jam, tanggalDanJamBackup: tanggalDanJam, tanggalJamBackup: tanggalDanJam, namaSppg, sppgId, namaFile, jumlahKoleksi: KOLEKSI_BACKUP.length, jumlahRecord, jenis: 'Backup Excel' },
        idempotency_key: `backup-excel-${tanggal}-${String(now.getTime())}`,
      }).then(() => { setTerakhir(tanggalDanJam); setMsg('Backup Excel berhasil diunduh.'); }).catch(() => { setMsg('Backup berhasil diunduh, log tidak tersimpan'); });
    } catch (e: any) {
      if (!batalRef.current) setError(pesanNetral(e, 'Gagal membuat Backup Excel. Sebagian data masih dimuat.'));
    } finally {
      setBackupProses('');
      setBackingUp(false);
    }
  };

  return (
    <div>
      <p className="text-[13px] [overflow-wrap:anywhere]">Backup terakhir: {terakhir || '-'}</p>
      <div className="mt-2 flex flex-wrap gap-2 items-end">
        <div><label className="label" htmlFor="backup-pilih-koleksi">Pilih Koleksi</label><select id="backup-pilih-koleksi" className="input" value={koleksiPilihan} disabled={backingUp} onChange={(e) => setKoleksiPilihan(e.target.value)}>{KOLEKSI_BACKUP.map((c: string) => <option key={c} value={c}>{c}</option>)}</select></div>
        <button type="button" className="btn btn-p" disabled={backingUp} onClick={backupPerKoleksi}><Download size={16} /> {backingUp ? 'Membuat Backup…' : 'Backup Koleksi Ini (JSON)'}</button>
        <button type="button" className="btn btn-p" disabled={backingUp} onClick={backupCepat}><Download size={16} /> {backingUp ? 'Membuat Backup…' : 'Backup Cepat (JSON)'}</button>
        <button type="button" className="btn btn-p" disabled={backingUp} onClick={backupJson}><Download size={16} /> {backingUp ? 'Membuat Backup…' : 'Backup JSON'}</button>
        <button type="button" className="btn btn-p" disabled={backingUp} onClick={backupExcel}><Download size={16} /> {backingUp ? 'Membuat Backup…' : 'Backup Excel'}</button>
        {backingUp && <button type="button" className="btn btn-w" onClick={batalkanBackup}>Batalkan</button>}
        <button type="button" className="btn btn-p" disabled={backingUp || restoring || parsingFile} onClick={() => { setPilihInfo('Jendela pilih file dibuka — pilih 1 file JSON hasil Backup JSON.'); fileInputRef.current?.click(); }}><Download size={16} /> {parsingFile ? 'Membaca File…' : 'Restore JSON'}</button>
        <input ref={fileInputRef} type="file" accept=".json,application/json" style={{ display: 'none' }} aria-label="Pilih file JSON hasil Backup JSON" onChange={(e) => { void pilihFileRestore(e.target.files && e.target.files[0] ? e.target.files[0] : null); }} />
      </div>
      {pilihInfo && !restoreData && <p className="text-[13px] text-slate-600 mt-2 [overflow-wrap:anywhere]">{pilihInfo}</p>}
      {!ringkasanSelesai && <div className="mt-2 flex flex-wrap gap-2"><button type="button" className="btn btn-w" disabled={ringkasanMemuat} onClick={muatRingkasan}>{ringkasanMemuat ? 'Memuat Ringkasan…' : 'Lihat Ringkasan'}</button></div>}
      {ringkasanMemuat && <p className="text-[13px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Memuat ringkasan… {ringkasanProses > 0 ? `${ringkasanProses} dari ${KOLEKSI_BACKUP.length} tabel` : ''}</p>}
      {ringkasanSelesai && Object.keys(ringkasan).length > 0 && <p className="text-[13px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Ringkasan: {Object.values(ringkasan).filter((v) => v != null).reduce((a: number, v: any) => a + Number(v || 0), 0)} record pertama terbaca dari {KOLEKSI_BACKUP.length} tabel.</p>}
      {backupProses && <p className="text-[13px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Sebagian data masih dimuat… {backupProses}</p>}
      {(restoreData || restoreFileName) && (
        <div className="card p-4 mt-4">
          <h3 className="font-extrabold text-[14px]">Ringkasan File Restore</h3>
          <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">File: {restoreFileName || '-'}</p>
          {restoreData && (
            <div className="grid sm:grid-cols-2 gap-3 mt-3 text-[12.5px]">
              <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Nama SPPG dari file</div><div className="font-extrabold mt-1 [overflow-wrap:anywhere]">{String(restoreData.namaSppg || restoreData.nama || '-')}</div></div>
              <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">sppg_id dari file</div><div className="font-extrabold mt-1 [overflow-wrap:anywhere]">{restoreSppgIdFile || '-'}</div></div>
              <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Tanggal dan jam backup dari file</div><div className="font-extrabold mt-1 [overflow-wrap:anywhere]">{restoreTanggalJam}</div></div>
              <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total record di file</div><div className="font-extrabold mt-1 [overflow-wrap:anywhere]">{restoreJumlahFile}</div></div>
            </div>
          )}
          {restoreData && (
            <div className="overflow-x-auto scroll-thin mt-3">
              <table className="w-full min-w-[420px]">
                <thead><tr><th className="th">Tabel / Koleksi</th><th className="th text-right">Jumlah Record</th></tr></thead>
                <tbody>
                  {Object.keys(restoreTabel).filter((c: string) => Array.isArray(restoreTabel[c]) && restoreTabel[c].length > 0).sort().map((c: string) => (
                    <tr key={c}><td className="td [overflow-wrap:anywhere]">{c}</td><td className="td num" style={{ textAlign: 'right' }}>{restoreTabel[c].length}</td></tr>
                  ))}
                  {Object.keys(restoreTabel).filter((c: string) => Array.isArray(restoreTabel[c]) && restoreTabel[c].length > 0).length === 0 && <tr><td className="td" colSpan={2}>Tidak ada record di file ini.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
          {restoreData && restoreSppgCocok && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 mt-3">
              <p className="text-[13px] font-bold text-amber-900 [overflow-wrap:anywhere]">Peringatan: restore akan MENAMBAH data dari file ke database aplikasi ini. Data lama tidak dihapus dan tidak ditimpa. Record yang sudah ada tidak diduplikasi. Log backup tidak dipulihkan.</p>
              <label className="flex gap-2 items-start mt-3 cursor-pointer">
                <input type="checkbox" checked={restoreConfirm} disabled={restoring} onChange={(e) => setRestoreConfirm(e.target.checked)} />
                <span className="text-[13px] font-bold text-amber-900 [overflow-wrap:anywhere]">Saya setuju, jalankan restore untuk SPPG {SPPG_ID_APP} dari file ini.</span>
              </label>
            </div>
          )}
          <div className="flex flex-wrap gap-2 mt-4">
            {restoreData && restoreSppgCocok && <button type="button" className="btn btn-p" disabled={!restoreConfirm || restoring || backingUp} onClick={() => void jalankanRestore()}>{restoring ? 'Memulihkan…' : 'Jalankan Restore'}</button>}
            <button type="button" className="btn btn-w" disabled={restoring} onClick={batalRestore}>Batal / Pilih File Lain</button>
          </div>
          {restoring && restoreProgress && <p className="text-[13px] font-bold text-slate-600 mt-3 [overflow-wrap:anywhere]">{restoreProgress}</p>}
          {restoreResult && (
            <div className="mt-3">
              <p className="text-[13px] font-bold [overflow-wrap:anywhere]">Hasil restore: {restoreResult.saved} record masuk, {restoreResult.skipped} record sudah ada, {restoreResult.remaining} record belum dicoba.</p>
              <div className="overflow-x-auto scroll-thin mt-2">
                <table className="w-full min-w-[420px]">
                  <thead><tr><th className="th">Tabel / Koleksi</th><th className="th text-right">Masuk</th><th className="th text-right">Sudah Ada</th><th className="th text-right">Gagal</th></tr></thead>
                  <tbody>
                    {restoreResult.perTabel.map((r: any) => (<tr key={r.koleksi}><td className="td [overflow-wrap:anywhere]">{r.koleksi}</td><td className="td num" style={{ textAlign: 'right' }}>{r.masuk}</td><td className="td num" style={{ textAlign: 'right' }}>{r.sudahAda}</td><td className="td num" style={{ textAlign: 'right' }}>{r.gagal}</td></tr>))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
      {restoreError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{restoreError}</p>}
      {restoreMsg && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{restoreMsg}</p>}
      {error && <p className="text-[13px] text-slate-500 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      {msg && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{msg}</p>}
    </div>
  );
}
