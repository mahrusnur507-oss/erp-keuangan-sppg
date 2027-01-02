import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { todayISO } from './format';

const XG_DRAF_COLLECTION = 'sppg_lampiran_xg_draf';
const BULAN_NAMA = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

type XgForm = {
  nomor: string;
  sudahTerimaDari: string;
  uangSebesar: string;
  rp: string;
  namaSppg: string;
  idSppg: string;
  danaSisaNo: string;
  danaSisaRp: string;
  namaKota: string;
  tanggal: string;
  penyerahNama: string;
  penerimaNama: string;
  mengetahuiNama: string;
  linkScanKuitansi: string;
};

const FORM_KOSONG: XgForm = {
  nomor: '',
  sudahTerimaDari: '',
  uangSebesar: '',
  rp: '',
  namaSppg: '',
  idSppg: '',
  danaSisaNo: '',
  danaSisaRp: '0',
  namaKota: '',
  tanggal: '',
  penyerahNama: '',
  penerimaNama: '',
  mengetahuiNama: '',
  linkScanKuitansi: '',
};

const fmtRibuan = (digits: string) => {
  const d = String(digits || '').replace(/[^0-9]/g, '');
  if (!d) return '';
  return Number(d).toLocaleString('id-ID');
};
const angkaOf = (v: any) => {
  const n = Number(String(v ?? '').replace(/[^0-9]/g, ''));
  return isFinite(n) ? n : 0;
};
const fmtRpAngka = (n: number) => 'Rp ' + Math.round(n || 0).toLocaleString('id-ID');
// Step 10 — Cek Terbilang vs Angka + Checklist Kelengkapan (peringatan saja, bukan blokir).
// Terbilang auto dihitung dari Angka (Rp), tidak pernah menimpa isi field Terbilang user.
const terbilangDiBawahSeribu = (n: number): string => {
  const satuan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  if (n < 12) return satuan[n] || '';
  if (n < 20) return `${satuan[n - 10]} Belas`;
  if (n < 100) { const p = Math.floor(n / 10); const s = n % 10; return `${satuan[p]} Puluh${s ? ` ${satuan[s]}` : ''}`; }
  if (n < 1000) { const r = Math.floor(n / 100); const s = n % 100; const ratus = r === 1 ? 'Seratus' : `${satuan[r]} Ratus`; return `${ratus}${s ? ` ${terbilangDiBawahSeribu(s)}` : ''}`; }
  return '';
};
const terbilangIndonesia = (n: number): string => {
  if (!(n > 0)) return '';
  const skala = ['', 'Ribu', 'Juta', 'Miliar', 'Triliun', 'Kuadriliun'];
  const parts: string[] = [];
  let sisa = Math.floor(n); let idx = 0;
  while (sisa > 0 && idx < skala.length) {
    const grup = sisa % 1000;
    if (grup > 0) {
      if (idx === 1 && grup === 1) parts.unshift('Seribu');
      else if (idx === 0) parts.unshift(terbilangDiBawahSeribu(grup));
      else parts.unshift(`${terbilangDiBawahSeribu(grup)} ${skala[idx]}`);
    }
    sisa = Math.floor(sisa / 1000); idx += 1;
  }
  return parts.join(' ');
};
const terbilangAutoOf = (rp: number) => (rp > 0 ? `${terbilangIndonesia(rp)} Rupiah` : '');
const normTerbilang = (s: any) => String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\bseribu\b/g, 'satu ribu').replace(/\bseratus\b/g, 'satu ratus').replace(/\bsejuta\b/g, 'satu juta').replace(/\bsemiliar\b/g, 'satu miliar').replace(/\bsetriliun\b/g, 'satu triliun').replace(/\brupiah\b/g, ' ').replace(/\s+/g, ' ').trim();
const terbilangCocokOf = (terbilang: any, rp: number) => {
  if (!(rp > 0)) return false;
  const t = normTerbilang(terbilang);
  if (!t) return false;
  return t === normTerbilang(terbilangAutoOf(rp));
};
// 6 item kelengkapan: Nomor, Tanggal, Sudah Terima Dari, Uang Sebesar (Rp) > 0,
// Terbilang, Untuk Keperluan / Keterangan (Nama SPPG atau ID SPPG terisi).
const kelengkapanOf = (v: any) => {
  const items = [
    { label: 'Nomor terisi', terisi: !!String(v?.nomor || '').trim() },
    { label: 'Tanggal terisi', terisi: !!String(v?.tanggal || '').trim() },
    { label: 'Sudah Terima Dari terisi', terisi: !!String(v?.sudahTerimaDari || '').trim() },
    { label: 'Uang Sebesar lebih dari 0', terisi: angkaOf(v?.rp) > 0 },
    { label: 'Terbilang terisi', terisi: !!String(v?.uangSebesar || '').trim() },
    { label: 'Untuk Keperluan / Keterangan terisi', terisi: !!String(v?.namaSppg || '').trim() || !!String(v?.idSppg || '').trim() },
  ];
  return { items, terisi: items.filter((x: any) => x.terisi).length, total: items.length, lengkap: items.every((x: any) => x.terisi) };
};
const fmtDDMMYYYY = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : (String(iso || '') || '-');
};
const tanggalPanjang = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return '';
  return `${m[3]} ${BULAN_NAMA[Number(m[2]) - 1] || ''} ${m[1]}`;
};
const teksAtauDots = (v: any) => {
  const s = String(v ?? '').trim();
  return s || '........................................................................';
};
// Step 12 — field kosong di pratinjau tampil "-" (tidak dikarang).
const tampilAtauDash = (v: any) => {
  const s = String(v ?? '').trim();
  return s || '-';
};
// Step 12 — draf lama yang hanya punya satu nilai Dana Sisa (misal field
// danaSisa tunggal) tidak hilang: nilainya tampil di Dana Sisa - Rp dan
// Dana Sisa - No. tampil "-". Field lama tidak dihapus / dimigrasi.
const danaSisaRpOf = (v: any) => {
  if (v?.danaSisaRp != null && String(v.danaSisaRp).trim() !== '') return angkaOf(v.danaSisaRp);
  const legacy = v?.danaSisa ?? v?.danaSisaOperasional ?? v?.sisaDana ?? v?.danaSisaNominal;
  if (legacy == null || String(legacy).trim() === '') return 0;
  const s = String(legacy).trim();
  const rpIdx = s.toLowerCase().indexOf('rp');
  if (rpIdx >= 0) return angkaOf(s.slice(rpIdx + 2));
  return angkaOf(s);
};
const danaSisaNoOf = (v: any) => {
  const langsung = String(v?.danaSisaNo ?? v?.danaSisaNomor ?? v?.noDanaSisa ?? '').trim();
  if (langsung) return langsung;
  const legacy = v?.danaSisa ?? v?.danaSisaOperasional ?? v?.sisaDana ?? v?.danaSisaNominal;
  if (legacy == null || String(legacy).trim() === '') return '';
  const s = String(legacy).trim();
  if (/^[0-9.,\s]+$/.test(s)) return '';
  const rpIdx = s.toLowerCase().indexOf('rp');
  const sebelumRp = rpIdx >= 0 ? s.slice(0, rpIdx) : s;
  const m = /No\.?\s*[:#]?\s*([^\s\-–]+(?:\s[^\s\-–]+)*)/i.exec(sebelumRp);
  if (m && String(m[1] || '').trim()) return String(m[1]).trim();
  return '';
};
// Step 18 — Peringatan Dana Sisa vs Uang Sebesar (peringatan saja, bukan blokir).
// Perlu cek hanya kalau Dana Sisa Rp > 0 DAN Uang Sebesar Rp > 0 DAN Dana Sisa Rp > Uang Sebesar Rp.
// Kalau salah satu kosong / 0, belum bisa dicek -> bukan Perlu Cek.
const danaSisaVsUangSebesarPerluCekOf = (v: any) => {
  const danaSisa = danaSisaRpOf(v);
  const uangSebesar = angkaOf(v?.rp);
  return danaSisa > 0 && uangSebesar > 0 && danaSisa > uangSebesar;
};
const TEKS_PERINGATAN_DANA_SISA = 'Perlu Cek: Dana Sisa Rp lebih besar dari Uang Sebesar Rp. Periksa lagi salah ketik / angka. Peringatan ini tidak blokir simpan / setujui.';
// Step 21 — Link Scan Kuitansi (Google Drive), opsional, boleh kosong.
// Data lama tanpa field ini dianggap kosong. Hanya link http / https yang
// dirender sebagai anchor; nilai lain hanya memicu peringatan, tidak diblokir.
const linkScanKuitansiOf = (v: any) => String(v?.linkScanKuitansi ?? v?.linkScan ?? '').trim();
const linkScanKuitansiValidOf = (s: any) => /^https?:\/\//i.test(String(s || '').trim());
const linkScanKuitansiPerluCekOf = (s: any) => { const t = String(s || '').trim(); return !!t && !linkScanKuitansiValidOf(t); };

const escapeHtmlXg = (s: any) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

type XgRekapExcelRow = { nomor: string; tanggal: string; sudahTerimaDari: string; rp: number; status: string; tanggalSetujui: string; pembatalanTerakhir: string };
type XgRekapPenerimaExcelRow = { nama: string; jumlah: number; rp: number };
type XgRekapBulanExcelRow = { bulan: string; jumlah: number; rp: number };
type XgRekapIdSppgExcelRow = { idSppg: string; jumlahDokumen: number; jumlahDisetujui: number; totalDisetujui: number; jumlahDraf: number; totalDraf: number };

// Step 6 — Unduh Excel Rekap: isi persis daftar yang sedang terfilter di layar.
// Rp ditulis sebagai angka biasa (tanpa Rp / pemisah ribuan) agar bisa dijumlah di Excel.
const unduhExcelRekapXg = (args: { tanggalAwal: string; tanggalAkhir: string; cari: string; status: string; idSppg?: string; ringkasDraf: { jumlah: number; rp: number }; ringkasDisetujui: { jumlah: number; rp: number }; ringkasSemua: { jumlah: number; rp: number }; rows: XgRekapExcelRow[]; namaFile: string; rekapPerPenerima?: XgRekapPenerimaExcelRow[]; rekapPerBulan?: XgRekapBulanExcelRow[]; rekapPerIdSppg?: XgRekapIdSppgExcelRow[]; pengesahan?: { periode: string; jumlahDisetujui: number; totalDisetujui: number; tanggalPengesahan: string; pengawasNama: string; kepalaNama: string } }) => {
  const tampilTanggal = (iso: string) => (iso ? fmtDDMMYYYY(iso) : '-');
  const baris = args.rows.map((r: XgRekapExcelRow) =>
    `<tr><td>${escapeHtmlXg(r.nomor)}</td><td>${escapeHtmlXg(r.tanggal)}</td><td>${escapeHtmlXg(r.sudahTerimaDari)}</td><td>${Math.round(Number(r.rp) || 0)}</td><td>${escapeHtmlXg(r.status)}</td><td>${escapeHtmlXg(r.tanggalSetujui)}</td><td>${escapeHtmlXg(r.pembatalanTerakhir)}</td></tr>`
  ).join('');
  const html =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><title>Lampiran X.g - Rekap Kuitansi Bukti Tanda Terima</title></head><body>` +
    `<table><tr><td colspan="3">Lampiran X.g - Rekap Kuitansi Bukti Tanda Terima</td></tr>` +
    `<tr><td colspan="3">Tanggal Awal: ${escapeHtmlXg(tampilTanggal(args.tanggalAwal))} | Tanggal Akhir: ${escapeHtmlXg(tampilTanggal(args.tanggalAkhir))} | Cari: ${escapeHtmlXg(String(args.cari || '').trim() || '-')} | Status: ${escapeHtmlXg(args.status || '-')} | ID SPPG: ${escapeHtmlXg(args.idSppg || '-')}</td></tr>` +
    `<tr><td>Total Draf</td><td>${args.ringkasDraf.jumlah}</td><td>${Math.round(Number(args.ringkasDraf.rp) || 0)}</td></tr>` +
    `<tr><td>Total Disetujui / Terkunci</td><td>${args.ringkasDisetujui.jumlah}</td><td>${Math.round(Number(args.ringkasDisetujui.rp) || 0)}</td></tr>` +
    `<tr><td>Total Semua</td><td>${args.ringkasSemua.jumlah}</td><td>${Math.round(Number(args.ringkasSemua.rp) || 0)}</td></tr></table>` +
    `<table border="1"><thead><tr><th>Nomor</th><th>Tanggal</th><th>Sudah Terima Dari</th><th>Uang Sebesar (Rp)</th><th>Status</th><th>Tanggal Setujui</th><th>Pembatalan Terakhir</th></tr></thead><tbody>` +
    baris +
    `<tr><td colspan="2"><b>Total</b></td><td><b>${args.ringkasSemua.jumlah} dokumen</b></td><td><b>${Math.round(Number(args.ringkasSemua.rp) || 0)}</b></td><td colspan="3"></td></tr>` +
    `</tbody></table>` +
    (args.rekapPerPenerima && args.rekapPerPenerima.length ? `<table><tr><td colspan="3"><b>Rekap per Penerima</b></td></tr><tr><th>Sudah Terima Dari</th><th>Jumlah Dokumen</th><th>Total Rp</th></tr>` + args.rekapPerPenerima.map((x: XgRekapPenerimaExcelRow) => `<tr><td>${escapeHtmlXg(x.nama)}</td><td>${x.jumlah}</td><td>${Math.round(Number(x.rp) || 0)}</td></tr>`).join('') + `<tr><td><b>Total</b></td><td><b>${args.ringkasSemua.jumlah}</b></td><td><b>${Math.round(Number(args.ringkasSemua.rp) || 0)}</b></td></tr></table>` : '') +
    (args.rekapPerBulan && args.rekapPerBulan.length ? `<table><tr><td colspan="3"><b>Rekap per Bulan</b></td></tr><tr><th>Bulan</th><th>Jumlah Dokumen</th><th>Total Rp</th></tr>` + args.rekapPerBulan.map((x: XgRekapBulanExcelRow) => `<tr><td>${escapeHtmlXg(x.bulan)}</td><td>${x.jumlah}</td><td>${Math.round(Number(x.rp) || 0)}</td></tr>`).join('') + `<tr><td><b>Total</b></td><td><b>${args.ringkasSemua.jumlah}</b></td><td><b>${Math.round(Number(args.ringkasSemua.rp) || 0)}</b></td></tr></table>` : '') +
    (args.rekapPerIdSppg ? `<table><tr><td colspan="6"><b>Rekap per ID SPPG</b></td></tr><tr><th>ID SPPG</th><th>Jumlah Dokumen</th><th>Jumlah Disetujui</th><th>Total Disetujui</th><th>Jumlah Draf</th><th>Total Draf</th></tr>` + (args.rekapPerIdSppg || []).map((x: XgRekapIdSppgExcelRow) => `<tr><td>${escapeHtmlXg(x.idSppg)}</td><td>${x.jumlahDokumen}</td><td>${x.jumlahDisetujui}</td><td>${Math.round(Number(x.totalDisetujui) || 0)}</td><td>${x.jumlahDraf}</td><td>${Math.round(Number(x.totalDraf) || 0)}</td></tr>`).join('') + `<tr><td><b>Total keseluruhan</b></td><td><b>${args.ringkasSemua.jumlah}</b></td><td><b>${args.ringkasDisetujui.jumlah}</b></td><td><b>${Math.round(Number(args.ringkasDisetujui.rp) || 0)}</b></td><td><b>${args.ringkasDraf.jumlah}</b></td><td><b>${Math.round(Number(args.ringkasDraf.rp) || 0)}</b></td></tr></table>` : '') +
    (args.pengesahan ? `<table><tr><td colspan="2"><b>Lembar Pengesahan Rekap Lampiran X.g</b></td></tr>` +
    `<tr><td>Periode</td><td>${escapeHtmlXg(args.pengesahan.periode)}</td></tr>` +
    `<tr><td>Jumlah Dokumen Disetujui</td><td>${args.pengesahan.jumlahDisetujui}</td></tr>` +
    `<tr><td>Total X.g Disetujui (Rp)</td><td>${Math.round(Number(args.pengesahan.totalDisetujui) || 0)}</td></tr>` +
    `<tr><td>Tanggal Pengesahan</td><td>${escapeHtmlXg(args.pengesahan.tanggalPengesahan)}</td></tr>` +
    `<tr><td>Disusun Oleh - Pengawas Keuangan</td><td>${escapeHtmlXg(args.pengesahan.pengawasNama || '-')}</td></tr>` +
    `<tr><td>Diketahui Oleh - Kepala SPPG</td><td>${escapeHtmlXg(args.pengesahan.kepalaNama || '-')}</td></tr></table>` : '') +
    `</body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = args.namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
};

// Step 19 — Export Rekap ke Excel (baru, terpisah dari Unduh Excel Rekap Step 6).
// Kolom persis: No. | Tanggal | Nomor | Yang Menyerahkan (Nama) |
// Yang Menerima (Nama) | Uang Sebesar Rp | Dana Sisa Rp | Status.
// Hanya baca: tidak mengubah / menghapus data, tidak kunci, tidak posting.
// Baris Total di paling bawah: label TOTAL di kolom Nomor, jumlah Uang
// Sebesar di kolom Uang Sebesar, jumlah Dana Sisa di kolom Dana Sisa.
type XgRekapStep19Row = { no: number; tanggal: string; nomor: string; penyerahNama: string; penerimaNama: string; uangSebesar: number; danaSisaRp: number; status: string };
const unduhExcelRekapStep19Xg = (args: { rows: XgRekapStep19Row[]; totalUangSebesar: number; totalDanaSisa: number; namaFile: string }) => {
  const baris = args.rows.map((r: XgRekapStep19Row) =>
    `<tr><td>${r.no}</td><td>${escapeHtmlXg(r.tanggal)}</td><td>${escapeHtmlXg(r.nomor)}</td><td>${escapeHtmlXg(r.penyerahNama)}</td><td>${escapeHtmlXg(r.penerimaNama)}</td><td>${Math.round(Number(r.uangSebesar) || 0)}</td><td>${Math.round(Number(r.danaSisaRp) || 0)}</td><td>${escapeHtmlXg(r.status)}</td></tr>`
  ).join('');
  const html =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><title>Lampiran X.g - Rekap</title></head><body>` +
    `<table border="1"><thead><tr><th>No.</th><th>Tanggal</th><th>Nomor</th><th>Yang Menyerahkan (Nama)</th><th>Yang Menerima (Nama)</th><th>Uang Sebesar Rp</th><th>Dana Sisa Rp</th><th>Status</th></tr></thead><tbody>` +
    baris +
    `<tr><td></td><td></td><td><b>TOTAL</b></td><td></td><td></td><td><b>${Math.round(Number(args.totalUangSebesar) || 0)}</b></td><td><b>${Math.round(Number(args.totalDanaSisa) || 0)}</b></td><td></td></tr>` +
    `</tbody></table></body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = args.namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
};

type XgSatuKuitansiExcelArgs = { nomor: string; tanggalTampil: string; sudahTerimaDari: string; terbilang: string; rp: number; keperluan: string; idSppg: string; danaSisaNo: string; danaSisaRp: number; kotaTanggal: string; penyerahNama: string; penerimaNama: string; mengetahuiNama: string; status: string; pembatalanTerakhir: string; namaFile: string };

// Step 9 — Unduh per Kuitansi: satu kuitansi lengkap, isinya sama dengan pratinjau.
// Field kosong sudah diganti "-" oleh pemanggil, jangan karang isi.
// Hanya baca dan unduh: tidak mengubah status / kunci / data.
const unduhExcelSatuKuitansiXg = (args: XgSatuKuitansiExcelArgs) => {
  const html =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><title>Lampiran X.g - Kuitansi Bukti Tanda Terima</title></head><body>` +
    `<table border="1"><thead><tr><th colspan="2">Lampiran X.g - Kuitansi Bukti Tanda Terima</th></tr></thead><tbody>` +
    `<tr><td>Nomor</td><td>${escapeHtmlXg(args.nomor)}</td></tr>` +
    `<tr><td>Tanggal</td><td>${escapeHtmlXg(args.tanggalTampil)}</td></tr>` +
    `<tr><td>Sudah Terima Dari</td><td>${escapeHtmlXg(args.sudahTerimaDari)}</td></tr>` +
    `<tr><td>Uang Sebesar (Terbilang)</td><td>${escapeHtmlXg(args.terbilang)}</td></tr>` +
    `<tr><td>Uang Sebesar (Rp)</td><td>${Math.round(Number(args.rp) || 0)}</td></tr>` +
    `<tr><td>Untuk Keperluan / Keterangan</td><td>${escapeHtmlXg(args.keperluan)}</td></tr>` +
    `<tr><td>ID SPPG</td><td>${escapeHtmlXg(args.idSppg)}</td></tr>` +
    `<tr><td>Dana Sisa Operasional Periode Sebelumnya - No.</td><td>${escapeHtmlXg(args.danaSisaNo)}</td></tr>` +
    `<tr><td>Dana Sisa Operasional Periode Sebelumnya - Rp</td><td>${Number(args.danaSisaRp) > 0 ? Math.round(Number(args.danaSisaRp) || 0) : '-'}</td></tr>` +
    `<tr><td>Kota / Tanggal</td><td>${escapeHtmlXg(args.kotaTanggal)}</td></tr>` +
    `<tr><td>Yang Menyerahkan</td><td>${escapeHtmlXg(args.penyerahNama)}</td></tr>` +
    `<tr><td>Yang Menyerahkan - Keterangan</td><td>pihak penerima Bantuan Pemerintah Perjuangan Untuk Kesejahteraan Rakyat</td></tr>` +
    `<tr><td>Yang Menyerahkan - Ketua/Mewakili</td><td>${escapeHtmlXg(args.penyerahNama)}</td></tr>` +
    `<tr><td>Yang Menerima</td><td>${escapeHtmlXg(args.penerimaNama)}</td></tr>` +
    `<tr><td>Yang Menerima - Pengawas Keuangan SPPG</td><td>${escapeHtmlXg(args.penerimaNama !== '-' ? args.penerimaNama : (args.idSppg !== '-' ? args.idSppg : '-'))}</td></tr>` +
    `<tr><td>Materai</td><td>10.000</td></tr>` +
    `<tr><td>Mengetahui</td><td>${escapeHtmlXg(args.mengetahuiNama)}</td></tr>` +
    `<tr><td>Mengetahui - Kepala SPPG</td><td>${escapeHtmlXg(args.mengetahuiNama)}</td></tr>` +
    `</tbody></table>` +
    `<table><tr><td>Status</td><td>${escapeHtmlXg(args.status)}</td></tr>` +
    (args.pembatalanTerakhir ? `<tr><td>Alasan Pembatalan Terakhir</td><td>${escapeHtmlXg(args.pembatalanTerakhir)}</td></tr>` : '') +
    `</table></body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = args.namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
};

type XgSatuKuitansiWordArgs = { nomor: string; sudahTerimaDari: string; terbilang: string; rp: number; keperluan: string; idSppg: string; danaSisaNo: string; danaSisaRp: number; kotaTanggal: string; penyerahNama: string; penerimaNama: string; penerimaNamaAtauId: string; mengetahuiNama: string; namaFile: string };

// Step 15 — Unduh Word per Kuitansi: satu kuitansi, isi sama persis dengan
// pratinjau Step 12, urutan dan labelnya sama. Field kosong sudah diganti
// "-" oleh pemanggil, jangan karang isi. Hanya baca dan unduh: tidak
// mengubah status / kunci / data, belum ada jurnal / posting.
const unduhWordSatuKuitansiXg = (args: XgSatuKuitansiWordArgs) => {
  const danaSisaRpTampil = Number(args.danaSisaRp) > 0 ? `Rp ${Math.round(Number(args.danaSisaRp) || 0).toLocaleString('id-ID')}` : 'Rp -';
  const garis = '______________________';
  const html =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Lampiran X.g - Kuitansi Bukti Tanda Terima</title></head><body>` +
    `<p style="text-align:center;font-weight:bold;">Lampiran X.g Format Kuitansi Bukti Tanda Terima</p>` +
    `<p style="text-align:center;font-weight:bold;">BUKTI TANDA TERIMA</p>` +
    `<p>Nomor : ${escapeHtmlXg(args.nomor)}</p>` +
    `<p>SUDAH TERIMA DARI : ${escapeHtmlXg(args.sudahTerimaDari)}</p>` +
    `<p>UANG SEBESAR : ${escapeHtmlXg(args.terbilang)}</p>` +
    `<table border="1" cellpadding="8" cellspacing="0"><tr><td><b>Rp ${Math.round(Number(args.rp) || 0).toLocaleString('id-ID')}</b></td></tr></table>` +
    `<p>UNTUK KEPERLUAN : ${escapeHtmlXg(args.keperluan)} ID SPPG ${escapeHtmlXg(args.idSppg)}</p>` +
    `<p>DANA SISA OPERASIONAL PERIODE SEBELUMNYA : No. ${escapeHtmlXg(args.danaSisaNo)} ${escapeHtmlXg(danaSisaRpTampil)}</p>` +
    `<p style="text-align:right;">Nama Kota, Tanggal, Bulan dan Tahun : ${escapeHtmlXg(args.kotaTanggal)}</p>` +
    `<table width="100%" cellpadding="8" cellspacing="0"><tr>` +
    `<td width="50%" style="text-align:center;vertical-align:top;"><p><b>Yang Menyerahkan</b></p><p>pihak penerima Bantuan Pemerintah Perjuangan Untuk Kesejahteraan Rakyat</p><p style="margin-top:32px;">${garis}</p><p>${escapeHtmlXg(args.penyerahNama)}</p><p>Nama Terang</p><p><b>Ketua/Mewakili</b></p></td>` +
    `<td width="50%" style="text-align:center;vertical-align:top;"><p><b>Yang Menerima</b></p><p>Pengawas Keuangan SPPG ${escapeHtmlXg(args.penerimaNamaAtauId)}</p><table border="1" cellpadding="12" cellspacing="0" align="center"><tr><td><b>Materai 10.000</b></td></tr></table><p style="margin-top:24px;">${garis}</p><p>${escapeHtmlXg(args.penerimaNama)}</p><p>Nama Terang</p></td>` +
    `</tr></table>` +
    `<p style="text-align:center;"><b>Mengetahui</b></p>` +
    `<p style="text-align:center;"><b>Kepala SPPG ${escapeHtmlXg(args.mengetahuiNama)}</b></p>` +
    `<p style="text-align:center;margin-top:32px;">${garis}</p>` +
    `<p style="text-align:center;">${escapeHtmlXg(args.mengetahuiNama)}</p>` +
    `<p style="text-align:center;">Nama Terang</p>` +
    `</body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = args.namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
};

export function LampiranXgFormatKuitansiStep1(props: { fetchAll: any; api: any }) {
  const { fetchAll, api } = props;
  const [drafList, setDrafList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState<XgForm>(FORM_KOSONG);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [hapusId, setHapusId] = useState<string | null>(null);
  const [hapusSaving, setHapusSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState('Semua Status');
  // Step 14 — filter ID SPPG (langsung berlaku, sama seperti filter Status).
  const [filterIdSppg, setFilterIdSppg] = useState('Semua ID SPPG');
  // Step 22 — filter Scan (langsung berlaku, sama seperti filter Status / ID SPPG).
  const [filterScan, setFilterScan] = useState('Semua Scan');
  // Step 24 — Urutkan Rekap (hanya keadaan tampilan di layar, tidak disimpan ke database).
  const [urutRekap, setUrutRekap] = useState('Tanggal Terbaru');
  // Step 5 — filter Tanggal Awal/Akhir + Cari (draf input vs. filter yang diterapkan).
  const [fAwal, setFAwal] = useState('');
  const [fAkhir, setFAkhir] = useState('');
  const [fCari, setFCari] = useState('');
  const [aAwal, setAAwal] = useState('');
  const [aAkhir, setAAkhir] = useState('');
  const [aCari, setACari] = useState('');
  const [filterError, setFilterError] = useState('');
  const [excelMsg, setExcelMsg] = useState('');
  const [setujuiId, setSetujuiId] = useState<string | null>(null);
  const [setujuiSaving, setSetujuiSaving] = useState(false);
  const [setujuiError, setSetujuiError] = useState('');
  const [lockedMonths, setLockedMonths] = useState<string[]>([]);
  const [batalSetujuiId, setBatalSetujuiId] = useState<string | null>(null);
  const [batalAlasan, setBatalAlasan] = useState('');
  const [batalError, setBatalError] = useState('');
  const [batalSaving, setBatalSaving] = useState(false);
  // Step 8 — data SPTJM hanya dibaca untuk Cek Silang, tidak diubah.
  const [sptjmList, setSptjmList] = useState<any[]>([]);
  // Step 17 — baris Dana Masuk Operasional BKU hanya dibaca untuk Cek Silang vs BKU, tidak diubah.
  const [bkuOperasionalList, setBkuOperasionalList] = useState<any[]>([]);
  // Step 11 — nama pengesahan hanya dibaca dari data Tanda Tangan Pengesahan yang sudah ada.
  const [namaPengesahanXg, setNamaPengesahanXg] = useState({ pengawas: '', kepala: '' });
  // Step 16 — Log Aktivitas yang sudah ada, hanya dibaca untuk panel Riwayat Dokumen Ini.
  const [logAktivitasList, setLogAktivitasList] = useState<any[]>([]);
  const isDisetujui = (v: any) => String(v?.status || 'Draf').toLowerCase().includes('disetujui') || String(v?.status || '').toLowerCase().includes('terkunci');
  const statusLabel = (v: any) => (isDisetujui(v) ? 'Disetujui / Terkunci' : 'Draf');
  // Step 14 — Dibatalkan: status Dibatalkan ATAU pernah dibatalkan persetujuannya
  // (alasanPembatalanTerakhir terisi) dan saat ini tidak Disetujui. Hanya untuk filter tampil.
  const isDibatalkanXg = (v: any) => !isDisetujui(v) && (String(v?.status || '').toLowerCase().includes('dibatalkan') || !!String(v?.alasanPembatalanTerakhir || '').trim());
  const idSppgOf = (v: any) => String(v?.idSppg || '').trim();
  const tanggalSetujuiOf = (v: any) => String(v?.tanggalSetujui || v?.tanggalDisetujui || v?.tanggalSetuju || '');

  const setField = (k: keyof XgForm, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const muatLockedMonths = async () => {
    const locked: string[] = [];
    for (const coll of ['sppg_kunci_periode', 'sppg_kunci', 'sppg_periode_terkunci', 'sppg_tutup_periode', 'sppg_tutup_buku']) {
      try {
        const rws = await fetchAll(coll).catch(() => [] as any[]);
        (rws || []).forEach((r: any) => {
          const v = r.value || {};
          const b = String(v.bulan || v.periode || v.tanggal || '').slice(0, 7);
          if (!/^\d{4}-\d{2}$/.test(b)) return;
          const status = String(v.status || v.statusPeriode || '').trim().toLowerCase();
          const terkunci = v.terkunci === true || v.dikunci === true || v.terkunciPeriode === true || ['terkunci', 'dikunci', 'tutup', 'tertutup', 'locked', 'closed'].includes(status);
          if (terkunci && !locked.includes(b)) locked.push(b);
        });
      } catch {}
    }
    setLockedMonths(locked);
    return locked;
  };

  const muatDraf = async () => {
    setLoading(true); setError('');
    try {
      const recs = await fetchAll(XG_DRAF_COLLECTION).catch(() => [] as any[]);
      setDrafList(recs || []);
      // Step 8 — baca SPTJM saja untuk Cek Silang (tidak mengubah SPTJM).
      try { const sptjm = await fetchAll('sppg_sptjm').catch(() => [] as any[]); setSptjmList(sptjm || []); } catch {}
      // Step 17 — baca data BKU yang sudah ada saja untuk Cek Silang vs BKU (tidak mengubah BKU).
      // BKU tidak punya koleksi tersimpan sendiri: barisnya dibentuk dari transaksi yang sudah
      // dibayar / lunas, sama seperti halaman BKU. Di sini hanya baris pemasukan dengan
      // kategori BKU "Operasional" yang diambil; kategori baru tidak dibuat.
      try {
        const isoBku = (raw: any) => { const s = String(raw || '').trim(); const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s); if (m) return `${m[3]}-${m[2]}-${m[1]}`; if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); return ''; };
        const numBku = (v: any) => { const n = Number(v); return isFinite(n) ? n : 0; };
        const unpaidBku = ['belum lunas', 'belum dibayar', 'belum diterima', 'belum masuk', 'menunggu', 'menunggu pembayaran', 'hutang', 'belum terbayar', 'belum', 'draft', 'belum disahkan', 'belum lengkap'];
        const rowsBku: any[] = [];
        const danaColls = ['sppg_dana_masuk', 'sppg_penerimaan_banper', 'sppg_banper', 'sppg_penerimaan', 'sppg_dana', 'sppg_penerimaan_dana'];
        const mutasiColls = ['sppg_mutasi_bank', 'sppg_mutasi', 'sppg_bank_mutasi', 'sppg_rekening_koran', 'sppg_mutasi_rekening'];
        const bkuColls = ['sppg_bku', 'sppg_buku_kas_umum'];
        const semuaColls: { coll: string; jenis: string }[] = [...danaColls.map((coll) => ({ coll, jenis: 'dana' })), ...mutasiColls.map((coll) => ({ coll, jenis: 'mutasi' })), ...bkuColls.map((coll) => ({ coll, jenis: 'bku' }))];
        for (const { coll, jenis } of semuaColls) {
          try {
            const recs = await fetchAll(coll).catch(() => [] as any[]);
            (recs || []).forEach((rec: any) => {
              const v = rec?.value || {};
              const status = String(v?.status || v?.statusBayar || '').trim().toLowerCase();
              if (status.includes('dibatalkan') || String(v?.noJurnalPembalik || v?.jurnalPembalik || '')) return;
              const tanggal = isoBku(v.tanggal || v.tanggalTerima || v.tanggalBayar || v.tanggalMutasi || v.tanggalTransaksi || v.tanggalPembayaran || '');
              const no = String(v.no || v.noBukti || v.noMutasi || '-').trim();
              const teksNo = no.toUpperCase();
              const teksUraian = `${String(v.uraian || '')} ${String(v.keterangan || '')}`.toLowerCase();
              if (teksNo.startsWith('SALDO-AWAL') || (teksUraian.includes('saldo awal') && teksUraian.includes('saldo akhir'))) return;
              let nominal = 0;
              if (jenis === 'mutasi') {
                const jenisMutasi = String(v.jenis || v.jenisMutasi || v.arah || '').trim().toLowerCase();
                nominal = numBku(v.penerimaan ?? v.masuk ?? v.debit ?? (jenisMutasi.includes('masuk') || jenisMutasi === 'debit' ? (v.nominal ?? v.jumlah ?? v.total) : 0));
              } else {
                nominal = numBku(v.penerimaan ?? v.debit ?? v.masuk ?? v.nominal ?? v.jumlah ?? v.total);
              }
              if (!(nominal > 0)) return;
              const tanggalBayarAda = !!String(v.tanggalBayar || v.tanggalPembayaran || v.tanggalDibayar || '').trim();
              if (!tanggalBayarAda && unpaidBku.includes(status)) return;
              // Kategori BKU yang sudah ada: "Operasional". Baris Dana Masuk BKU
              // berkategori "Dana Masuk", baris Mutasi masuk berkategori "Dana Masuk",
              // jadi yang dihitung di sini hanya yang kategori BKU-nya Operasional
              // atau yang field kategori / sumber / jenis datanya sendiri bernilai Operasional.
              const kategoriBku = String(v.kategori || '').trim().toLowerCase();
              const eksplisitOperasional = [v.kategori, v.kategoriDana, v.kategoriDanaMasuk, v.jenisDana, v.sumberDana, v.sumber, v.jenis, v.komponen].some((x: any) => String(x || '').trim().toLowerCase() === 'operasional');
              if (kategoriBku !== 'operasional' && !eksplisitOperasional) return;
              rowsBku.push({ tanggal, no: no || '-', uraian: String(v.uraian || v.keterangan || '-'), nominal });
            });
          } catch {}
        }
        const seenBku = new Set<string>(); const dedupBku: any[] = [];
        rowsBku.forEach((r: any) => { const key = [r.tanggal, String(r.no || '').toLowerCase(), r.nominal].join('|'); if (seenBku.has(key)) return; seenBku.add(key); dedupBku.push(r); });
        setBkuOperasionalList(dedupBku);
      } catch { setBkuOperasionalList([]); }
      // Step 16 — baca Log Aktivitas yang sudah ada saja untuk Riwayat Dokumen Ini (tidak menulis log baru di sini).
      try { const logXg = await fetchAll('sppg_log_aktivitas').catch(() => [] as any[]); setLogAktivitasList(logXg || []); } catch {}
      // Step 11 — baca nama dari Tanda Tangan Pengesahan yang sudah ada saja (tidak karang nama).
      try {
        const [stXg, ttdXg] = await Promise.all([fetchAll('sppg_settings').catch(() => [] as any[]), fetchAll('sppg_ttd_pengesahan').catch(() => [] as any[])]);
        let pengawas = stXg.length ? String(stXg[0].value?.pengawasKeu || stXg[0].value?.pengawas || stXg[0].value?.namaPengawasKeu || '').trim() : '';
        let kepala = stXg.length ? String(stXg[0].value?.kepala || stXg[0].value?.namaKepala || '').trim() : '';
        for (const r of [...(ttdXg || [])].reverse()) {
          const p = r.value?.penandatangan || {};
          if (!pengawas) pengawas = String(p.pengawas?.nama || '').trim();
          if (!kepala) kepala = String(p.kepala?.nama || '').trim();
          if (pengawas && kepala) break;
        }
        setNamaPengesahanXg({ pengawas, kepala });
      } catch {}
    } catch (e: any) { setError(e?.message || 'Gagal memuat draf Lampiran X.g'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    let aktif = true;
    (async () => {
      // Riwayat Versi — Step 1 (tetap, tidak diubah).
      try {
        const targetTanggal = '28/12/2026';
        const targetVersi = 'Lampiran X.g Step 1 - Tambah Submenu';
        const targetPerubahan = 'Tambah submenu Lampiran X.g Format Kuitansi Bukti Tanda Terima di bawah SPTJM, tampil format kosong saja, belum ada form simpan / jurnal';
        const targetPeminta = 'Pengawas Keuangan';
        const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done = false;
        for (const coll of candidates) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal && String(v.versi || v.namaVersi || '') === targetVersi; });
            if (dup) { done = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: `riwayat-versi-lampiran-xg-step1-2026-12-28` }); done = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done = true; break; } }
            }
          } catch {}
        }
        if (!done && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: `riwayat-versi-lampiran-xg-step1-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 2 (satu entri saja, idempotent).
      try {
        const targetTanggal2 = '28/12/2026';
        const targetVersi2 = 'Lampiran X.g Step 2 - Form Input Draf';
        const targetPerubahan2 = 'Tambah form input + Simpan Draf + Daftar/Edit/Hapus Draf + Pratinjau terisi di Lampiran X.g, status Draf, belum ada jurnal / posting / kunci';
        const targetPeminta2 = 'Pengawas Keuangan';
        const candidates2 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done2 = false;
        for (const coll of candidates2) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal2 && String(v.versi || v.namaVersi || '') === targetVersi2; });
            if (dup) { done2 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal2, versi: targetVersi2, perubahan: targetPerubahan2, peminta: targetPeminta2 }, idempotency_key: `riwayat-versi-lampiran-xg-step2-2026-12-28` }); done2 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done2 = true; break; } }
            }
          } catch {}
        }
        if (!done2 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal2, versi: targetVersi2, perubahan: targetPerubahan2, peminta: targetPeminta2 }, idempotency_key: `riwayat-versi-lampiran-xg-step2-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 3 (satu entri saja, idempotent).
      try {
        const targetTanggal3 = '28/12/2026';
        const targetVersi3 = 'Lampiran X.g Step 3 - Setujui dan Kunci';
        const targetPerubahan3 = 'Tambah Status Draf/Disetujui, filter Status, tombol Setujui + validasi Nomor duplikat + kunci Edit/Hapus setelah disetujui + Log Aktivitas di Lampiran X.g, belum ada jurnal / posting / batal persetujuan';
        const targetPeminta3 = 'Pengawas Keuangan';
        const candidates3 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done3 = false;
        for (const coll of candidates3) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal3 && String(v.versi || v.namaVersi || '') === targetVersi3; });
            if (dup) { done3 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal3, versi: targetVersi3, perubahan: targetPerubahan3, peminta: targetPeminta3 }, idempotency_key: `riwayat-versi-lampiran-xg-step3-2026-12-28` }); done3 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done3 = true; break; } }
            }
          } catch {}
        }
        if (!done3 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal3, versi: targetVersi3, perubahan: targetPerubahan3, peminta: targetPeminta3 }, idempotency_key: `riwayat-versi-lampiran-xg-step3-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 4 (satu entri saja, idempotent).
      try {
        const targetTanggal4 = '28/12/2026';
        const targetVersi4 = 'Lampiran X.g Step 4 - Batalkan Persetujuan';
        const targetPerubahan4 = 'Tambah tombol Batalkan Persetujuan + Alasan wajib + cek Kunci Periode + kembalikan ke Draf + Log Aktivitas di Lampiran X.g, belum ada jurnal / posting';
        const targetPeminta4 = 'Pengawas Keuangan';
        const candidates4 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done4 = false;
        for (const coll of candidates4) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal4 && String(v.versi || v.namaVersi || '') === targetVersi4; });
            if (dup) { done4 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal4, versi: targetVersi4, perubahan: targetPerubahan4, peminta: targetPeminta4 }, idempotency_key: `riwayat-versi-lampiran-xg-step4-2026-12-28` }); done4 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done4 = true; break; } }
            }
          } catch {}
        }
        if (!done4 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal4, versi: targetVersi4, perubahan: targetPerubahan4, peminta: targetPeminta4 }, idempotency_key: `riwayat-versi-lampiran-xg-step4-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 5 (satu entri saja, idempotent).
      try {
        const targetTanggal5 = '28/12/2026';
        const targetVersi5 = 'Lampiran X.g Step 5 - Filter dan Ringkasan';
        const targetPerubahan5 = 'Tambah filter Tanggal Awal/Akhir + Cari Nomor/Sudah Terima Dari + kotak Ringkasan Total Draf / Disetujui / Semua sesuai filter di Lampiran X.g, hanya baca data, belum ada jurnal / posting';
        const targetPeminta5 = 'Pengawas Keuangan';
        const candidates5 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done5 = false;
        for (const coll of candidates5) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal5 && String(v.versi || v.namaVersi || '') === targetVersi5; });
            if (dup) { done5 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal5, versi: targetVersi5, perubahan: targetPerubahan5, peminta: targetPeminta5 }, idempotency_key: `riwayat-versi-lampiran-xg-step5-2026-12-28` }); done5 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done5 = true; break; } }
            }
          } catch {}
        }
        if (!done5 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal5, versi: targetVersi5, perubahan: targetPerubahan5, peminta: targetPeminta5 }, idempotency_key: `riwayat-versi-lampiran-xg-step5-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 6 (satu entri saja, idempotent).
      try {
        const targetTanggal6 = '28/12/2026';
        const targetVersi6 = 'Lampiran X.g Step 6 - Unduh Excel Rekap';
        const targetPerubahan6 = 'Tambah tombol Unduh Excel Rekap sesuai filter + ringkasan di Lampiran X.g, hanya baca dan unduh, belum ada jurnal / posting';
        const targetPeminta6 = 'Pengawas Keuangan';
        const candidates6 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done6 = false;
        for (const coll of candidates6) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal6 && String(v.versi || v.namaVersi || '') === targetVersi6; });
            if (dup) { done6 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal6, versi: targetVersi6, perubahan: targetPerubahan6, peminta: targetPeminta6 }, idempotency_key: `riwayat-versi-lampiran-xg-step6-2026-12-28` }); done6 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done6 = true; break; } }
            }
          } catch {}
        }
        if (!done6 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal6, versi: targetVersi6, perubahan: targetPerubahan6, peminta: targetPeminta6 }, idempotency_key: `riwayat-versi-lampiran-xg-step6-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 7 (satu entri saja, idempotent).
      try {
        const targetTanggal7 = '28/12/2026';
        const targetVersi7 = 'Lampiran X.g Step 7 - Rekap per Penerima dan per Bulan';
        const targetPerubahan7 = 'Tambah Rekap per Penerima + Rekap per Bulan sesuai filter di Lampiran X.g, hanya baca data, belum ada jurnal / posting';
        const targetPeminta7 = 'Pengawas Keuangan';
        const candidates7 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done7 = false;
        for (const coll of candidates7) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal7 && String(v.versi || v.namaVersi || '') === targetVersi7; });
            if (dup) { done7 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal7, versi: targetVersi7, perubahan: targetPerubahan7, peminta: targetPeminta7 }, idempotency_key: `riwayat-versi-lampiran-xg-step7-2026-12-28` }); done7 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done7 = true; break; } }
            }
          } catch {}
        }
        if (!done7 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal7, versi: targetVersi7, perubahan: targetPerubahan7, peminta: targetPeminta7 }, idempotency_key: `riwayat-versi-lampiran-xg-step7-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 8 (satu entri saja, idempotent).
      try {
        const targetTanggal8 = '28/12/2026';
        const targetVersi8 = 'Lampiran X.g Step 8 - Cek Silang ke SPTJM';
        const targetPerubahan8 = 'Tambah Cek Silang baca saja Total X.g Disetujui vs Total Penerimaan SPTJM + Selisih sesuai filter di Lampiran X.g, hanya pembanding, belum ada jurnal / posting';
        const targetPeminta8 = 'Pengawas Keuangan';
        const candidates8 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done8 = false;
        for (const coll of candidates8) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal8 && String(v.versi || v.namaVersi || '') === targetVersi8; });
            if (dup) { done8 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal8, versi: targetVersi8, perubahan: targetPerubahan8, peminta: targetPeminta8 }, idempotency_key: `riwayat-versi-lampiran-xg-step8-2026-12-28` }); done8 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done8 = true; break; } }
            }
          } catch {}
        }
        if (!done8 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal8, versi: targetVersi8, perubahan: targetPerubahan8, peminta: targetPeminta8 }, idempotency_key: `riwayat-versi-lampiran-xg-step8-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 9 (satu entri saja, idempotent).
      try {
        const targetTanggal9 = '28/12/2026';
        const targetVersi9 = 'Lampiran X.g Step 9 - Unduh per Kuitansi';
        const targetPerubahan9 = 'Tambah tombol Unduh per baris di Lampiran X.g untuk unduh satu kuitansi lengkap sesuai pratinjau, hanya baca dan unduh, belum ada jurnal / posting';
        const targetPeminta9 = 'Pengawas Keuangan';
        const candidates9 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done9 = false;
        for (const coll of candidates9) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal9 && String(v.versi || v.namaVersi || '') === targetVersi9; });
            if (dup) { done9 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal9, versi: targetVersi9, perubahan: targetPerubahan9, peminta: targetPeminta9 }, idempotency_key: `riwayat-versi-lampiran-xg-step9-2026-12-28` }); done9 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done9 = true; break; } }
            }
          } catch {}
        }
        if (!done9 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal9, versi: targetVersi9, perubahan: targetPerubahan9, peminta: targetPeminta9 }, idempotency_key: `riwayat-versi-lampiran-xg-step9-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 10 (satu entri saja, idempotent).
      try {
        const targetTanggal10 = '28/12/2026';
        const targetVersi10 = 'Lampiran X.g Step 10 - Cek Terbilang dan Checklist Kelengkapan';
        const targetPerubahan10 = 'Tambah cek Terbilang vs Angka + checklist kelengkapan 6 item di Lampiran X.g sebagai peringatan saja, tidak memblokir Setujui, belum ada jurnal / posting';
        const targetPeminta10 = 'Pengawas Keuangan';
        const candidates10 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done10 = false;
        for (const coll of candidates10) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal10 && String(v.versi || v.namaVersi || '') === targetVersi10; });
            if (dup) { done10 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal10, versi: targetVersi10, perubahan: targetPerubahan10, peminta: targetPeminta10 }, idempotency_key: `riwayat-versi-lampiran-xg-step10-2026-12-28` }); done10 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done10 = true; break; } }
            }
          } catch {}
        }
        if (!done10 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal10, versi: targetVersi10, perubahan: targetPerubahan10, peminta: targetPeminta10 }, idempotency_key: `riwayat-versi-lampiran-xg-step10-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 11 (satu entri saja, idempotent).
      try {
        const targetTanggal11 = '28/12/2026';
        const targetVersi11 = 'Lampiran X.g Step 11 - Lembar Pengesahan Rekap';
        const targetPerubahan11 = 'Tambah Lembar Pengesahan Rekap Lampiran X.g di layar + di Excel Rekap, hanya tampil, belum ada jurnal / posting';
        const targetPeminta11 = 'Pengawas Keuangan';
        const candidates11 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done11 = false;
        for (const coll of candidates11) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal11 && String(v.versi || v.namaVersi || '') === targetVersi11; });
            if (dup) { done11 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal11, versi: targetVersi11, perubahan: targetPerubahan11, peminta: targetPeminta11 }, idempotency_key: `riwayat-versi-lampiran-xg-step11-2026-12-28` }); done11 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done11 = true; break; } }
            }
          } catch {}
        }
        if (!done11 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal11, versi: targetVersi11, perubahan: targetPerubahan11, peminta: targetPeminta11 }, idempotency_key: `riwayat-versi-lampiran-xg-step11-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 12 (satu entri saja, idempotent).
      try {
        const targetTanggal12 = '28/12/2026';
        const targetVersi12 = 'Lampiran X.g Step 12 - Penyelarasan Format PDF Asli';
        const targetPerubahan12 = 'Selaraskan pratinjau + form + Excel per Kuitansi ke PDF Lampiran X.g asli: tambah ID SPPG, Dana Sisa dipisah No. + Rp, lengkapi label Yang Menyerahkan / Yang Menerima / Mengetahui, tanpa hapus data lama, belum ada jurnal / posting';
        const targetPeminta12 = 'Pengawas Keuangan';
        const candidates12 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done12 = false;
        for (const coll of candidates12) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal12 && String(v.versi || v.namaVersi || '') === targetVersi12; });
            if (dup) { done12 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal12, versi: targetVersi12, perubahan: targetPerubahan12, peminta: targetPeminta12 }, idempotency_key: `riwayat-versi-lampiran-xg-step12-2026-12-28` }); done12 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done12 = true; break; } }
            }
          } catch {}
        }
        if (!done12 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal12, versi: targetVersi12, perubahan: targetPerubahan12, peminta: targetPeminta12 }, idempotency_key: `riwayat-versi-lampiran-xg-step12-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 13 (satu entri saja, idempotent).
      try {
        const targetTanggal13 = '28/12/2026';
        const targetVersi13 = 'Lampiran X.g Step 13 - Rekap per ID SPPG';
        const targetPerubahan13 = 'Tambah Rekap per ID SPPG di layar + di Excel Rekap, ikut filter, draf tanpa ID masuk kelompok Tanpa ID, hanya tampil, belum ada jurnal / posting';
        const targetPeminta13 = 'Pengawas Keuangan';
        const candidates13 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done13 = false;
        for (const coll of candidates13) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal13 && String(v.versi || v.namaVersi || '') === targetVersi13; });
            if (dup) { done13 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal13, versi: targetVersi13, perubahan: targetPerubahan13, peminta: targetPeminta13 }, idempotency_key: `riwayat-versi-lampiran-xg-step13-2026-12-28` }); done13 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done13 = true; break; } }
            }
          } catch {}
        }
        if (!done13 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal13, versi: targetVersi13, perubahan: targetPerubahan13, peminta: targetPeminta13 }, idempotency_key: `riwayat-versi-lampiran-xg-step13-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 14 (satu entri saja, idempotent).
      try {
        const targetTanggal14 = '28/12/2026';
        const targetVersi14 = 'Lampiran X.g Step 14 - Filter Status + ID SPPG';
        const targetPerubahan14 = 'Tambah filter Status + filter ID SPPG + tombol Reset Filter, berlaku ke daftar, ringkasan, rekap, cek silang, pengesahan, dan Excel Rekap, hanya menyaring tampil, belum ada jurnal / posting';
        const targetPeminta14 = 'Pengawas Keuangan';
        const candidates14 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done14 = false;
        for (const coll of candidates14) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal14 && String(v.versi || v.namaVersi || '') === targetVersi14; });
            if (dup) { done14 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal14, versi: targetVersi14, perubahan: targetPerubahan14, peminta: targetPeminta14 }, idempotency_key: `riwayat-versi-lampiran-xg-step14-2026-12-28` }); done14 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done14 = true; break; } }
            }
          } catch {}
        }
        if (!done14 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal14, versi: targetVersi14, perubahan: targetPerubahan14, peminta: targetPeminta14 }, idempotency_key: `riwayat-versi-lampiran-xg-step14-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 15 (satu entri saja, idempotent).
      try {
        const targetTanggal15 = '28/12/2026';
        const targetVersi15 = 'Lampiran X.g Step 15 - Unduh Word per Kuitansi';
        const targetPerubahan15 = 'Tambah Unduh Word per Kuitansi 1 dokumen, isi sama persis dengan pratinjau Step 12, hanya ekspor, belum ada jurnal / posting';
        const targetPeminta15 = 'Pengawas Keuangan';
        const candidates15 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done15 = false;
        for (const coll of candidates15) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal15 && String(v.versi || v.namaVersi || '') === targetVersi15; });
            if (dup) { done15 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal15, versi: targetVersi15, perubahan: targetPerubahan15, peminta: targetPeminta15 }, idempotency_key: `riwayat-versi-lampiran-xg-step15-2026-12-28` }); done15 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done15 = true; break; } }
            }
          } catch {}
        }
        if (!done15 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal15, versi: targetVersi15, perubahan: targetPerubahan15, peminta: targetPeminta15 }, idempotency_key: `riwayat-versi-lampiran-xg-step15-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 16 (satu entri saja, idempotent).
      try {
        const targetTanggal16 = '28/12/2026';
        const targetVersi16 = 'Lampiran X.g Step 16 - Riwayat per Dokumen';
        const targetPerubahan16 = 'Tambah panel Riwayat Dokumen Ini dari Log Aktivitas yang sudah ada, tampil per 1 kuitansi yang dipilih, hanya baca, belum ada jurnal / posting';
        const targetPeminta16 = 'Pengawas Keuangan';
        const candidates16 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done16 = false;
        for (const coll of candidates16) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal16 && String(v.versi || v.namaVersi || '') === targetVersi16; });
            if (dup) { done16 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal16, versi: targetVersi16, perubahan: targetPerubahan16, peminta: targetPeminta16 }, idempotency_key: `riwayat-versi-lampiran-xg-step16-2026-12-28` }); done16 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done16 = true; break; } }
            }
          } catch {}
        }
        if (!done16 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal16, versi: targetVersi16, perubahan: targetPerubahan16, peminta: targetPeminta16 }, idempotency_key: `riwayat-versi-lampiran-xg-step16-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 17 (satu entri saja, idempotent).
      try {
        const targetTanggal17 = '28/12/2026';
        const targetVersi17 = 'Lampiran X.g Step 17 - Cek Silang vs BKU Dana Masuk';
        const targetPerubahan17 = 'Tambah panel Cek Silang X.g Disetujui vs Total Dana Masuk Operasional BKU pada filter tanggal yang sama, hanya baca untuk cek manual audit, belum ada jurnal / posting';
        const targetPeminta17 = 'Pengawas Keuangan';
        const candidates17 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done17 = false;
        for (const coll of candidates17) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal17 && String(v.versi || v.namaVersi || '') === targetVersi17; });
            if (dup) { done17 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal17, versi: targetVersi17, perubahan: targetPerubahan17, peminta: targetPeminta17 }, idempotency_key: `riwayat-versi-lampiran-xg-step17-2026-12-28` }); done17 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done17 = true; break; } }
            }
          } catch {}
        }
        if (!done17 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal17, versi: targetVersi17, perubahan: targetPerubahan17, peminta: targetPeminta17 }, idempotency_key: `riwayat-versi-lampiran-xg-step17-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 18 (satu entri saja, idempotent).
      try {
        const targetTanggal18 = '28/12/2026';
        const targetVersi18 = 'Lampiran X.g Step 18 - Peringatan Dana Sisa vs Uang Sebesar';
        const targetPerubahan18 = 'Tambah peringatan Dana Sisa Rp > Uang Sebesar Rp di form dan checklist, hanya peringatan tidak blokir, belum ada jurnal / posting';
        const targetPeminta18 = 'Pengawas Keuangan';
        const candidates18 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done18 = false;
        for (const coll of candidates18) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal18 && String(v.versi || v.namaVersi || '') === targetVersi18; });
            if (dup) { done18 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal18, versi: targetVersi18, perubahan: targetPerubahan18, peminta: targetPeminta18 }, idempotency_key: `riwayat-versi-lampiran-xg-step18-2026-12-28` }); done18 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done18 = true; break; } }
            }
          } catch {}
        }
        if (!done18 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal18, versi: targetVersi18, perubahan: targetPerubahan18, peminta: targetPeminta18 }, idempotency_key: `riwayat-versi-lampiran-xg-step18-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 19 (satu entri saja, idempotent).
      try {
        const targetTanggal19 = '28/12/2026';
        const targetVersi19 = 'Lampiran X.g Step 19 - Export Rekap ke Excel';
        const targetPerubahan19 = 'Tambah tombol Export Rekap ke Excel di panel Rekap, isi ikut filter yang tampil plus baris Total, hanya export baca, belum ada jurnal / posting';
        const targetPeminta19 = 'Pengawas Keuangan';
        const candidates19 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done19 = false;
        for (const coll of candidates19) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal19 && String(v.versi || v.namaVersi || '') === targetVersi19; });
            if (dup) { done19 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal19, versi: targetVersi19, perubahan: targetPerubahan19, peminta: targetPeminta19 }, idempotency_key: `riwayat-versi-lampiran-xg-step19-2026-12-28` }); done19 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done19 = true; break; } }
            }
          } catch {}
        }
        if (!done19 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal19, versi: targetVersi19, perubahan: targetPerubahan19, peminta: targetPeminta19 }, idempotency_key: `riwayat-versi-lampiran-xg-step19-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 20 (satu entri saja, idempotent).
      try {
        const targetTanggal20 = '28/12/2026';
        const targetVersi20 = 'Lampiran X.g Step 20 - Ringkasan Status X.g';
        const targetPerubahan20 = 'Tambah panel Ringkasan Status Draf / Disetujui / Dibatalkan + Total Uang Sebesar Disetujui di atas Rekap, ikut filter tanggal / kata kunci / ID SPPG, hanya hitungan baca, belum ada jurnal / posting';
        const targetPeminta20 = 'Pengawas Keuangan';
        const candidates20 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done20 = false;
        for (const coll of candidates20) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal20 && String(v.versi || v.namaVersi || '') === targetVersi20; });
            if (dup) { done20 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal20, versi: targetVersi20, perubahan: targetPerubahan20, peminta: targetPeminta20 }, idempotency_key: `riwayat-versi-lampiran-xg-step20-2026-12-28` }); done20 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done20 = true; break; } }
            }
          } catch {}
        }
        if (!done20 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal20, versi: targetVersi20, perubahan: targetPerubahan20, peminta: targetPeminta20 }, idempotency_key: `riwayat-versi-lampiran-xg-step20-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 21 (satu entri saja, idempotent).
      try {
        const targetTanggal21 = '28/12/2026';
        const targetVersi21 = 'Lampiran X.g Step 21 - Link Scan Kuitansi';
        const targetPerubahan21 = 'Tambah field opsional Link Scan Kuitansi (Google Drive) di form + kolom Scan di Rekap, boleh kosong, tidak blokir simpan / setujui, tidak tampil di pratinjau / Excel / Word resmi, belum ada jurnal / posting';
        const targetPeminta21 = 'Pengawas Keuangan';
        const candidates21 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done21 = false;
        for (const coll of candidates21) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal21 && String(v.versi || v.namaVersi || '') === targetVersi21; });
            if (dup) { done21 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal21, versi: targetVersi21, perubahan: targetPerubahan21, peminta: targetPeminta21 }, idempotency_key: `riwayat-versi-lampiran-xg-step21-2026-12-28` }); done21 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done21 = true; break; } }
            }
          } catch {}
        }
        if (!done21 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal21, versi: targetVersi21, perubahan: targetPerubahan21, peminta: targetPeminta21 }, idempotency_key: `riwayat-versi-lampiran-xg-step21-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 22 (satu entri saja, idempotent).
      try {
        const targetTanggal22 = '28/12/2026';
        const targetVersi22 = 'Lampiran X.g Step 22 - Filter Scan';
        const targetPerubahan22 = 'Tambah filter Scan Semua / Ada Scan / Belum Ada Scan di Rekap, Ringkasan dan Excel Rekap ikut filter Scan, hanya filter baca, belum ada jurnal / posting';
        const targetPeminta22 = 'Pengawas Keuangan';
        const candidates22 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done22 = false;
        for (const coll of candidates22) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal22 && String(v.versi || v.namaVersi || '') === targetVersi22; });
            if (dup) { done22 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal22, versi: targetVersi22, perubahan: targetPerubahan22, peminta: targetPeminta22 }, idempotency_key: `riwayat-versi-lampiran-xg-step22-2026-12-28` }); done22 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done22 = true; break; } }
            }
          } catch {}
        }
        if (!done22 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal22, versi: targetVersi22, perubahan: targetPerubahan22, peminta: targetPeminta22 }, idempotency_key: `riwayat-versi-lampiran-xg-step22-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 23 (satu entri saja, idempotent).
      try {
        const targetTanggal23 = '28/12/2026';
        const targetVersi23 = 'Lampiran X.g Step 23 - Ringkasan Scan';
        const targetPerubahan23 = 'Tambah Ringkasan Scan Semua / Ada Scan / Belum Ada Scan (jumlah + total nominal), klik kotak set Filter Scan, hanya baca, belum ada jurnal / posting';
        const targetPeminta23 = 'Pengawas Keuangan';
        const candidates23 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done23 = false;
        for (const coll of candidates23) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal23 && String(v.versi || v.namaVersi || '') === targetVersi23; });
            if (dup) { done23 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal23, versi: targetVersi23, perubahan: targetPerubahan23, peminta: targetPeminta23 }, idempotency_key: `riwayat-versi-lampiran-xg-step23-2026-12-28` }); done23 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done23 = true; break; } }
            }
          } catch {}
        }
        if (!done23 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal23, versi: targetVersi23, perubahan: targetPerubahan23, peminta: targetPeminta23 }, idempotency_key: `riwayat-versi-lampiran-xg-step23-2026-12-28` }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 24 (satu entri saja, idempotent).
      try {
        const targetTanggal24 = '28/12/2026';
        const targetVersi24 = 'Lampiran X.g Step 24 - Urutkan Rekap';
        const targetPerubahan24 = 'Tambah Urutkan Rekap Tanggal Terbaru / Terlama, Nominal Terbesar / Terkecil, Nama A-Z / Z-A, hanya urutan tampil, tidak ubah data dan total, belum ada jurnal / posting';
        const targetPeminta24 = 'Pengawas Keuangan';
        const candidates24 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done24 = false;
        for (const coll of candidates24) {
          try {
            const existing = await fetchAll(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal24 && String(v.versi || v.namaVersi || '') === targetVersi24; });
            if (dup) { done24 = true; break; }
            if (existing.length > 0) {
              try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal24, versi: targetVersi24, perubahan: targetPerubahan24, peminta: targetPeminta24 }, idempotency_key: `riwayat-versi-lampiran-xg-step24-2026-12-28` }); done24 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done24 = true; break; } }
            }
          } catch {}
        }
        if (!done24 && aktif) { try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal24, versi: targetVersi24, perubahan: targetPerubahan24, peminta: targetPeminta24 }, idempotency_key: `riwayat-versi-lampiran-xg-step24-2026-12-28` }); } catch {} }
      } catch {}
    })();
    void muatDraf();
    void muatLockedMonths();
    return () => { aktif = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mulaiEdit = (rec: any) => {
    const v = rec?.value || {};
    if (isDisetujui(v)) { setFormError('Kuitansi yang sudah disetujui / terkunci tidak bisa diedit.'); setMsg(''); return; }
    setEditingId(String(rec.id));
    setPreviewId(null);
    setHapusId(null);
    setFormError(''); setMsg('');
    setForm({
      nomor: String(v.nomor || ''),
      sudahTerimaDari: String(v.sudahTerimaDari || ''),
      uangSebesar: String(v.uangSebesar || ''),
      rp: fmtRibuan(String(v.rp ?? '')),
      namaSppg: String(v.namaSppg || ''),
      idSppg: String(v.idSppg || ''),
      danaSisaNo: danaSisaNoOf(v),
      danaSisaRp: fmtRibuan(String(danaSisaRpOf(v) || '0')),
      namaKota: String(v.namaKota || ''),
      tanggal: String(v.tanggal || ''),
      penyerahNama: String(v.penyerahNama || ''),
      penerimaNama: String(v.penerimaNama || ''),
      mengetahuiNama: String(v.mengetahuiNama || ''),
      linkScanKuitansi: linkScanKuitansiOf(v),
    });
  };

  const batalEdit = () => {
    setEditingId(null);
    setForm(FORM_KOSONG);
    setFormError('');
  };

  const simpanDraf = async () => {
    if (saving) return;
    setFormError(''); setMsg('');
    if (editingId) {
      const sedangDiedit = drafList.find((r: any) => String(r.id) === String(editingId));
      if (sedangDiedit && isDisetujui(sedangDiedit.value || {})) { setFormError('Kuitansi yang sudah disetujui / terkunci tidak bisa diedit.'); return; }
    }
    const nomor = form.nomor.trim();
    const sudahTerimaDari = form.sudahTerimaDari.trim();
    const uangSebesar = form.uangSebesar.trim();
    const rp = angkaOf(form.rp);
    if (!nomor) { setFormError('Nomor wajib diisi.'); return; }
    if (!sudahTerimaDari) { setFormError('Sudah Terima Dari wajib diisi.'); return; }
    if (!uangSebesar) { setFormError('Uang Sebesar / Terbilang wajib diisi.'); return; }
    if (!(rp > 0)) { setFormError('Rp wajib diisi dan harus lebih dari 0.'); return; }
    const value = {
      nomor,
      sudahTerimaDari,
      uangSebesar,
      rp,
      namaSppg: form.namaSppg.trim(),
      idSppg: form.idSppg.trim(),
      danaSisaNo: form.danaSisaNo.trim(),
      danaSisaRp: angkaOf(form.danaSisaRp),
      namaKota: form.namaKota.trim(),
      tanggal: String(form.tanggal || ''),
      penyerahNama: form.penyerahNama.trim(),
      penerimaNama: form.penerimaNama.trim(),
      mengetahuiNama: form.mengetahuiNama.trim(),
      linkScanKuitansi: String(form.linkScanKuitansi || '').trim(),
      status: 'Draf',
    };
    setSaving(true);
    try {
      if (editingId) {
        const lama = drafList.find((r: any) => String(r.id) === String(editingId));
        await api('records.replace', { collection: XG_DRAF_COLLECTION, id: editingId, value: { ...(lama?.value || {}), ...value, status: 'Draf' } });
        setMsg('Draf diperbarui.');
      } else {
        await api('records.create', { collection: XG_DRAF_COLLECTION, value, idempotency_key: `xg-draf-${Date.now()}-${nomor.replace(/[^A-Za-z0-9]+/g, '-')}` });
        setMsg('Draf tersimpan.');
      }
      const idBaru = editingId;
      setEditingId(null);
      setForm(FORM_KOSONG);
      await muatDraf();
      if (idBaru) setPreviewId(idBaru);
    } catch (e: any) { setFormError(e?.message || 'Gagal menyimpan draf'); }
    finally { setSaving(false); }
  };

  const konfirmasiHapus = async () => {
    const rec = drafList.find((r: any) => String(r.id) === String(hapusId));
    if (!rec) return;
    if (isDisetujui(rec.value || {})) { setError('Kuitansi yang sudah disetujui / terkunci tidak bisa dihapus.'); setHapusId(null); return; }
    setHapusSaving(true);
    try {
      await api('records.delete', { collection: XG_DRAF_COLLECTION, id: rec.id });
      if (previewId === String(rec.id)) setPreviewId(null);
      if (editingId === String(rec.id)) { setEditingId(null); setForm(FORM_KOSONG); }
      setHapusId(null);
      await muatDraf();
      setMsg('Draf dihapus.');
    } catch (e: any) { setError(e?.message || 'Gagal menghapus draf'); }
    finally { setHapusSaving(false); }
  };

  const konfirmasiSetujui = async () => {
    const rec = drafList.find((r: any) => String(r.id) === String(setujuiId));
    if (!rec) return;
    const v = rec.value || {};
    setSetujuiError(''); setMsg('');
    const nomor = String(v.nomor || '').trim();
    if (!nomor) { setSetujuiError('Nomor tidak boleh kosong.'); return; }
    if (!String(v.sudahTerimaDari || '').trim()) { setSetujuiError('Sudah Terima Dari wajib diisi.'); return; }
    if (!String(v.uangSebesar || '').trim()) { setSetujuiError('Uang Sebesar / Terbilang wajib diisi.'); return; }
    if (!(angkaOf(v.rp) > 0)) { setSetujuiError('Rp wajib diisi dan harus lebih dari 0.'); return; }
    if (!String(v.tanggal || '').trim()) { setSetujuiError('Tanggal wajib diisi.'); return; }
    if (!String(v.namaKota || '').trim()) { setSetujuiError('Nama Kota wajib diisi.'); return; }
    const duplikat = drafList.some((r: any) => String(r.id) !== String(rec.id) && String(r.value?.nomor || '').trim().toLowerCase() === nomor.toLowerCase());
    if (duplikat) { setSetujuiError('Nomor sudah dipakai, ganti Nomor lain.'); return; }
    if (isDisetujui(v)) { setSetujuiError('Kuitansi ini sudah disetujui / terkunci.'); return; }
    setSetujuiSaving(true);
    try {
      await api('records.replace', { collection: XG_DRAF_COLLECTION, id: rec.id, value: { ...v, status: 'Disetujui / Terkunci', tanggalSetujui: todayISO } });
      let logError = '';
      try {
        const now = new Date();
        const waktu = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        await api('records.create', { collection: 'sppg_log_aktivitas', value: { tanggal: todayISO, waktu, aksi: `Lampiran X.g disetujui - Nomor ${nomor}`, nama: String(v.penerimaNama || '').trim(), jabatan: 'Pengawas Keuangan', noDokumen: nomor, noBukti: nomor, dokumen: 'Lampiran X.g Format Kuitansi Bukti Tanda Terima', jenisDokumen: 'Lampiran X.g Format Kuitansi Bukti Tanda Terima', status: 'Disetujui / Terkunci', docKey: `lampiran-xg-${String(rec.id)}`, tanggalSetujui: todayISO }, idempotency_key: `log-xg-disetujui-${String(rec.id)}-${todayISO}` });
      } catch (e: any) { if (!String(e?.message || '').includes('idempotency key reused')) logError = e?.message || 'Gagal mencatat Log Aktivitas'; }
      if (editingId === String(rec.id)) { setEditingId(null); setForm(FORM_KOSONG); }
      setSetujuiId(null);
      await muatDraf();
      if (logError) setSetujuiError(`Kuitansi disetujui, tetapi Log Aktivitas gagal tersimpan: ${logError}`);
      else setMsg('Kuitansi disetujui dan terkunci.');
    } catch (e: any) { setSetujuiError(e?.message || 'Gagal menyetujui kuitansi'); }
    finally { setSetujuiSaving(false); }
  };

  const konfirmasiBatalkanPersetujuan = async () => {
    const rec = drafList.find((r: any) => String(r.id) === String(batalSetujuiId));
    if (!rec) return;
    const v = rec.value || {};
    setBatalError(''); setMsg(''); setError('');
    const alasan = String(batalAlasan || '').trim();
    if (!alasan) { setBatalError('Alasan pembatalan wajib diisi.'); return; }
    if (!isDisetujui(v)) { setBatalError('Kuitansi ini belum disetujui / terkunci.'); return; }
    const locked = await muatLockedMonths().catch(() => lockedMonths);
    const bulanKuitansi = (() => { const s = String(v.tanggal || '').trim(); const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s); if (m) return `${m[3]}-${m[2]}`; return s.slice(0, 7); })();
    if (bulanKuitansi && locked.includes(bulanKuitansi)) { setBatalError('Periode sudah dikunci, pembatalan tidak bisa dilakukan.'); return; }
    setBatalSaving(true);
    try {
      const nomor = String(v.nomor || '').trim();
      await api('records.replace', { collection: XG_DRAF_COLLECTION, id: rec.id, value: { ...v, status: 'Draf', tanggalSetujui: '', alasanPembatalanTerakhir: alasan, tanggalBatal: todayISO } });
      let logError = '';
      try {
        const now = new Date();
        const waktu = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        await api('records.create', { collection: 'sppg_log_aktivitas', value: { tanggal: todayISO, waktu, aksi: `Lampiran X.g dibatalkan persetujuannya - Nomor ${nomor} - Alasan: ${alasan}`, nama: String(v.penerimaNama || '').trim(), jabatan: 'Pengawas Keuangan', noDokumen: nomor, noBukti: nomor, dokumen: 'Lampiran X.g Format Kuitansi Bukti Tanda Terima', jenisDokumen: 'Lampiran X.g Format Kuitansi Bukti Tanda Terima', status: 'Draf', docKey: `lampiran-xg-${String(rec.id)}`, tanggalBatal: todayISO, alasanPembatalanTerakhir: alasan }, idempotency_key: `log-xg-batal-setujui-${String(rec.id)}-${todayISO}-${waktu.replace(/[^0-9]/g, '')}` });
      } catch (e: any) { if (!String(e?.message || '').includes('idempotency key reused')) logError = e?.message || 'Gagal mencatat Log Aktivitas'; }
      setBatalSetujuiId(null); setBatalAlasan('');
      await muatDraf();
      if (logError) setError(`Persetujuan dibatalkan, tetapi Log Aktivitas gagal tersimpan: ${logError}`);
      else setMsg('Persetujuan dibatalkan, status kembali jadi Draf.');
    } catch (e: any) { setBatalError(e?.message || 'Gagal membatalkan persetujuan'); }
    finally { setBatalSaving(false); }
  };

  // Step 5 — normalisasi tanggal kuitansi (yyyy-mm-dd atau dd/mm/yyyy) untuk filter.
  const tanggalIsoOf = (raw: any) => {
    const s = String(raw || '').trim();
    const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    return '';
  };
  const terapkanFilter = () => {
    if (fAwal && fAkhir && fAkhir < fAwal) { setFilterError('Tanggal Akhir tidak boleh lebih kecil dari Tanggal Awal'); return; }
    setFilterError('');
    setAAwal(fAwal); setAAkhir(fAkhir); setACari(fCari);
  };
  const resetFilter = () => {
    setFAwal(''); setFAkhir(''); setFCari('');
    setAAwal(''); setAAkhir(''); setACari('');
    setFilterStatus('Semua Status');
    setFilterIdSppg('Semua ID SPPG');
    setFilterScan('Semua Scan');
    setFilterError('');
  };
  // Step 14 — daftar ID SPPG dari draf yang ada (urut abjad), untuk dropdown filter.
  const daftarIdSppg = [...new Set(drafList.map((r: any) => idSppgOf(r.value || {})).filter(Boolean))].sort((a: string, b: string) => a.localeCompare(b));
  const labelFilterId = filterIdSppg === '__tanpa_id__' ? 'Tanpa ID' : filterIdSppg;
  // Filter hanya mengubah tampilan daftar; tidak mengubah data / status.
  // Step 14 — filter Status + ID SPPG berlaku ke daftar, ringkasan, rekap,
  // cek silang, pengesahan, dan Excel Rekap lewat drafTampil yang sama.
  const drafTampil = drafList.filter((r: any) => {
    const v = r.value || {};
    if (filterStatus === 'Draf' && (isDisetujui(v) || isDibatalkanXg(v))) return false;
    if (filterStatus === 'Disetujui' && !isDisetujui(v)) return false;
    if (filterStatus === 'Dibatalkan' && !isDibatalkanXg(v)) return false;
    if (filterIdSppg === '__tanpa_id__') { if (idSppgOf(v)) return false; }
    else if (filterIdSppg !== 'Semua ID SPPG') { if (idSppgOf(v).toLowerCase() !== String(filterIdSppg).trim().toLowerCase()) return false; }
    // Step 22 — Filter Scan: Ada Scan = Link Scan terisi dan diawali http/https; Belum Ada Scan = kosong / tidak diawali http/https (data lama tanpa Link Scan = Belum Ada Scan).
    if (filterScan === 'Ada Scan' && !linkScanKuitansiValidOf(linkScanKuitansiOf(v))) return false;
    if (filterScan === 'Belum Ada Scan' && linkScanKuitansiValidOf(linkScanKuitansiOf(v))) return false;
    const t = tanggalIsoOf(v.tanggal);
    if (aAwal && (!t || t < aAwal)) return false;
    if (aAkhir && (!t || t > aAkhir)) return false;
    const q = String(aCari || '').trim().toLowerCase();
    if (q) {
      const hay = `${String(v.nomor || '')} ${String(v.sudahTerimaDari || '')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  // Step 24 — Urutkan Rekap: hanya urutan baris tabel di layar setelah semua filter aktif.
  // Tidak mengubah data tersimpan, tidak mengubah urutan pratinjau / Excel / Word per
  // kuitansi dan Excel Rekap (tetap pakai drafTampil). Ringkasan Status Step 20 dan
  // Ringkasan Scan Step 23 tidak ikut urutan — jumlah dan total nominal tetap sama.
  const drafTampilTerurut = [...drafTampil].sort((ra: any, rb: any) => {
    const va = ra.value || {}; const vb = rb.value || {};
    const tglA = tanggalIsoOf(va.tanggal); const tglB = tanggalIsoOf(vb.tanggal);
    const noA = String(va.nomor || ''); const noB = String(vb.nomor || '');
    const bandingNo = noA.localeCompare(noB);
    const bandingTgl = (dir: number) => { if (tglA && tglB) { const c = tglA.localeCompare(tglB); if (c !== 0) return c * dir; return bandingNo; } if (tglA && !tglB) return -1; if (!tglA && tglB) return 1; return bandingNo; };
    if (urutRekap === 'Tanggal Terlama') return bandingTgl(1);
    if (urutRekap === 'Nominal Terbesar') { const c = angkaOf(vb.rp) - angkaOf(va.rp); if (c !== 0) return c; return bandingTgl(-1); }
    if (urutRekap === 'Nominal Terkecil') { const c = angkaOf(va.rp) - angkaOf(vb.rp); if (c !== 0) return c; return bandingTgl(-1); }
    if (urutRekap === 'Nama Penerima A-Z' || urutRekap === 'Nama Penerima Z-A') { const nA = String(va.sudahTerimaDari || '').trim().toLowerCase(); const nB = String(vb.sudahTerimaDari || '').trim().toLowerCase(); const c = nA.localeCompare(nB); if (c !== 0) return urutRekap === 'Nama Penerima A-Z' ? c : -c; return bandingTgl(-1); }
    return bandingTgl(-1);
  });
  // Step 5 — Ringkasan dihitung hanya dari daftar yang sudah terfilter.
  const ringkasDari = (rows: any[]) => ({ jumlah: rows.length, rp: rows.reduce((a: number, r: any) => a + angkaOf((r.value || {}).rp), 0) });
  const ringkasDraf = ringkasDari(drafTampil.filter((r: any) => !isDisetujui(r.value || {})));
  const ringkasDisetujui = ringkasDari(drafTampil.filter((r: any) => isDisetujui(r.value || {})));
  const ringkasSemua = ringkasDari(drafTampil);
  // Step 20 — Ringkasan Status X.g: hanya baca, tidak mengubah data, tidak blokir, tidak posting.
  // Ikut filter Tanggal Awal / Tanggal Akhir, kata kunci, dan ID SPPG yang sama dengan Rekap,
  // TAPI TIDAK ikut filter Status, supaya distribusi Draf / Disetujui / Dibatalkan tetap kelihatan.
  // Klasifikasi saling lepas seperti status di Export Rekap Step 19: Dibatalkan didahulukan
  // dari Draf, Disetujui terpisah. Filter kosong / tidak ada data -> 0 dan Rp 0.
  const drafRingkasanStatusXg = drafList.filter((r: any) => {
    const v = r.value || {};
    if (filterIdSppg === '__tanpa_id__') { if (idSppgOf(v)) return false; }
    else if (filterIdSppg !== 'Semua ID SPPG') { if (idSppgOf(v).toLowerCase() !== String(filterIdSppg).trim().toLowerCase()) return false; }
    // Step 22 — Ringkasan Status X.g ikut filter Scan (selain Tanggal, kata kunci, ID SPPG), tetap TIDAK ikut filter Status.
    if (filterScan === 'Ada Scan' && !linkScanKuitansiValidOf(linkScanKuitansiOf(v))) return false;
    if (filterScan === 'Belum Ada Scan' && linkScanKuitansiValidOf(linkScanKuitansiOf(v))) return false;
    const t = tanggalIsoOf(v.tanggal);
    if (aAwal && (!t || t < aAwal)) return false;
    if (aAkhir && (!t || t > aAkhir)) return false;
    const q = String(aCari || '').trim().toLowerCase();
    if (q) {
      const hay = `${String(v.nomor || '')} ${String(v.sudahTerimaDari || '')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const jumlahXgStatusDraf = drafRingkasanStatusXg.filter((r: any) => !isDisetujui(r.value || {}) && !isDibatalkanXg(r.value || {})).length;
  const jumlahXgStatusDisetujui = drafRingkasanStatusXg.filter((r: any) => isDisetujui(r.value || {})).length;
  const jumlahXgStatusDibatalkan = drafRingkasanStatusXg.filter((r: any) => isDibatalkanXg(r.value || {})).length;
  const totalXgStatusDisetujui = drafRingkasanStatusXg.filter((r: any) => isDisetujui(r.value || {})).reduce((a: number, r: any) => a + angkaOf((r.value || {}).rp), 0);
  // Step 23 — Ringkasan Scan: hanya baca, tidak mengubah data, tidak blokir, tidak posting.
  // Ikut filter Tanggal Awal / Tanggal Akhir, kata kunci, dan ID SPPG yang sama dengan
  // Ringkasan Status, TAPI TIDAK ikut filter Status dan TIDAK ikut filter Scan, supaya
  // perbandingan Semua vs Ada vs Belum dalam periode yang sama tetap kelihatan.
  // Definisi sama persis dengan Filter Scan Step 22: Ada = Link Scan terisi dan diawali
  // http / https; Belum = kosong / tidak diawali http / https (data lama tanpa Link Scan = Belum).
  const drafRingkasanScanXg = drafList.filter((r: any) => {
    const v = r.value || {};
    if (filterIdSppg === '__tanpa_id__') { if (idSppgOf(v)) return false; }
    else if (filterIdSppg !== 'Semua ID SPPG') { if (idSppgOf(v).toLowerCase() !== String(filterIdSppg).trim().toLowerCase()) return false; }
    const t = tanggalIsoOf(v.tanggal);
    if (aAwal && (!t || t < aAwal)) return false;
    if (aAkhir && (!t || t > aAkhir)) return false;
    const q = String(aCari || '').trim().toLowerCase();
    if (q) {
      const hay = `${String(v.nomor || '')} ${String(v.sudahTerimaDari || '')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const ringkasScanSemua = ringkasDari(drafRingkasanScanXg);
  const ringkasScanAda = ringkasDari(drafRingkasanScanXg.filter((r: any) => linkScanKuitansiValidOf(linkScanKuitansiOf(r.value || {}))));
  const ringkasScanBelum = ringkasDari(drafRingkasanScanXg.filter((r: any) => !linkScanKuitansiValidOf(linkScanKuitansiOf(r.value || {}))));
  // Step 7 — Rekap sesuai filter (hanya baca drafTampil, tidak mengubah data).
  const rekapPerPenerima = (() => { const map = new Map<string, { nama: string; jumlah: number; rp: number }>(); drafTampil.forEach((r: any) => { const raw = String((r.value || {}).sudahTerimaDari || '').trim(); const key = raw.toLowerCase(); const nama = raw || '-'; const cur = map.get(key) || { nama, jumlah: 0, rp: 0 }; cur.jumlah += 1; cur.rp += angkaOf((r.value || {}).rp); map.set(key, cur); }); return [...map.values()].sort((a, b) => b.rp - a.rp || a.nama.localeCompare(b.nama)); })();
  const rekapPerBulan = (() => { const map = new Map<string, { bulan: string; jumlah: number; rp: number }>(); drafTampil.forEach((r: any) => { const t = tanggalIsoOf((r.value || {}).tanggal); if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return; const bulan = t.slice(0, 7); const cur = map.get(bulan) || { bulan, jumlah: 0, rp: 0 }; cur.jumlah += 1; cur.rp += angkaOf((r.value || {}).rp); map.set(bulan, cur); }); return [...map.values()].sort((a, b) => a.bulan.localeCompare(b.bulan)); })();
  // Step 13 — Rekap per ID SPPG sesuai filter (hanya baca drafTampil, tidak mengubah data).
  // ID SPPG kosong / hanya spasi masuk kelompok "- / Tanpa ID", ikut urutan Total Disetujui.
  const rekapPerIdSppg = (() => { const map = new Map<string, { idSppg: string; jumlahDokumen: number; jumlahDisetujui: number; totalDisetujui: number; jumlahDraf: number; totalDraf: number }>(); drafTampil.forEach((r: any) => { const v = r.value || {}; const raw = String(v.idSppg || '').trim(); const key = raw ? raw.toLowerCase() : '__tanpa_id__'; const label = raw || '- / Tanpa ID'; const cur = map.get(key) || { idSppg: label, jumlahDokumen: 0, jumlahDisetujui: 0, totalDisetujui: 0, jumlahDraf: 0, totalDraf: 0 }; cur.jumlahDokumen += 1; if (isDisetujui(v)) { cur.jumlahDisetujui += 1; cur.totalDisetujui += angkaOf(v.rp); } else { cur.jumlahDraf += 1; cur.totalDraf += angkaOf(v.rp); } map.set(key, cur); }); return [...map.values()].sort((a, b) => b.totalDisetujui - a.totalDisetujui || b.totalDraf - a.totalDraf || a.idSppg.localeCompare(b.idSppg)); })();
  // Step 6 — Unduh Excel Rekap: persis daftar terfilter di layar, urutan sama.
  // Jika daftar terfilter kosong, tampilkan pesan dan jangan unduh file kosong.
  const unduhExcelRekap = () => {
    if (!drafTampil.length) { setExcelMsg('Tidak ada data sesuai filter'); return; }
    setExcelMsg('');
    const rows = drafTampil.map((r: any) => {
      const v = r.value || {};
      const disetujui = isDisetujui(v);
      const alasan = String(v.alasanPembatalanTerakhir || '').trim();
      return {
        nomor: String(v.nomor || '-'),
        tanggal: v.tanggal ? fmtDDMMYYYY(String(v.tanggal)) : '-',
        sudahTerimaDari: String(v.sudahTerimaDari || '-'),
        rp: angkaOf(v.rp),
        status: statusLabel(v),
        tanggalSetujui: disetujui && tanggalSetujuiOf(v) ? fmtDDMMYYYY(tanggalSetujuiOf(v)) : '-',
        pembatalanTerakhir: alasan ? `${v.tanggalBatal ? fmtDDMMYYYY(String(v.tanggalBatal)) : '-'} - ${alasan}` : '-',
      };
    });
    const namaFile = (aAwal && aAkhir) ? `Lampiran_Xg_Rekap_${aAwal}_sampai_${aAkhir}.xlsx` : 'Lampiran_Xg_Rekap_Semua.xlsx';
    unduhExcelRekapXg({ tanggalAwal: aAwal, tanggalAkhir: aAkhir, cari: aCari, status: filterStatus, idSppg: labelFilterId, ringkasDraf, ringkasDisetujui, ringkasSemua, rows, namaFile, rekapPerPenerima, rekapPerBulan, rekapPerIdSppg, pengesahan: { periode: (aAwal || aAkhir) ? `${aAwal ? fmtDDMMYYYY(aAwal) : '-'} sampai ${aAkhir ? fmtDDMMYYYY(aAkhir) : '-'}` : 'Seluruh data (filter tanggal kosong)', jumlahDisetujui: xgDisetujuiPeriode.length, totalDisetujui: totalXgDisetujui, tanggalPengesahan: aAkhir ? fmtDDMMYYYY(aAkhir) : '-', pengawasNama: namaPengesahanXg.pengawas, kepalaNama: namaPengesahanXg.kepala } });
  };
  // Step 19 — Export Rekap ke Excel: persis baris yang sedang tampil di
  // Rekap (drafTampil, sudah kena filter Tanggal Awal/Akhir, kata kunci,
  // Status, dan ID SPPG). Hanya baca dan unduh, tidak mengubah data.
  // Status di sini memakai label Draf / Disetujui / Dibatalkan.
  const exportRekapKeExcelStep19 = () => {
    if (!drafTampil.length) { setExcelMsg('Tidak ada data sesuai filter'); return; }
    setExcelMsg('');
    const rows = drafTampil.map((r: any, i: number) => {
      const v = r.value || {};
      const status = isDibatalkanXg(v) ? 'Dibatalkan' : isDisetujui(v) ? 'Disetujui' : 'Draf';
      return {
        no: i + 1,
        tanggal: v.tanggal ? fmtDDMMYYYY(String(v.tanggal)) : '-',
        nomor: String(v.nomor || '-'),
        penyerahNama: String(v.penyerahNama || '-'),
        penerimaNama: String(v.penerimaNama || '-'),
        uangSebesar: angkaOf(v.rp),
        danaSisaRp: danaSisaRpOf(v),
        status,
      };
    });
    const totalUangSebesar = rows.reduce((a: number, r: any) => a + (Number(r.uangSebesar) || 0), 0);
    const totalDanaSisa = rows.reduce((a: number, r: any) => a + (Number(r.danaSisaRp) || 0), 0);
    const namaFile = (aAwal && aAkhir) ? `Rekap_Xg_${aAwal}_sampai_${aAkhir}.xlsx` : 'Rekap_Xg_Semua.xlsx';
    unduhExcelRekapStep19Xg({ rows, totalUangSebesar, totalDanaSisa, namaFile });
  };
  // Step 9 — Unduh satu kuitansi: hanya baca draf yang dipilih, tidak mengubah status / kunci / data.
  const unduhSatuKuitansi = (rec: any) => {
    const v = rec?.value || {};
    const kosong = (x: any) => { const s = String(x ?? '').trim(); return s || '-'; };
    const nomor = String(v.nomor || '').trim();
    const tanggalRaw = String(v.tanggal || '').trim();
    const tanggalIso = tanggalIsoOf(tanggalRaw);
    const tanggalTampil = tanggalIso ? tanggalPanjang(tanggalIso) : kosong(tanggalRaw);
    const namaSppg = String(v.namaSppg || '').trim();
    const idSppg = String(v.idSppg || '').trim();
    const keperluan = `Operasional SPPG ${namaSppg || '-'}`;
    const danaSisaNo = danaSisaNoOf(v) || '-';
    const danaSisaRp = danaSisaRpOf(v);
    const namaKota = String(v.namaKota || '').trim();
    const kotaTanggal = (!namaKota && !tanggalRaw) ? '-' : `${namaKota || '-'} , ${tanggalTampil}`;
    const alasan = String(v.alasanPembatalanTerakhir || '').trim();
    const pembatalanTerakhir = alasan ? `${v.tanggalBatal ? fmtDDMMYYYY(String(v.tanggalBatal)) : '-'} - ${alasan}` : '';
    const aman = (s: string) => String(s || '').trim().replace(/[\/\s]+/g, '_').replace(/^_+|_+$/g, '');
    const namaFile = nomor ? `Kuitansi_${aman(nomor)}.xlsx` : `Kuitansi_${aman(tanggalRaw) || '-'}.xlsx`;
    unduhExcelSatuKuitansiXg({
      nomor: kosong(nomor),
      tanggalTampil,
      sudahTerimaDari: kosong(v.sudahTerimaDari),
      terbilang: kosong(v.uangSebesar),
      rp: angkaOf(v.rp),
      keperluan,
      idSppg: idSppg || '-',
      danaSisaNo,
      danaSisaRp,
      kotaTanggal,
      penyerahNama: kosong(v.penyerahNama),
      penerimaNama: kosong(v.penerimaNama),
      mengetahuiNama: kosong(v.mengetahuiNama),
      status: statusLabel(v),
      pembatalanTerakhir,
      namaFile,
    });
  };
  // Step 15 — Unduh Word per Kuitansi: hanya baca draf yang dipilih, isi dari
  // draf itu saja (bukan dari filter daftar), tidak mengubah status / kunci / data.
  const unduhWordSatuKuitansi = (rec: any) => {
    const v = rec?.value || {};
    const kosong = (x: any) => { const s = String(x ?? '').trim(); return s || '-'; };
    const nomor = String(v.nomor || '').trim();
    const tanggalRaw = String(v.tanggal || '').trim();
    const tanggalIso = tanggalIsoOf(tanggalRaw);
    const tanggalTampil = tanggalIso ? tanggalPanjang(tanggalIso) : kosong(tanggalRaw);
    const namaSppg = String(v.namaSppg || '').trim();
    const idSppg = String(v.idSppg || '').trim();
    const keperluan = `Operasional SPPG ${namaSppg || '-'}`;
    const danaSisaNo = danaSisaNoOf(v) || '-';
    const danaSisaRp = danaSisaRpOf(v);
    const namaKota = String(v.namaKota || '').trim();
    const kotaTanggal = (!namaKota && !tanggalRaw) ? '-' : `${namaKota || '-'} , ${tanggalTampil}`;
    const penerimaNama = String(v.penerimaNama || '').trim();
    const penerimaNamaAtauId = penerimaNama || idSppg || '-';
    const amanNamaFile = (s: string) => String(s || '').trim().replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_').replace(/^_+|_+$/g, '') || '-';
    const namaFile = `Kuitansi_${amanNamaFile(nomor)}_${amanNamaFile(tanggalRaw)}_${amanNamaFile(penerimaNama)}.doc`;
    unduhWordSatuKuitansiXg({
      nomor: kosong(nomor),
      sudahTerimaDari: kosong(v.sudahTerimaDari),
      terbilang: kosong(v.uangSebesar),
      rp: angkaOf(v.rp),
      keperluan,
      idSppg: idSppg || '-',
      danaSisaNo,
      danaSisaRp,
      kotaTanggal,
      penyerahNama: kosong(v.penyerahNama),
      penerimaNama: kosong(v.penerimaNama),
      penerimaNamaAtauId,
      mengetahuiNama: kosong(v.mengetahuiNama),
      namaFile,
    });
  };
  // Step 8 — Cek Silang X.g - SPTJM (hanya baca, tidak mengubah data apapun).
  // Periode = filter Tanggal Awal / Tanggal Akhir yang diterapkan (aAwal/aAkhir).
  const cekPeriodeLabel = (aAwal || aAkhir) ? `${aAwal ? fmtDDMMYYYY(aAwal) : '-'} sampai ${aAkhir ? fmtDDMMYYYY(aAkhir) : '-'}` : 'Seluruh data (filter tanggal kosong)';
  // Step 14 — Cek Silang + Lembar Pengesahan ikut filter yang sama (drafTampil),
  // supaya totalnya cocok dengan daftar / ringkasan / rekap / Excel Rekap.
  const xgDisetujuiPeriode = drafTampil.filter((r: any) => isDisetujui(r.value || {}));
  const totalXgDisetujui = xgDisetujuiPeriode.reduce((a: number, r: any) => a + angkaOf((r.value || {}).rp), 0);
  const sptjmTanggalOf = (v: any) => {
    const s = String(v?.tanggalSurat || v?.tanggal || '').trim();
    const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    return '';
  };
  const sptjmPenerimaanOf = (v: any) => {
    const raw = v?.penerimaan ?? v?.jumlahPenerimaan;
    if (raw == null || String(raw).trim() === '') return null;
    const n = Number(raw);
    return isFinite(n) ? n : null;
  };
  const sptjmPeriode = (sptjmList || []).filter((r: any) => {
    const v = r.value || {};
    if (String(v?.status || '').trim() === 'Dibatalkan') return false;
    if (!(aAwal || aAkhir)) return true;
    const t = sptjmTanggalOf(v);
    if (!t) return false;
    if (aAwal && t < aAwal) return false;
    if (aAkhir && t > aAkhir) return false;
    return true;
  });
  const sptjmAdaYangTerbaca = sptjmPeriode.some((r: any) => sptjmPenerimaanOf(r.value || {}) != null);
  const totalSptjmPenerimaan = sptjmPeriode.reduce((a: number, r: any) => a + (sptjmPenerimaanOf(r.value || {}) || 0), 0);
  const selisihCek = sptjmPeriode.length === 0 ? totalXgDisetujui : (sptjmAdaYangTerbaca ? totalXgDisetujui - totalSptjmPenerimaan : null);
  // Step 17 — Cek Silang X.g vs BKU Dana Masuk (hanya baca, tidak memblokir, tidak posting, tidak kunci).
  // X.g: pakai Status Disetujui saja (abaikan pilihan Status di filter daftar), tapi tetap
  // pakai filter Tanggal Awal / Tanggal Akhir, kata kunci, dan ID SPPG yang sama.
  const xgDisetujuiBku = drafList.filter((r: any) => {
    const v = r.value || {};
    if (!isDisetujui(v)) return false;
    if (filterIdSppg === '__tanpa_id__') { if (idSppgOf(v)) return false; }
    else if (filterIdSppg !== 'Semua ID SPPG') { if (idSppgOf(v).toLowerCase() !== String(filterIdSppg).trim().toLowerCase()) return false; }
    const t = tanggalIsoOf(v.tanggal);
    if (aAwal && (!t || t < aAwal)) return false;
    if (aAkhir && (!t || t > aAkhir)) return false;
    const q = String(aCari || '').trim().toLowerCase();
    if (q) {
      const hay = `${String(v.nomor || '')} ${String(v.sudahTerimaDari || '')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const totalXgBku = xgDisetujuiBku.reduce((a: number, r: any) => a + angkaOf((r.value || {}).rp), 0);
  // BKU: Total Dana Masuk Operasional pada rentang tanggal yang sama (kategori BKU "Operasional").
  const bkuOperasionalPeriode = (bkuOperasionalList || []).filter((r: any) => {
    const t = String(r.tanggal || '');
    if ((aAwal || aAkhir) && !t) return false;
    if (aAwal && t < aAwal) return false;
    if (aAkhir && t > aAkhir) return false;
    return true;
  });
  const totalBkuOperasional = bkuOperasionalPeriode.reduce((a: number, r: any) => a + (Number(r.nominal) || 0), 0);
  const bkuOperasionalDitemukan = bkuOperasionalPeriode.length > 0 && totalBkuOperasional > 0;
  const selisihBku = bkuOperasionalDitemukan ? totalXgBku - totalBkuOperasional : null;
  const previewRec = previewId ? drafList.find((r: any) => String(r.id) === String(previewId)) : null;
  const batalRec = batalSetujuiId ? drafList.find((r: any) => String(r.id) === String(batalSetujuiId)) : null;
  const batalV: any = batalRec ? batalRec.value || {} : null;
  const preview: any = previewRec ? previewRec.value : null;
  const dots = '........................................................................';
  const kotaTanggalPreview = preview
    ? (String(preview.namaKota || '').trim() || String(preview.tanggal || '') ? `${String(preview.namaKota || '').trim() || '-'} , ${preview.tanggal ? tanggalPanjang(String(preview.tanggal)) : '-'}` : '')
    : '';
  const rpPreview = preview ? angkaOf(preview.rp) : 0;
  const danaSisaNoPreview = preview ? danaSisaNoOf(preview) : '';
  const danaSisaRpPreview = preview ? danaSisaRpOf(preview) : 0;
  // Step 10 — nilai turunan untuk cek Terbilang + checklist (hanya tampil, bukan blokir).
  const formKelengkapan = kelengkapanOf(form);
  const formTerbilangAuto = terbilangAutoOf(angkaOf(form.rp));
  const formTerbilangCocok = terbilangCocokOf(form.uangSebesar, angkaOf(form.rp));
  // Step 18 — peringatan Dana Sisa vs Uang Sebesar untuk form (tidak blokir simpan / setujui).
  const formDanaSisaPerluCek = danaSisaVsUangSebesarPerluCekOf(form);
  const previewKelengkapan = preview ? kelengkapanOf(preview) : null;
  const previewTerbilangAuto = preview ? terbilangAutoOf(angkaOf(preview.rp)) : '';
  const previewTerbilangCocok = preview ? terbilangCocokOf(preview.uangSebesar, angkaOf(preview.rp)) : false;
  // Step 18 — peringatan Dana Sisa vs Uang Sebesar untuk dokumen yang dipratinjau (tidak blokir).
  const previewDanaSisaPerluCek = preview ? danaSisaVsUangSebesarPerluCekOf(preview) : false;
  // Step 16 — Riwayat Dokumen Ini dari Log Aktivitas yang sudah ada, per Nomor dokumen yang dipilih (hanya baca).
  // Cocok berdasarkan Nomor yang tersimpan di log (noDokumen / noBukti / nomor), bukan urutan baris.
  const riwayatNomor = preview ? String(preview.nomor || '').trim() : '';
  const riwayatLogs = (() => {
    if (!riwayatNomor) return [] as any[];
    const target = riwayatNomor.toLowerCase();
    const cocok = (logRec: any) => {
      const v = logRec?.value || {};
      const candidates = [v.noDokumen, v.noBukti, v.nomor, v.no, v.nomorDokumen].map((x: any) => String(x || '').trim()).filter(Boolean);
      if (candidates.some((c: string) => c.toLowerCase() === target)) return true;
      if (candidates.length) return false;
      const aksi = String(v.aksi || '');
      const m = /Nomor\s+(.+?)(?:\s+-\s+Alasan:|$)/i.exec(aksi);
      if (m && String(m[1] || '').trim().toLowerCase() === target) return true;
      return false;
    };
    const list = (logAktivitasList || []).filter(cocok);
    const kunciUrut = (r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalSetujui || v.tanggalBatal || '').slice(0, 10); const w = String(v.waktu || ''); const created = String((r as any).created_at || ''); return `${t} ${w} ${created}`; };
    return [...list].sort((a: any, b: any) => kunciUrut(a).localeCompare(kunciUrut(b)));
  })();
  const klasifikasiLogXg = (logRec: any) => {
    const v = logRec?.value || {};
    const aksi = String(v.aksi || '').toLowerCase();
    if (aksi.includes('dibatalkan')) return 'batal';
    if (aksi.includes('disetujui ulang') || aksi.includes('disetujui kembali')) return 'setujuiUlang';
    if (aksi.includes('disetujui') || aksi.includes('setujui') || aksi.includes('terkunci')) return 'setujui';
    if (aksi.includes('diubah') || aksi.includes('diperbarui') || aksi.includes('perbarui') || aksi.includes('edit') || aksi.includes('update')) return 'diubah';
    if (aksi.includes('dibuat') || aksi.includes('simpan draf') || aksi.includes('simpan') || aksi.includes('tambah') || aksi.includes('buat')) return 'dibuat';
    if (v.tanggalBatal || v.alasanPembatalanTerakhir) return 'batal';
    if (v.tanggalSetujui) return 'setujui';
    return 'lain';
  };
  const riwayatPilih = (() => {
    let dibuatLog: any = null; let diubahLog: any = null; let disetujuiLog: any = null; let batalLog: any = null; let disetujuiUlangLog: any = null;
    let seenBatal = false;
    (riwayatLogs || []).forEach((logRec: any) => {
      const k = klasifikasiLogXg(logRec);
      if (k === 'dibuat' && !dibuatLog) dibuatLog = logRec;
      if (k === 'diubah') diubahLog = logRec;
      if (k === 'batal') { seenBatal = true; batalLog = logRec; }
      if (k === 'setujui') {
        if (!seenBatal && !disetujuiLog) disetujuiLog = logRec;
        else if (seenBatal && !disetujuiUlangLog) disetujuiUlangLog = logRec;
        else if (!disetujuiLog) disetujuiLog = logRec;
      }
      if (k === 'setujuiUlang' && !disetujuiUlangLog) disetujuiUlangLog = logRec;
    });
    return { dibuatLog, diubahLog, disetujuiLog, batalLog, disetujuiUlangLog };
  })();
  const riwayatRows = [
    { label: 'Dibuat', log: riwayatPilih.dibuatLog },
    { label: 'Diubah', log: riwayatPilih.diubahLog },
    { label: 'Disetujui', log: riwayatPilih.disetujuiLog },
    { label: 'Dibatalkan Persetujuan', log: riwayatPilih.batalLog },
    { label: 'Disetujui Ulang', log: riwayatPilih.disetujuiUlangLog },
  ];
  const riwayatTanggalJam = (logRec: any) => {
    if (!logRec) return '-';
    const v = logRec.value || {};
    const t = String(v.tanggal || v.tanggalSetujui || v.tanggalBatal || '').trim();
    const w = String(v.waktu || '').trim();
    const tTampil = t ? fmtDDMMYYYY(t) : '-';
    return w ? `${tTampil} ${w}` : tTampil;
  };
  const riwayatOleh = (logRec: any) => {
    if (!logRec) return '-';
    const v = logRec.value || {};
    const nama = String(v.nama || '').trim();
    const jabatan = String(v.jabatan || '').trim();
    if (nama && jabatan) return `${jabatan} - ${nama}`;
    return nama || jabatan || '-';
  };
  const riwayatKeterangan = (logRec: any, label: string) => {
    if (!logRec) return '-';
    const v = logRec.value || {};
    if (label === 'Dibatalkan Persetujuan') {
      const alasan = String(v.alasanPembatalanTerakhir || v.alasan || v.alasanBatal || '').trim();
      if (alasan) return alasan;
      const aksi = String(v.aksi || '');
      const m = /Alasan:\s*(.+)$/i.exec(aksi);
      if (m && String(m[1] || '').trim()) return String(m[1]).trim();
      return '-';
    }
    const ket = String(v.keterangan || v.catatan || v.alasan || '').trim();
    return ket || '-';
  };
  const riwayatAksiTampil = (logRec: any) => {
    if (!logRec) return '-';
    const v = logRec.value || {};
    return String(v.aksi || '').trim() || '-';
  };
  const riwayatStatusSaatIni = preview ? statusLabel(preview) : '-';
  const riwayatTerakhirDiubah = riwayatLogs.length ? riwayatTanggalJam(riwayatLogs[riwayatLogs.length - 1]) : '-';

  return <section>
    <h2 className="text-xl font-extrabold [overflow-wrap:anywhere]">Lampiran X.g Format Kuitansi Bukti Tanda Terima</h2>

    {/* Step 2 — Form input di atas pratinjau */}
    <div className="card p-4 mt-4 sm:p-6">
      <h3 className="font-extrabold text-[14px]">{editingId ? 'Edit Draf' : 'Form Input Draf'}</h3>
      <div className="grid sm:grid-cols-2 gap-4 mt-4">
        <div><label className="label">Nomor *</label><input className="input" value={form.nomor} onChange={(e) => setField('nomor', e.target.value)} placeholder="___ / ___ / ___ /2026" /></div>
        <div><label className="label">Sudah Terima Dari *</label><input className="input" value={form.sudahTerimaDari} onChange={(e) => setField('sudahTerimaDari', e.target.value)} placeholder="Sudah Terima Dari" /></div>
        <div><label className="label">Uang Sebesar / Terbilang *</label><input className="input" value={form.uangSebesar} onChange={(e) => setField('uangSebesar', e.target.value)} placeholder="Uang Sebesar / Terbilang" /><p className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">{formTerbilangAuto ? `Terbilang yang seharusnya dari Angka: ${formTerbilangAuto}` : 'Terbilang yang seharusnya: -'}</p>{formTerbilangAuto && <p className="text-[11px] font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: formTerbilangCocok ? '#0f6a4a' : '#b45309' }}>{formTerbilangCocok ? 'Cocok' : 'Terbilang perlu cek'}</p>}{!formTerbilangAuto && <p className="text-[11px] font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: '#b45309' }}>Terbilang perlu cek</p>}</div>
        <div><label className="label">Rp *</label><input className="input" inputMode="numeric" value={form.rp} onChange={(e) => setField('rp', fmtRibuan(e.target.value))} placeholder="0" /></div>
        <div className="sm:col-span-2"><p className="text-[13px] font-bold">Untuk Keperluan / Keterangan</p></div>
        <div><label className="label">Untuk Keperluan / Keterangan</label><input className="input" value={form.namaSppg} onChange={(e) => setField('namaSppg', e.target.value)} placeholder="Untuk Keperluan / Keterangan" /></div>
        <div><label className="label">ID SPPG</label><input className="input" value={form.idSppg} onChange={(e) => setField('idSppg', e.target.value)} placeholder="ID SPPG" /></div>
        <div className="sm:col-span-2"><p className="text-[13px] font-bold">Dana Sisa Operasional Periode Sebelumnya</p></div>
        <div><label className="label">Dana Sisa - No.</label><input className="input" value={form.danaSisaNo} onChange={(e) => setField('danaSisaNo', e.target.value)} placeholder="Dana Sisa - No." /></div>
        <div><label className="label">Dana Sisa - Rp</label><input className="input" inputMode="numeric" value={form.danaSisaRp} onChange={(e) => setField('danaSisaRp', fmtRibuan(e.target.value))} placeholder="0" />{formDanaSisaPerluCek && <p className="text-[11px] font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: '#b45309' }}>{TEKS_PERINGATAN_DANA_SISA}</p>}</div>
        <div><label className="label">Nama Kota</label><input className="input" value={form.namaKota} onChange={(e) => setField('namaKota', e.target.value)} placeholder="Nama Kota" /></div>
        <div><label className="label">Tanggal</label><input type="date" className="input" value={form.tanggal} onChange={(e) => setField('tanggal', e.target.value)} /></div>
        <div><label className="label">Yang Menyerahkan - Nama Ketua/Mewakili</label><input className="input" value={form.penyerahNama} onChange={(e) => setField('penyerahNama', e.target.value)} placeholder="Nama Ketua/Mewakili" /></div>
        <div><label className="label">Yang Menerima - Nama Pengawas Keuangan SPPG</label><input className="input" value={form.penerimaNama} onChange={(e) => setField('penerimaNama', e.target.value)} placeholder="Nama Pengawas Keuangan SPPG" /></div>
        <div><label className="label">Mengetahui - Nama Kepala SPPG</label><input className="input" value={form.mengetahuiNama} onChange={(e) => setField('mengetahuiNama', e.target.value)} placeholder="Nama Kepala SPPG" /></div>
        <div className="sm:col-span-2"><label className="label">Link Scan Kuitansi (Google Drive)</label><input className="input" value={form.linkScanKuitansi} onChange={(e) => setField('linkScanKuitansi', e.target.value)} placeholder="https://drive.google.com/... (opsional)" />{linkScanKuitansiPerluCekOf(form.linkScanKuitansi) && <p className="text-[11px] font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: '#b45309' }}>Link harus diawali http / https</p>}</div>
      </div>
      <div className="rounded-xl border border-slate-200 p-3 mt-4"><p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Checklist Kelengkapan — peringatan saja, bukan blokir</p><p className="text-[12px] mt-1 [overflow-wrap:anywhere]">{formKelengkapan.lengkap ? 'Lengkap' : `Belum lengkap (${formKelengkapan.terisi}/6)`}</p><ul className="mt-2 text-[12px]">{formKelengkapan.items.map((it: any) => <li key={it.label} className="[overflow-wrap:anywhere]">{it.terisi ? '✓' : '○'} {it.label} — {it.terisi ? 'terisi' : 'belum'}</li>)}<li className="[overflow-wrap:anywhere]">Dana Sisa vs Uang Sebesar: {formDanaSisaPerluCek ? 'Perlu Cek' : 'OK'}</li></ul></div>
      {formError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{formError}</p>}
      {msg && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{msg}</p>}
      <div className="flex flex-wrap gap-2 mt-4">
        <button type="button" className="btn btn-p" disabled={saving} onClick={simpanDraf}>{saving ? 'Menyimpan…' : editingId ? 'Update Draf' : 'Simpan Draf'}</button>
        {editingId && <button type="button" className="btn btn-w" onClick={batalEdit}>Batal Edit</button>}
      </div>
      <p className="text-[11px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Pembatalan persetujuan mengembalikan status ke Draf dan dicatat di Log Aktivitas. Belum ada posting ke BKU / Buku Bantu / Jurnal.</p>
    </div>

    {/* Daftar draf */}
    <div className="card mt-4 overflow-hidden">
      <div className="p-4"><h3 className="font-extrabold text-[14px]">Daftar Draf</h3><div className="flex flex-wrap gap-3 items-end mt-3"><div><label className="label">Filter Status</label><select className="input" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="Semua Status">Semua Status</option><option value="Draf">Draf</option><option value="Disetujui">Disetujui</option><option value="Dibatalkan">Dibatalkan</option></select></div><div><label className="label">Filter ID SPPG</label><select className="input" value={filterIdSppg} onChange={(e) => setFilterIdSppg(e.target.value)}><option value="Semua ID SPPG">Semua ID SPPG</option>{daftarIdSppg.map((id: string) => <option key={id} value={id}>{id}</option>)}<option value="__tanpa_id__">Tanpa ID</option></select></div><div><label className="label">Filter Scan</label><select className="input" value={filterScan} onChange={(e) => setFilterScan(e.target.value)}><option value="Semua Scan">Semua Scan</option><option value="Ada Scan">Ada Scan</option><option value="Belum Ada Scan">Belum Ada Scan</option></select></div><div><label className="label">Urutkan Rekap</label><select className="input" value={urutRekap} onChange={(e) => setUrutRekap(e.target.value)}><option value="Tanggal Terbaru">Tanggal Terbaru</option><option value="Tanggal Terlama">Tanggal Terlama</option><option value="Nominal Terbesar">Nominal Terbesar</option><option value="Nominal Terkecil">Nominal Terkecil</option><option value="Nama Penerima A-Z">Nama Penerima A-Z</option><option value="Nama Penerima Z-A">Nama Penerima Z-A</option></select></div><div><label className="label">Tanggal Awal</label><input type="date" className="input" value={fAwal} onChange={(e) => setFAwal(e.target.value)} /></div><div><label className="label">Tanggal Akhir</label><input type="date" className="input" value={fAkhir} onChange={(e) => setFAkhir(e.target.value)} /></div><div><label className="label">Cari</label><input className="input" value={fCari} onChange={(e) => setFCari(e.target.value)} placeholder="Nomor / Sudah Terima Dari" /></div><div className="flex flex-wrap gap-2"><button type="button" className="btn btn-p" onClick={terapkanFilter}>Terapkan Filter</button><button type="button" className="btn btn-w" onClick={resetFilter}>Reset Filter</button></div></div>{filterError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{filterError}</p>}<div className="rounded-xl border border-slate-200 p-3 mt-4"><p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Ringkasan — Sesuai filter yang dipilih</p><div className="grid sm:grid-cols-3 gap-3 mt-3 text-[12.5px]"><div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Draf</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{ringkasDraf.jumlah} dokumen • {fmtRpAngka(ringkasDraf.rp)}</div></div><div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Disetujui / Terkunci</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{ringkasDisetujui.jumlah} dokumen • {fmtRpAngka(ringkasDisetujui.rp)}</div></div><div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Semua (sesuai filter)</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{ringkasSemua.jumlah} dokumen • {fmtRpAngka(ringkasSemua.rp)}</div></div></div></div><div className="flex flex-wrap gap-2 mt-3"><button type="button" className="btn btn-p" onClick={unduhExcelRekap}><Download size={16} /> Unduh Excel Rekap</button></div>{excelMsg && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{excelMsg}</p>}<p className="text-[11px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Pembatalan persetujuan mengembalikan status ke Draf dan dicatat di Log Aktivitas.</p>{setujuiError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{setujuiError}</p>}</div>
      {/* Step 20 — Ringkasan Status X.g: tepat di atas panel Rekap. Hanya baca, tidak mengubah data, tidak blokir, tidak posting. */}
      <div className="px-4 pb-4">
        <p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Ringkasan Status X.g</p>
        <p className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Ikut filter Tanggal Awal / Tanggal Akhir, kata kunci, ID SPPG, dan Scan. Tidak ikut filter Status.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 text-[12.5px]">
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Draf</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{jumlahXgStatusDraf}</div></div>
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Disetujui</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{jumlahXgStatusDisetujui}</div></div>
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Dibatalkan</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{jumlahXgStatusDibatalkan}</div></div>
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Uang Sebesar Disetujui (Rp)</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRpAngka(totalXgStatusDisetujui)}</div></div>
        </div>
      </div>
      {/* Step 23 — Ringkasan Scan: tepat di atas Rekap, di bawah Ringkasan Status Step 20. Hanya baca. Klik kotak set Filter Scan Step 22, Rekap langsung ikut berubah. */}
      <div className="px-4 pb-4">
        <p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Ringkasan Scan</p>
        <p className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Ikut filter Tanggal Awal / Tanggal Akhir, kata kunci, dan ID SPPG. Tidak ikut filter Status dan tidak ikut filter Scan.</p>
        <div className="grid sm:grid-cols-3 gap-3 mt-3 text-[12.5px]">
          <button type="button" aria-pressed={filterScan === 'Semua Scan'} onClick={() => setFilterScan('Semua Scan')} className="rounded-xl border border-slate-200 p-3 text-left" style={{ background: filterScan === 'Semua Scan' ? '#e6f4ec' : undefined }}><div className="text-[11px] font-bold text-slate-500">Semua</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{ringkasScanSemua.jumlah} dokumen • {fmtRpAngka(ringkasScanSemua.rp)}</div></button>
          <button type="button" aria-pressed={filterScan === 'Ada Scan'} onClick={() => setFilterScan('Ada Scan')} className="rounded-xl border border-slate-200 p-3 text-left" style={{ background: filterScan === 'Ada Scan' ? '#e6f4ec' : undefined }}><div className="text-[11px] font-bold text-slate-500">Ada Scan</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{ringkasScanAda.jumlah} dokumen • {fmtRpAngka(ringkasScanAda.rp)}</div></button>
          <button type="button" aria-pressed={filterScan === 'Belum Ada Scan'} onClick={() => setFilterScan('Belum Ada Scan')} className="rounded-xl border border-slate-200 p-3 text-left" style={{ background: filterScan === 'Belum Ada Scan' ? '#e6f4ec' : undefined }}><div className="text-[11px] font-bold text-slate-500">Belum Ada Scan</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{ringkasScanBelum.jumlah} dokumen • {fmtRpAngka(ringkasScanBelum.rp)}</div></button>
        </div>
      </div>
      <div className="px-4 pb-4">
        <div className="flex flex-wrap gap-2 items-center justify-between"><p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Rekap sesuai filter</p><button type="button" className="btn btn-p !py-1.5 !px-2 !text-[11px]" onClick={exportRekapKeExcelStep19}><Download size={14} /> Export Rekap ke Excel</button></div>
        {drafTampil.length === 0 ? <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Tidak ada data sesuai filter</p> : <div className="grid lg:grid-cols-2 gap-4 mt-3">
          <div>
            <p className="text-[12px] font-bold [overflow-wrap:anywhere]">Rekap per Penerima</p>
            <div className="overflow-x-auto scroll-thin mt-2"><table className="w-full min-w-[360px]"><thead><tr><th className="th">Sudah Terima Dari</th><th className="th text-right">Jumlah Dokumen</th><th className="th text-right">Total Rp</th></tr></thead><tbody>{rekapPerPenerima.map((x: any, i: number) => <tr key={`${x.nama}-${i}`}><td className="td [overflow-wrap:anywhere]">{x.nama}</td><td className="td num" style={{ textAlign: 'right' }}>{x.jumlah}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRpAngka(x.rp)}</td></tr>)}<tr><td className="td font-extrabold">Total</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{ringkasSemua.jumlah}</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRpAngka(ringkasSemua.rp)}</td></tr></tbody></table></div>
          </div>
          <div>
            <p className="text-[12px] font-bold [overflow-wrap:anywhere]">Rekap per Bulan</p>
            <div className="overflow-x-auto scroll-thin mt-2"><table className="w-full min-w-[360px]"><thead><tr><th className="th">Bulan</th><th className="th text-right">Jumlah Dokumen</th><th className="th text-right">Total Rp</th></tr></thead><tbody>{rekapPerBulan.map((x: any) => <tr key={x.bulan}><td className="td whitespace-nowrap">{x.bulan}</td><td className="td num" style={{ textAlign: 'right' }}>{x.jumlah}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRpAngka(x.rp)}</td></tr>)}<tr><td className="td font-extrabold">Total</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{ringkasSemua.jumlah}</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRpAngka(ringkasSemua.rp)}</td></tr></tbody></table></div>
          </div>
        </div>}
      </div>
      {/* Step 13 — Rekap per ID SPPG: di bawah Rekap per Penerima + per Bulan, di atas Cek Silang. Hanya tampil. */}
      <div className="px-4 pb-4">
        <p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Rekap per ID SPPG</p>
        {drafTampil.length === 0 ? <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Tidak ada data sesuai filter</p> : <div className="overflow-x-auto scroll-thin mt-2"><table className="w-full min-w-[640px]"><thead><tr><th className="th">ID SPPG</th><th className="th text-right">Jumlah Dokumen</th><th className="th text-right">Jumlah Disetujui</th><th className="th text-right">Total Disetujui (Rp)</th><th className="th text-right">Jumlah Draf</th><th className="th text-right">Total Draf (Rp)</th></tr></thead><tbody>{rekapPerIdSppg.map((x: any) => <tr key={x.idSppg}><td className="td [overflow-wrap:anywhere]">{x.idSppg}</td><td className="td num" style={{ textAlign: 'right' }}>{x.jumlahDokumen}</td><td className="td num" style={{ textAlign: 'right' }}>{x.jumlahDisetujui}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRpAngka(x.totalDisetujui)}</td><td className="td num" style={{ textAlign: 'right' }}>{x.jumlahDraf}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRpAngka(x.totalDraf)}</td></tr>)}<tr><td className="td font-extrabold">Total keseluruhan</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{ringkasSemua.jumlah}</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{ringkasDisetujui.jumlah}</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRpAngka(ringkasDisetujui.rp)}</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{ringkasDraf.jumlah}</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRpAngka(ringkasDraf.rp)}</td></tr></tbody></table></div>}
      </div>
      {/* Step 8 — Cek Silang X.g - SPTJM: di bawah Rekap sesuai filter, di atas daftar. Hanya baca. */}
      <div className="px-4 pb-4">
        <p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Cek Silang X.g - SPTJM</p>
        <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Periode: {cekPeriodeLabel} (sesuai filter)</p>
        <div className="grid sm:grid-cols-3 gap-3 mt-3 text-[12.5px]">
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total X.g Disetujui / Terkunci (Rp)</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRpAngka(totalXgDisetujui)}</div></div>
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Penerimaan SPTJM (Rp)</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{sptjmPeriode.length === 0 ? fmtRpAngka(0) : sptjmAdaYangTerbaca ? fmtRpAngka(totalSptjmPenerimaan) : 'Data SPTJM tidak bisa dibaca'}</div>{sptjmPeriode.length === 0 && <div className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Belum ada data SPTJM di periode ini</div>}</div>
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Selisih (Rp)</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{selisihCek == null ? '-' : fmtRpAngka(selisihCek)}</div>{selisihCek != null && <div className="text-[11px] font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: selisihCek === 0 ? '#0f6a4a' : '#b45309' }}>{selisihCek === 0 ? 'Cocok' : 'Selisih - perlu cek'}</div>}</div>
        </div>
        <p className="text-[11px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Cek ini hanya pembanding, bukan jurnal. Selisih belum tentu salah — cek apakah kuitansi untuk periode sebelumnya / Banper yang belum masuk SPTJM periode ini.</p>
      </div>
      {/* Step 17 — Cek Silang X.g vs BKU Dana Masuk: di bawah Cek Silang vs SPTJM Step 8. Hanya baca, tidak memblokir simpan / setujui, tidak posting, tidak kunci. */}
      <div className="px-4 pb-4">
        <p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Cek Silang X.g vs BKU Dana Masuk</p>
        <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Periode: {cekPeriodeLabel} (sesuai filter)</p>
        <p className="text-[12px] font-bold mt-1 [overflow-wrap:anywhere]">Cek ini memakai dokumen Disetujui saja</p>
        <div className="grid sm:grid-cols-3 gap-3 mt-3 text-[12.5px]">
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total X.g Disetujui (Uang Sebesar)</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRpAngka(totalXgBku)}</div></div>
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Dana Masuk Operasional di BKU</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{bkuOperasionalDitemukan ? fmtRpAngka(totalBkuOperasional) : '-'}</div>{!bkuOperasionalDitemukan && <div className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Data BKU Dana Masuk Operasional belum ketemu di rentang ini, cek manual di BKU.</div>}</div>
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Selisih (X.g - BKU)</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{selisihBku == null ? '-' : fmtRpAngka(selisihBku)}</div>{selisihBku != null && <div className="text-[11px] font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: selisihBku === 0 ? '#0f6a4a' : '#b45309' }}>{selisihBku === 0 ? 'Cocok' : 'Selisih - perlu cek'}</div>}</div>
        </div>
        <p className="text-[11px] text-slate-500 mt-2 [overflow-wrap:anywhere]">X.g adalah Bukti Tanda Terima Dana Sisa Operasional Periode Sebelumnya, jadi selisih tidak otomatis dianggap salah. Selisih dipakai untuk cek manual sebelum audit BPK/BPKP/APIP.</p>
      </div>
      {/* Step 11 — Lembar Pengesahan Rekap Lampiran X.g: hanya tampil, tidak mengubah data. */}
      <div className="px-4 pb-4">
        <p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Lembar Pengesahan Rekap Lampiran X.g</p>
        <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Periode: {cekPeriodeLabel}</p>
        <div className="grid sm:grid-cols-2 gap-3 mt-3 text-[12.5px]">
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Dokumen Disetujui</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{xgDisetujuiPeriode.length} dokumen</div></div>
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total X.g Disetujui (Rp)</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRpAngka(totalXgDisetujui)}</div></div>
        </div>
        <p className="text-[12px] mt-2 [overflow-wrap:anywhere]">Tanggal Pengesahan: {aAkhir ? fmtDDMMYYYY(aAkhir) : '-'}</p>
        <div className="grid sm:grid-cols-2 gap-4 mt-3 text-center">
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[12px] font-bold [overflow-wrap:anywhere]">Disusun Oleh - Pengawas Keuangan</div><div className="mt-6 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div><div className="text-[12px] [overflow-wrap:anywhere]">{namaPengesahanXg.pengawas || '-'}</div><div className="text-[11px] text-slate-500 mt-1">Nama Terang</div></div>
          <div className="rounded-xl border border-slate-200 p-3"><div className="text-[12px] font-bold [overflow-wrap:anywhere]">Diketahui Oleh - Kepala SPPG</div><div className="mt-6 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div><div className="text-[12px] [overflow-wrap:anywhere]">{namaPengesahanXg.kepala || '-'}</div><div className="text-[11px] text-slate-500 mt-1">Nama Terang</div></div>
        </div>
        <p className="text-[11px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Rekap ini disusun dari draf Lampiran X.g status Disetujui pada periode di atas.</p>
      </div>
      <p className="text-[12px] text-slate-500 px-4 pt-4 [overflow-wrap:anywhere]">Menampilkan {drafTampil.length} dokumen (filter: Status {filterStatus}, ID SPPG {labelFilterId}, Scan {filterScan}{(aAwal || aAkhir) ? `, Tanggal ${aAwal ? fmtDDMMYYYY(aAwal) : '-'} sampai ${aAkhir ? fmtDDMMYYYY(aAkhir) : '-'}` : ''}{aCari ? `, Cari "${aCari}"` : ''})</p>
      <div className="overflow-x-auto scroll-thin">
        <table className="w-full min-w-[860px]">
          <thead><tr><th className="th">Nomor</th><th className="th">Tanggal</th><th className="th">Sudah Terima Dari</th><th className="th text-right">Rp</th><th className="th">Kelengkapan</th><th className="th">Status</th><th className="th">Tanggal Setujui</th><th className="th">Aksi</th><th className="th">Scan</th></tr></thead>
          <tbody>
            {drafTampilTerurut.map((r: any) => {
              const v = r.value || {};
              const disetujui = isDisetujui(v);
              const kel = kelengkapanOf(v);
              const cocokTerbilang = terbilangCocokOf(v.uangSebesar, angkaOf(v.rp));
              return <tr key={r.id}>
                <td className="td [overflow-wrap:anywhere]">{String(v.nomor || '-')}</td>
                <td className="td whitespace-nowrap">{v.tanggal ? fmtDDMMYYYY(String(v.tanggal)) : '-'}</td>
                <td className="td [overflow-wrap:anywhere]">{String(v.sudahTerimaDari || '-')}</td>
                <td className="td num" style={{ textAlign: 'right' }}>{fmtRpAngka(angkaOf(v.rp))}<div className="text-[11px] font-bold [overflow-wrap:anywhere]" style={{ color: cocokTerbilang ? '#0f6a4a' : '#b45309' }}>{cocokTerbilang ? 'Terbilang cocok' : 'Terbilang perlu cek'}</div></td>
                <td className="td [overflow-wrap:anywhere]">{kel.lengkap ? 'Lengkap' : `Belum lengkap (${kel.terisi}/6)`}</td>
                <td className="td"><span className="badge" style={{ background: disetujui ? '#e6f4ec' : '#fef3c7', color: disetujui ? '#0f6a4a' : '#b45309' }}>{statusLabel(v)}</span></td>
                <td className="td whitespace-nowrap">{disetujui && tanggalSetujuiOf(v) ? fmtDDMMYYYY(tanggalSetujuiOf(v)) : '-'}</td>
                <td className="td whitespace-nowrap">
                  <button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => { setPreviewId(String(r.id)); setMsg(''); }}>Lihat</button>{' '}
                  <button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => unduhSatuKuitansi(r)}>Unduh Excel per Kuitansi</button>{' '}
                  <button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => unduhWordSatuKuitansi(r)}>Unduh Word per Kuitansi</button>{' '}
                  {disetujui && <button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => { setBatalSetujuiId(String(r.id)); setBatalAlasan(''); setBatalError(''); setMsg(''); }}>Batalkan Persetujuan</button>}{' '}
                  {!disetujui && <><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => mulaiEdit(r)}>Edit</button>{' '}
                  {hapusId === String(r.id)
                    ? <span className="inline-flex flex-wrap gap-1 items-center"><span className="text-[11px] font-bold">Hapus draf ini?</span><button type="button" className="btn btn-p !py-1.5 !px-2 !text-[11px]" disabled={hapusSaving} onClick={konfirmasiHapus}>{hapusSaving ? 'Menghapus…' : 'Ya, Hapus'}</button><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => setHapusId(null)}>Batal</button></span>
                    : <button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => { setHapusId(String(r.id)); setMsg(''); }}>Hapus Draf</button>}{' '}
                  {setujuiId === String(r.id)
                    ? <span className="inline-flex flex-wrap gap-1 items-center"><span className="text-[11px] font-bold">Setujui kuitansi Nomor {String(v.nomor || '-') }? Setelah disetujui tidak bisa diedit / hapus.</span><button type="button" className="btn btn-p !py-1.5 !px-2 !text-[11px]" disabled={setujuiSaving} onClick={konfirmasiSetujui}>{setujuiSaving ? 'Menyetujui…' : 'Ya, Setujui'}</button><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={() => { setSetujuiId(null); setSetujuiError(''); }}>Batal</button></span>
                    : <button type="button" className="btn btn-p !py-1.5 !px-2 !text-[11px]" onClick={() => { setSetujuiId(String(r.id)); setSetujuiError(''); setMsg(''); }}>Setujui</button>}</>}
                </td>
                <td className="td whitespace-nowrap">{linkScanKuitansiValidOf(linkScanKuitansiOf(v)) ? <a href={linkScanKuitansiOf(v)} target="_blank" rel="noopener noreferrer">Lihat Scan</a> : linkScanKuitansiOf(v) ? 'Link tidak valid' : 'Belum ada scan'}</td>
              </tr>;
            })}
            {!loading && drafTampil.length === 0 && <tr><td className="td" colSpan={9}>Belum ada draf</td></tr>}
            {loading && <tr><td className="td" colSpan={9}>Memuat data…</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
    {batalSetujuiId && batalV && <div className="card p-4 mt-4"><h3 className="font-extrabold text-[14px]">Batalkan Persetujuan — Nomor {String(batalV.nomor || '-')}</h3><p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Status akan kembali jadi Draf dan Tanggal Setujui dikosongkan. Pembatalan dicatat di Log Aktivitas.</p><div className="mt-3"><label className="label">Alasan Pembatalan *</label><textarea className="input" value={batalAlasan} onChange={(e) => setBatalAlasan(e.target.value)} placeholder="Alasan pembatalan" /></div>{batalError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{batalError}</p>}<div className="flex flex-wrap gap-2 mt-4"><button type="button" className="btn btn-p" disabled={batalSaving} onClick={konfirmasiBatalkanPersetujuan}>{batalSaving ? 'Membatalkan…' : 'Ya, Batalkan Persetujuan'}</button><button type="button" className="btn btn-w" onClick={() => { setBatalSetujuiId(null); setBatalAlasan(''); setBatalError(''); }}>Batal</button></div></div>}
    {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}

    {/* Pratinjau — susunan persis Step 1, terisi dari draf yang dipilih */}
    <div className="card p-4 mt-4 sm:p-6">
      <p className="text-[12px] font-bold [overflow-wrap:anywhere]">Status: {preview ? statusLabel(preview) : 'Draf'}</p>
      <div className="flex flex-wrap gap-2 mt-3"><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" disabled={!previewRec} onClick={() => { if (previewRec) unduhSatuKuitansi(previewRec); }}>Unduh Excel per Kuitansi</button><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" disabled={!previewRec} onClick={() => { if (previewRec) unduhWordSatuKuitansi(previewRec); }}>Unduh Word per Kuitansi</button></div>
      {!previewRec && <p className="text-[11px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Pilih Lihat pada satu dokumen untuk mengunduh kuitansi tersebut.</p>}
      {preview && String(preview.alasanPembatalanTerakhir || '').trim() && <p className="text-[12px] mt-1 [overflow-wrap:anywhere]">Pembatalan terakhir: {preview.tanggalBatal ? fmtDDMMYYYY(String(preview.tanggalBatal)) : '-'} - {String(preview.alasanPembatalanTerakhir)}</p>}
      <div className="text-center"><h3 className="text-[16px] font-extrabold uppercase [overflow-wrap:anywhere]">BUKTI TANDA TERIMA</h3></div>
      <p className="text-[13px] mt-4 [overflow-wrap:anywhere]">Nomor : {preview ? tampilAtauDash(preview.nomor) : '/ / /2026'}</p>
      <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">SUDAH TERIMA DARI : {preview ? tampilAtauDash(preview.sudahTerimaDari) : dots}</p>
      <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">UANG SEBESAR : {preview ? tampilAtauDash(preview.uangSebesar) : dots}</p>
      <div className="mt-4 flex justify-start"><div className="rounded-none border border-slate-900 px-4 py-3 text-[13px] font-bold [overflow-wrap:anywhere]">{preview ? fmtRpAngka(rpPreview) : 'Rp ....................'}</div></div>
      {preview && <div className="mt-3"><p className="text-[11px] text-slate-500 [overflow-wrap:anywhere]">{previewTerbilangAuto ? `Terbilang yang seharusnya dari Angka: ${previewTerbilangAuto}` : 'Terbilang yang seharusnya: -'}</p><p className="text-[11px] font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: previewTerbilangCocok ? '#0f6a4a' : '#b45309' }}>{previewTerbilangCocok ? 'Terbilang cocok' : 'Terbilang perlu cek'}</p></div>}
      {preview && previewKelengkapan && <div className="rounded-xl border border-slate-200 p-3 mt-4"><p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">Checklist Kelengkapan — peringatan saja, bukan blokir</p><p className="text-[12px] mt-1 [overflow-wrap:anywhere]">{previewKelengkapan.lengkap ? 'Lengkap' : `Belum lengkap (${previewKelengkapan.terisi}/6)`}</p><ul className="mt-2 text-[12px]">{previewKelengkapan.items.map((it: any) => <li key={it.label} className="[overflow-wrap:anywhere]">{it.terisi ? '✓' : '○'} {it.label} — {it.terisi ? 'terisi' : 'belum'}</li>)}<li className="[overflow-wrap:anywhere]">Dana Sisa vs Uang Sebesar: {previewDanaSisaPerluCek ? 'Perlu Cek' : 'OK'}</li></ul></div>}
      <p className="text-[13px] mt-4 [overflow-wrap:anywhere]">UNTUK KEPERLUAN : Operasional SPPG {preview ? tampilAtauDash(preview.namaSppg) : '............'} ID SPPG {preview ? tampilAtauDash(preview.idSppg) : '............'}</p>
      <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">DANA SISA OPERASIONAL PERIODE SEBELUMNYA : No. {preview ? tampilAtauDash(danaSisaNoPreview) : '............'} {preview ? (danaSisaRpPreview > 0 ? fmtRpAngka(danaSisaRpPreview) : 'Rp -') : 'Rp -'}</p>
      <p className="text-[13px] mt-4 text-right [overflow-wrap:anywhere]">Nama Kota, Tanggal, Bulan dan Tahun : {preview ? (kotaTanggalPreview || '........................................') : '........................................'}</p>
      <div className="grid sm:grid-cols-2 gap-4 mt-6 text-center">
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[12px] font-bold">Yang Menyerahkan</div><div className="text-[12px] mt-2 [overflow-wrap:anywhere]">pihak penerima Bantuan Pemerintah Perjuangan Untuk Kesejahteraan Rakyat</div><div className="mt-8 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div><div className="text-[12px] [overflow-wrap:anywhere]">{preview ? tampilAtauDash(preview.penyerahNama) : dots}</div><div className="text-[11px] text-slate-500 mt-1">Nama Terang</div><div className="text-[12px] font-bold mt-2">Ketua/Mewakili</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[12px] font-bold">Yang Menerima</div><div className="text-[12px] mt-2 [overflow-wrap:anywhere]">Pengawas Keuangan SPPG {preview ? tampilAtauDash(String(preview.penerimaNama || '').trim() || String(preview.idSppg || '').trim()) : '............'}</div><div className="mt-4 flex justify-center"><div className="border border-slate-900 px-5 py-4 text-center"><div className="text-[13px] font-extrabold">Materai 10.000</div></div></div><div className="mt-4 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div><div className="text-[12px] [overflow-wrap:anywhere]">{preview ? tampilAtauDash(preview.penerimaNama) : dots}</div><div className="text-[11px] text-slate-500 mt-1">Nama Terang</div></div>
      </div>
      <div className="mt-6 text-center"><div className="text-[12px] font-bold">Mengetahui</div><div className="text-[12px] font-bold mt-1">Kepala SPPG {preview ? tampilAtauDash(preview.mengetahuiNama) : '............'}</div><div className="mt-8 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div><div className="text-[12px] [overflow-wrap:anywhere]">{preview ? tampilAtauDash(preview.mengetahuiNama) : dots}</div><div className="text-[11px] text-slate-500 mt-1">Nama Terang</div></div>
    </div>
    {/* Step 16 — Riwayat Dokumen Ini: hanya baca dari Log Aktivitas, per 1 kuitansi yang dipilih */}
    <div className="card p-4 mt-4">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Riwayat Dokumen Ini</h3>
      {!previewRec ? <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Pilih 1 kuitansi untuk melihat riwayatnya.</p> : <>
        <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Nomor: {riwayatNomor || '-'}</p>
        <div className="mt-3">
          {riwayatRows.map((row: any) => (
            <div key={row.label} className="rounded-xl border border-slate-200 p-3 mt-2">
              <p className="text-[12px] font-extrabold [overflow-wrap:anywhere]">{row.label}</p>
              {!row.log ? <p className="text-[12px] mt-1 [overflow-wrap:anywhere]">-</p> : <div className="text-[12px] mt-1 [overflow-wrap:anywhere]">
                <p>Tanggal + Jam: {riwayatTanggalJam(row.log)}</p>
                <p>Aksi: {riwayatAksiTampil(row.log)}</p>
                <p>Oleh: {riwayatOleh(row.log)}</p>
                <p>Keterangan: {riwayatKeterangan(row.log, row.label)}</p>
              </div>}
            </div>
          ))}
        </div>
        <p className="text-[12px] mt-3 [overflow-wrap:anywhere]">Status saat ini: {riwayatStatusSaatIni || '-'} • Terakhir diubah: {riwayatTerakhirDiubah || '-'}</p>
      </>}
    </div>
    <p className="text-[11px] text-slate-500 mt-3 text-center [overflow-wrap:anywhere]">Step 6 — Form input + Simpan Draf + Daftar/Edit/Hapus Draf + Pratinjau terisi + Setujui dan Kunci + Batalkan Persetujuan + Filter Tanggal Awal/Akhir &amp; Cari + Ringkasan sesuai filter + Unduh Excel Rekap sesuai filter. Pembatalan persetujuan mengembalikan status ke Draf dan dicatat di Log Aktivitas. Belum ada jurnal / posting.</p>
  </section>;
}
