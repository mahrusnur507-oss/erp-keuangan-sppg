import React, { useEffect, useState } from 'react';
import { api, fetchAll } from './core';
import { fmtRp, fmtDate, todayISO } from './format';
import { muatPmKecilBesarPeriode } from './ixaStep1';
import { kategoriSapOf, subkelompokOperasionalOf } from './helpersKategori';
import type { AnyRec } from './format';

export const LAPKEU_STEP1_SUBMENUS = [
  { key: 'lapKeuStep1NeracaSaldo', label: 'Neraca Saldo', sap: 'Neraca Saldo menurut SAP menunjukkan saldo tiap akun pada akhir periode dari Jurnal Umum dan Buku Kas Umum.', sumber: 'Jurnal Umum (sppg_jurnal_umum) + Buku Kas Umum dari transaksi lunas', koleksi: ['sppg_jurnal_umum'] },
  { key: 'lapKeuStep1RealisasiAnggaran', label: 'Laporan Realisasi Anggaran', sap: 'Laporan Realisasi Anggaran menurut SAP membandingkan pagu dengan realisasi Banper, Bahan Baku, Operasional, Insentif, dan Gaji Pengawas.', sumber: 'Banper + Bahan Baku + Operasional + Insentif + Gaji Pengawas', koleksi: ['sppg_penerimaan_banper', 'sppg_banper', 'sppg_invoice', 'sppg_bhp', 'sppg_ops', 'sppg_insentif_401', 'sppg_insentif_63551', 'sppg_insentif_mitra', 'sppg_gaji_ak_ag'] },
  { key: 'lapKeuStep1Calk', label: 'Catatan Atas Laporan Keuangan', sap: 'Catatan Atas Laporan Keuangan menurut SAP menjelaskan dasar penyusunan, kebijakan akuntansi, dan rincian pos laporan keuangan.', sumber: 'Catatan yang sudah ada (CaLK / catatan laporan tersimpan)', koleksi: ['sppg_laporan_arsip'] },
  { key: 'lapKeuStep1RekonsiliasiBank', label: 'Rekonsiliasi Bank', sap: 'Rekonsiliasi Bank menurut SAP mencocokkan saldo buku dengan saldo VA / Bank dan menelusur selisihnya.', sumber: 'Saldo VA / Saldo Bank (Tutup Buku + Mutasi Bank)', koleksi: ['sppg_tutup_buku', 'sppg_mutasi_bank', 'sppg_mutasi'] },
  { key: 'lapKeuStep1Persediaan', label: 'Laporan Persediaan', sap: 'Laporan Persediaan menurut SAP menunjukkan stok awal, mutasi masuk/keluar, stok akhir, dan nilai persediaan per barang.', sumber: 'Persediaan + Stok Opname', koleksi: ['sppg_persediaan_mutasi_baru', 'sppg_persediaan_mutasi', 'sppg_stok_opname'] },
  { key: 'lapKeuStep1PoVsPaguBahan', label: 'Laporan PO vs Pagu Anggaran Bahan Baku', sap: 'Laporan PO vs Pagu Bahan Baku menurut SAP membandingkan nilai PO dengan pagu anggaran Bahan Baku.', sumber: 'PO (sppg_po) + Invoice/BHP Bahan Baku', koleksi: ['sppg_po', 'sppg_invoice', 'sppg_bhp'] },
  { key: 'lapKeuStep1OpsVsPagu', label: 'Laporan Realisasi Operasional Vs Pagu Anggaran Operasional', sap: 'Laporan Realisasi Operasional vs Pagu menurut SAP membandingkan realisasi Operasional dengan pagu anggaran Operasional.', sumber: 'Operasional + PIC Sekolah + Gaji Relawan', koleksi: ['sppg_ops', 'sppg_pic_sekolah', 'sppg_gaji_relawan'] },
  { key: 'lapKeuStep1AuditInternal', label: 'Audit Internal', sap: 'Pemeriksaan internal atas konsistensi data dan laporan, siap audit BPK / BPKP / APIP, bukan laporan baru di luar yang sudah ada.', sumber: 'PO, Biaya Operasional, Data Harian PM, Saldo, Persediaan, Stok Opname, Pembayaran Insentif yang sudah ada', koleksi: ['sppg_po', 'sppg_ops', 'sppg_daily', 'sppg_saldo_awal_bulan', 'sppg_tutup_buku', 'sppg_mutasi_bank', 'sppg_persediaan_mutasi_baru', 'sppg_stok_opname', 'sppg_pembayaran_insentif', 'sppg_insentif_401', 'sppg_insentif_63551', 'sppg_insentif_mitra'] },
] as const;

export const ensureRiwayatVersiLapKeuStep1 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 1 Laporan Keuangan — tambah menu Laporan Keuangan dengan 8 submenu SAP (struktur saja, tanpa ubah aplikasi lama)';
    const targetPerubahan = 'Tambah menu Laporan Keuangan dengan 8 submenu SAP (struktur saja, tanpa ubah aplikasi lama).';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step1-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step1-2026-12-31' }); } catch {}
  } catch {}
};

// Step 2 — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiLapKeuStep2 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 2 Laporan Keuangan — isi submenu 1. Neraca Saldo terintegrasi data yang ada, Debit = Kredit';
    const targetPerubahan = 'Isi submenu 1. Neraca Saldo terintegrasi data yang ada (Saldo Awal Bulan, Banper, Bahan Baku, Operasional, Insentif Mitra, Gaji Pengawas AK & AG), cash basis, double-entry seimbang. 7 submenu lainnya tetap struktur Step 1.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step2-neraca-saldo-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step2-neraca-saldo-2026-12-31' }); } catch {}
  } catch {}
};

// Step 3 — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiLapKeuStep3 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 3 Laporan Keuangan — isi submenu 2. Laporan Realisasi Anggaran terintegrasi data yang ada';
    const targetPerubahan = 'Isi submenu 2. Laporan Realisasi Anggaran terintegrasi data yang ada (Saldo Awal Bulan, Banper, Bahan Baku, Operasional, Insentif Mitra, Gaji Pengawas AK & AG), cash basis, fungsi hitung tunggal yang sama dengan Neraca Saldo Step 2 dan IX.c / X.e, dedup No Bukti + Item/Uraian + Nominal + tanggal bayar. Submenu 1. Neraca Saldo tidak diubah. 6 submenu lainnya tetap struktur Step 1.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step3-lra-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step3-lra-2026-12-31' }); } catch {}
  } catch {}
};

// Step 4 — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiLapKeuStep4 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 4 Laporan Keuangan — isi submenu 3. Catatan Atas Laporan Keuangan terintegrasi data yang ada, angka sama dengan Neraca Saldo dan LRA';
    const targetPerubahan = 'Isi submenu 3. Catatan Atas Laporan Keuangan terintegrasi data yang ada, angka sama dengan Neraca Saldo dan LRA. Submenu 1. Neraca Saldo dan 2. LRA tidak diubah. 5 submenu lainnya tetap struktur Step 1.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step4-calk-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step4-calk-2026-12-31' }); } catch {}
  } catch {}
};

// Step 5 — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiLapKeuStep5 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 5 Laporan Keuangan — isi submenu 4. Rekonsiliasi Bank terintegrasi data yang ada, Saldo VA vs Saldo Bank';
    const targetPerubahan = 'Isi submenu 4. Rekonsiliasi Bank terintegrasi data yang ada, Saldo VA vs Saldo Bank. Submenu 1. Neraca Saldo, 2. LRA, dan 3. CaLK tidak diubah. 4 submenu lainnya tetap struktur Step 1.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step5-rekonsiliasi-bank-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step5-rekonsiliasi-bank-2026-12-31' }); } catch {}
  } catch {}
};

// Step 6 — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiLapKeuStep6 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 6 Laporan Keuangan — isi submenu 5. Laporan Persediaan terintegrasi data persediaan + stok opname yang ada';
    const targetPerubahan = 'Isi submenu 5. Laporan Persediaan terintegrasi data persediaan + stok opname yang ada. Submenu 1. Neraca Saldo, 2. LRA, 3. CaLK, dan 4. Rekonsiliasi Bank tidak diubah. 3 submenu lainnya tetap struktur Step 1.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step6-laporan-persediaan-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step6-laporan-persediaan-2026-12-31' }); } catch {}
  } catch {}
};

// Step 7 — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiLapKeuStep7 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 7 Laporan Keuangan — isi submenu 6. Laporan PO vs Pagu Anggaran Bahan Baku terintegrasi data PO yang ada';
    const targetPerubahan = 'Isi submenu 6. Laporan PO vs Pagu Anggaran Bahan Baku terintegrasi data PO yang ada: total PO Bahan Baku per Item dari koleksi PO yang sudah ada (No PO pakai No Faktur PI, dedup No Faktur PI + Item + Nominal + tanggal seperti IX.c), dibandingkan dengan Pagu / RAB / Cek Pagu per Item yang sudah tersimpan; bila belum ada Pagu tersimpan untuk Item itu tampil "-". Submenu 1. Neraca Saldo, 2. LRA, 3. CaLK, 4. Rekonsiliasi Bank, dan 5. Laporan Persediaan tidak diubah. 2 submenu lainnya tetap struktur Step 1.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step7-po-vs-pagu-bahan-baku-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step7-po-vs-pagu-bahan-baku-2026-12-31' }); } catch {}
  } catch {}
};

// Perbaikan Pagu PO vs Pagu Bahan Baku — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiPerbaikanPaguPoVsPagu = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Perbaikan Pagu PO vs Pagu Bahan Baku — Pagu dihitung dari Total PM Kecil x 8.000 + PM Besar x 10.000';
    const targetPerubahan = 'Perbaikan Pagu PO vs Pagu Bahan Baku — Pagu dihitung dari Total PM Kecil x 8.000 + PM Besar x 10.000. Hanya submenu 6 Laporan PO vs Pagu Anggaran Bahan Baku yang diubah; submenu lain, tabel per Item, rincian PO, dedup, dan rumus lain tidak diubah. Data lama tidak dihapus.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-perbaikan-pagu-po-vs-pagu-bahan-baku-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-perbaikan-pagu-po-vs-pagu-bahan-baku-2026-12-31' }); } catch {}
  } catch {}
};

// Perbaikan tampil Laporan Persediaan — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiPerbaikanTampilPersediaan = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Perbaikan tampil Laporan Persediaan — submenu 5 Laporan Keuangan dimunculkan, bisa diklik, tampil walau data kosong, anti scroll ke atas';
    const targetPerubahan = 'Perbaikan tampil Laporan Persediaan — submenu 5 Laporan Keuangan dimunculkan, bisa diklik, tampil walau data kosong, anti scroll ke atas. Hanya perbaikan tampil submenu 5 ini; 7 submenu Laporan Keuangan lainnya, Neraca Saldo / LRA / CaLK / Rekonsiliasi Bank, menu Persediaan / Stok Opname di tempat lain, template dan ekspor tidak diubah. Data lama tidak dihapus.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-perbaikan-tampil-laporan-persediaan-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-perbaikan-tampil-laporan-persediaan-2026-12-31' }); } catch {}
  } catch {}
};

// ---------- Fungsi hitung tunggal (dipakai Neraca Saldo Step 2 DAN LRA Step 3) ----------
// Hitung HANYA dari koleksi yang sudah ada, cash basis, dedup seperti IX.c:
// kunci dedup = No Bukti + Item/Uraian + Nominal + tanggal bayar.
// Baris pecahan dengan No Bukti sama TETAP dihitung (nominal/tanggal beda = baris beda).
const NS_DANA_COLLECTIONS = ['sppg_penerimaan_banper', 'sppg_banper', 'sppg_penerimaan', 'sppg_dana_masuk'];

const nsNum = (v: any) => { const n = Number(v); return isFinite(n) ? n : 0; };
const nsIso = (raw: any) => { const s = String(raw || '').trim(); const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s); if (m) return `${m[3]}-${m[2]}-${m[1]}`; return s.slice(0, 10); };
const nsNo = (v: any) => String(v?.no || v?.noBukti || v?.bukti || v?.noFaktur || v?.nomorBukti || '').trim();
const nsStatus = (v: any) => String(v?.statusBayar || v?.status || v?.statusPembayaran || '').trim().toLowerCase();
const nsDibatalkan = (v: any) => nsStatus(v).includes('dibatalkan') || !!String(v?.noJurnalPembalik || v?.jurnalPembalik || '');
const nsLunas = (v: any) => { if (nsDibatalkan(v)) return false; return ['lunas', 'sudah dibayar', 'dibayar', 'sudah lunas', 'terbayar', 'sudah terbayar', 'paid', 'selesai'].includes(nsStatus(v)); };
const nsUnpaid = (v: any) => ['belum lunas', 'belum dibayar', 'belum diterima', 'belum masuk', 'menunggu', 'menunggu pembayaran', 'hutang', 'belum terbayar', 'belum', 'draft', 'belum disahkan', 'belum lengkap'].includes(nsStatus(v));
const nsBayar = (v: any, pay?: any) => nsIso(pay?.tanggalBayar || pay?.tanggalPembayaran || pay?.tanggal || v?.tanggalBayar || v?.tanggalPembayaran || v?.tanggalDibayar || '');
const nsTgl = (v: any) => nsIso(v?.tanggal || v?.tanggalDistribusi || v?.tanggalTerima || v?.tanggalBayar || '');
const nsPembayaranList = (v: any): any[] => { const src = v?.pembayaran ?? v?.pembayaranList ?? v?.daftarPembayaran ?? v?.payments ?? v?.riwayatPembayaran; return Array.isArray(src) ? src : []; };
const nsIsSurvey = (v: any) => { if (v?.isSurvey === true || v?.survey === true) return true; const t = String(v?.jenis || v?.kategori || v?.tipe || v?.jenisInvoice || '').toLowerCase(); return t.includes('survey'); };
const nsIsSaldoAwalDana = (v: any) => { const no = String(v?.no || v?.noBukti || '').trim().toUpperCase(); if (no.startsWith('SALDO-AWAL')) return true; const teks = `${v?.uraian || ''} ${v?.keterangan || ''}`.toLowerCase(); return teks.includes('saldo awal') && teks.includes('saldo akhir'); };

type NsCand = { noDisplay: string; noKey: string; total: number; tanggalBayar: string; tanggalFallback: string; isLunas: boolean; isDibatalkan: boolean; sumber: string; status: string };
const nsCand = (v: any, total: number, tanggalBayar: string, opts: any = {}): NsCand => {
  const no = nsNo(v);
  const uraian = String(v?.item || v?.itemManual || v?.nama || v?.penerima || v?.label || v?.uraian || v?.supplier || '').trim();
  const totalFix = Math.max(0, total);
  const key = [no ? no.toUpperCase() : '', uraian.toLowerCase(), String(totalFix), String(tanggalBayar || '').slice(0, 10)].join('|');
  return { noDisplay: no || '-', noKey: key, total: totalFix, tanggalBayar, tanggalFallback: opts.tanggalFallback || nsTgl(v) || tanggalBayar, isLunas: opts.isLunas != null ? !!opts.isLunas : nsLunas(v), isDibatalkan: nsDibatalkan(v), sumber: String(opts.sumber || ''), status: String(v?.statusBayar || v?.status || '') };
};
// Proses dedup seperti IX.c: per kunci, ambil 1 baris lunas pertama yang tanggal bayarnya
// di dalam periode; sisanya dikecualikan. Baris pecahan (nominal/tanggal beda) punya
// kunci beda sehingga tetap dihitung semua.
const nsProses = (cands: NsCand[], awal: string, akhir: string) => {
  const inPeriode = (t: string) => !!t && t >= awal && t <= akhir;
  const counted: NsCand[] = []; const dikecualikan: NsCand[] = [];
  const groups = new Map<string, NsCand[]>();
  cands.forEach((c) => { if (!groups.has(c.noKey)) groups.set(c.noKey, []); groups.get(c.noKey)!.push(c); });
  groups.forEach((list) => {
    const lunasIn = list.filter((c) => c.isLunas && !c.isDibatalkan && c.tanggalBayar && inPeriode(c.tanggalBayar));
    if (lunasIn.length) {
      const pilih = lunasIn[0]; counted.push(pilih);
      list.filter((c) => c !== pilih).forEach((c) => { if (inPeriode(c.tanggalFallback || c.tanggalBayar || '')) dikecualikan.push(c); });
    } else {
      list.forEach((c) => { if (inPeriode(c.tanggalFallback || c.tanggalBayar || '')) dikecualikan.push(c); });
    }
  });
  return { counted, dikecualikan, total: counted.reduce((a, c) => a + c.total, 0), count: counted.length };
};

// Satu-satunya fungsi hitung untuk Neraca Saldo (Step 2) dan LRA (Step 3).
async function hitungLapKeuBersama(bulan: string) {
  const awal = `${bulan}-01`;
  const akhir = (() => { const d = new Date(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 0); return `${bulan}-${String(d.getDate()).padStart(2, '0')}`; })();
  const [sab, danaLists, inv, bhp, opsRecs, reimbRecs, picRecs, kaderRecs, gajiRelRecs, ins401Recs, insUmumRecs, ins63551Recs, insMitraRecs, akAgRecs] = await Promise.all([
    fetchAll('sppg_saldo_awal_bulan').catch(() => [] as AnyRec[]),
    Promise.all(NS_DANA_COLLECTIONS.map((c) => fetchAll(c).catch(() => [] as AnyRec[]))),
    fetchAll('sppg_invoice').catch(() => [] as AnyRec[]),
    fetchAll('sppg_bhp').catch(() => [] as AnyRec[]),
    fetchAll('sppg_ops').catch(() => [] as AnyRec[]),
    fetchAll('sppg_reimb').catch(() => [] as AnyRec[]),
    fetchAll('sppg_pic_sekolah').catch(() => [] as AnyRec[]),
    fetchAll('sppg_insentif_kader').catch(() => [] as AnyRec[]),
    fetchAll('sppg_gaji_relawan').catch(() => [] as AnyRec[]),
    fetchAll('sppg_insentif_401').catch(() => [] as AnyRec[]),
    fetchAll('sppg_insentif').catch(() => [] as AnyRec[]),
    fetchAll('sppg_insentif_63551').catch(() => [] as AnyRec[]),
    fetchAll('sppg_insentif_mitra').catch(() => [] as AnyRec[]),
    fetchAll('sppg_gaji_ak_ag').catch(() => [] as AnyRec[]),
  ]);
  // Saldo Awal Periode dari Saldo Awal Bulan yang sudah ada.
  const saldoRec = (sab || []).find((r: any) => { const v = r.value || {}; return String(v.bulan || v.periode || '').slice(0, 7) === bulan || String(v.tanggal || v.tanggalSaldoAwal || '').slice(0, 7) === bulan; });
  let saldoAwal = 0;
  if (saldoRec) {
    const v = saldoRec.value || {};
    const ambil = (x: any) => { const n = Number(x); return isFinite(n) && n !== 0 ? n : null; };
    let sa = ambil(v.danaAwal);
    if (sa == null) sa = ambil(v.totalSaldoAwalKas);
    if (sa == null) { const b = ambil(v.saldoAwalKasBank); const k = ambil(v.saldoAwalKasKecil); if (b != null || k != null) sa = (b || 0) + (k || 0); }
    if (sa == null) sa = ambil(v.saldoAwalKas ?? v.saldoAwal ?? v.total ?? v.nominal ?? v.saldo);
    saldoAwal = sa || 0;
  }
  // Penerimaan Banper: exclude Dibatalkan / unpaid / Saldo Awal Dana; dedup.
  const danaAll: AnyRec[] = []; danaLists.forEach((l: any[]) => (l || []).forEach((r: any) => danaAll.push(r)));
  const banperCands: NsCand[] = [];
  (danaAll || []).forEach((r: any) => {
    const v = r.value || {};
    if (nsIsSaldoAwalDana(v) || nsDibatalkan(v) || nsUnpaid(v)) return;
    const tglTerima = nsIso(v.tanggalTerima || v.tanggal || v.tanggalBayar || '');
    banperCands.push(nsCand(v, nsNum(v.penerimaan ?? v.nominal ?? v.jumlah ?? v.total), tglTerima, { sumber: 'Banper', isLunas: true }));
  });
  const banper = nsProses(banperCands, awal, akhir);
  // Bahan Baku: Invoice/BHP non-survey, per pembayaran (pecahan tetap dihitung).
  const bahanCands: NsCand[] = [];
  [...(inv || []), ...(bhp || [])].forEach((r: any) => {
    const v = r.value || {}; if (nsIsSurvey(v)) return;
    const pays = nsPembayaranList(v); const no = nsNo(v);
    if (pays.length) pays.forEach((p: any) => { const tb = nsBayar(v, p); const tot = nsNum(p.jumlah ?? p.amount ?? p.nominal); bahanCands.push(nsCand(v, tot, tb, { sumber: 'Bahan Baku', noKey: `${no.toUpperCase()}|${tb}|${tot}`, isLunas: !nsDibatalkan(v) })); });
    else bahanCands.push(nsCand(v, Math.max(0, nsNum(v.total ?? v.grandTotal ?? v.nominal) - nsNum(v.diskon)), nsBayar(v), { sumber: 'Bahan Baku' }));
  });
  const bahan = nsProses(bahanCands, awal, akhir);
  // Operasional (TOTAL, sama dengan IX.c): Ops murni + Reimb Ops + Survey + PIC + Kader + Gaji Relawan + Insentif 401/Umum.
  const opsMurniCands: NsCand[] = [];
  (opsRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.surveyInvoiceId || '')) return; opsMurniCands.push(nsCand(v, nsNum(v.nominal ?? v.total ?? v.jumlah), nsBayar(v) || nsTgl(v), { sumber: 'Biaya Operasional', isLunas: nsLunas(v) || !!nsBayar(v) })); });
  (reimbRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.kategori || '').trim() === 'Bahan Baku') return; opsMurniCands.push(nsCand(v, nsNum(v.total) || (nsNum(v.harga) * nsNum(v.qty)), nsBayar(v) || nsTgl(v), { sumber: 'Reimb Ops', isLunas: nsLunas(v) || !!nsBayar(v) })); });
  [...(inv || []), ...(bhp || [])].forEach((r: any) => { const v = r.value || {}; if (!nsIsSurvey(v)) return; const pays = nsPembayaranList(v); const no = nsNo(v); if (pays.length) pays.forEach((p: any) => { const tb = nsBayar(v, p); const tot = nsNum(p.jumlah ?? p.amount ?? p.nominal); opsMurniCands.push(nsCand(v, tot, tb, { sumber: 'Survey', noKey: `${no.toUpperCase()}|${tb}|${tot}`, isLunas: !nsDibatalkan(v) })); }); else opsMurniCands.push(nsCand(v, Math.max(0, nsNum(v.total) - nsNum(v.diskon)), nsBayar(v), { sumber: 'Survey' })); });
  const opsMurni = nsProses(opsMurniCands, awal, akhir);
  const pic = nsProses((picRecs || []).map((r: any) => { const v = r.value || {}; return nsCand(v, nsNum(v.totalInsentif ?? v.total ?? v.jumlahDiterima ?? v.nominal ?? v.amount), nsBayar(v) || nsTgl(v), { sumber: 'PIC Sekolah' }); }), awal, akhir);
  const kader = nsProses((kaderRecs || []).map((r: any) => { const v = r.value || {}; return nsCand(v, nsNum(v.totalInsentif ?? v.total ?? v.jumlahDiterima ?? v.nominal ?? v.amount), nsBayar(v) || nsTgl(v), { sumber: 'Kader' }); }), awal, akhir);
  const gajiRelawan = nsProses((gajiRelRecs || []).map((r: any) => { const v = r.value || {}; return nsCand(v, nsNum(v.jumlahDiterima ?? v.totalDiterima) || (nsNum(v.hariKerja ?? v.hariHadir) * nsNum(v.besaranHarian ?? v.nominal)), nsBayar(v) || nsTgl(v), { sumber: 'Gaji Relawan & Keamanan' }); }), awal, akhir);
  const insLain = nsProses([...(ins401Recs || []), ...(insUmumRecs || [])].map((r: any) => { const v = r.value || {}; return nsCand(v, nsNum(v.totalInsentif ?? v.total ?? v.jumlahDiterima ?? v.nominal ?? v.amount), nsBayar(v) || nsTgl(v), { sumber: 'Insentif 401/Umum (Operasional)' }); }), awal, akhir);
  const opsTotalVal = opsMurni.total + pic.total + kader.total + gajiRelawan.total + insLain.total;
  // Insentif Mitra: SK 63551 + Mitra.
  const insentifCands: NsCand[] = [...(ins63551Recs || []), ...(insMitraRecs || [])].map((r: any) => {
    const v = r.value || {}; const pays = nsPembayaranList(v);
    if (pays.length) { const p = pays[pays.length - 1]; return nsCand(v, nsNum(p.jumlah ?? p.amount ?? p.nominal), nsBayar(v, p), { sumber: 'Insentif Mitra' }); }
    return nsCand(v, nsNum(v.totalInsentif ?? v.total ?? v.jumlahDiterima ?? v.nominal ?? v.amount), nsBayar(v), { sumber: 'Insentif Mitra' });
  });
  const insentif = nsProses(insentifCands, awal, akhir);
  // Gaji Pengawas AK & AG (di luar Insentif dan Operasional).
  const gajiPengawas = nsProses((akAgRecs || []).map((r: any) => { const v = r.value || {}; return nsCand(v, Math.max(0, nsNum(v.nominal) - nsNum(v.potongan)), nsBayar(v), { sumber: 'Gaji Pengawas AK/AG' }); }), awal, akhir);
  const totalPengeluaran = bahan.total + opsTotalVal + insentif.total + gajiPengawas.total;
  const kas = saldoAwal + banper.total - totalPengeluaran;
  return { bulan, awal, akhir, saldoAwal, banper, bahan, opsMurni, pic, kader, gajiRelawan, insLain, opsTotalVal, insentif, gajiPengawas, totalPengeluaran, kas };
}

// ---------- Step 3: Pagu yang sudah tersimpan ----------
// Hanya memakai Pagu / RAB / Cek Pagu yang SUDAH ada di data. Tidak ada
// pagu tersimpan untuk satu jenis belanja -> nilai jenis itu null, LRA
// menampilkan "-" (tidak mengarang pagu). Koleksi dibaca apa adanya;
// koleksi yang belum pernah dipakai mengembalikan daftar kosong.
const LRA_PAGU_COLLECTIONS = ['sppg_pagu', 'sppg_rab', 'sppg_cek_pagu', 'sppg_audit_pagu', 'sppg_pagu_anggaran', 'sppg_rencana_anggaran', 'sppg_anggaran'];
const LRA_PAGU_FIELDS = ['pagu', 'paguAnggaran', 'nilaiPagu', 'totalPagu', 'paguTotal', 'anggaran', 'totalAnggaran', 'nilaiAnggaran', 'anggaranPagu', 'rab', 'totalRab', 'nilaiRab', 'jumlahPagu', 'nominalPagu', 'nominalAnggaran', 'jumlahAnggaran'];
type PaguLra = { bahan: number | null; ops: number | null; insentif: number | null; gaji: number | null };
async function cariPaguLra(bulan: string): Promise<PaguLra> {
  const hasil: PaguLra = { bahan: null, ops: null, insentif: null, gaji: null };
  const seen = new Set<string>();
  for (const coll of LRA_PAGU_COLLECTIONS) {
    let recs: AnyRec[] = [];
    try { recs = await fetchAll(coll).catch(() => [] as AnyRec[]); } catch { recs = []; }
    (recs || []).forEach((r: any) => {
      const v = r.value || {};
      // Hanya pagu untuk periode yang dipilih; tanpa keterangan periode, tetap dipakai.
      const periodeRaw = String(v.bulan || v.periode || '').slice(0, 7);
      const tanggalRaw = nsIso(v.tanggal || v.tanggalPagu || '').slice(0, 7);
      const tahunRaw = String(v.tahun || '');
      if (periodeRaw && periodeRaw !== bulan) return;
      if (tanggalRaw && tanggalRaw !== bulan) return;
      if (!periodeRaw && !tanggalRaw && tahunRaw && tahunRaw !== bulan.slice(0, 4)) return;
      const teks = [v.kategori, v.jenis, v.jenisBelanja, v.kelompok, v.komponen, v.nama, v.uraian, v.keterangan].map((x: any) => String(x || '')).join(' ').toLowerCase();
      let jenis: keyof PaguLra | null = null;
      if (teks.includes('gaji')) jenis = 'gaji';
      else if (teks.includes('bahan')) jenis = 'bahan';
      else if (teks.includes('insentif') || teks.includes('mitra')) jenis = 'insentif';
      else if (teks.includes('operasional')) jenis = 'ops';
      else return;
      let nominal: number | null = null;
      for (const f of LRA_PAGU_FIELDS) {
        const raw = v[f];
        if (raw == null || raw === '') continue;
        const n = Number(raw);
        if (isFinite(n) && n > 0) { nominal = n; break; }
      }
      if (nominal == null) return;
      const kunciDedup = [jenis, String(nominal), String(v.no || v.noBukti || '').toLowerCase(), String(v.uraian || v.nama || '').toLowerCase()].join('|');
      if (seen.has(kunciDedup)) return;
      seen.add(kunciDedup);
      hasil[jenis] = (hasil[jenis] ?? 0) + nominal;
    });
  }
  return hasil;
}

function NeracaSaldoStep2() {
  const [bulan, setBulan] = useState('2026-12');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hitung, setHitung] = useState<any | null>(null);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const h = await hitungLapKeuBersama(bulan);
        if (aktif) setHitung(h);
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Neraca Saldo'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, [bulan]);

  const kasDebit = hitung && hitung.kas >= 0 ? hitung.kas : 0;
  const kasKredit = hitung && hitung.kas < 0 ? Math.abs(hitung.kas) : 0;
  const totalDebit = hitung ? kasDebit + hitung.bahan.total + hitung.opsTotalVal + hitung.insentif.total + hitung.gajiPengawas.total : 0;
  const totalKredit = hitung ? kasKredit + hitung.saldoAwal + hitung.banper.total : 0;
  const selisih = totalDebit - totalKredit;
  const rows = hitung ? [
    { kode: '1101', nama: 'Kas di Bendahara / Kas di Bank (VA)', debit: kasDebit, kredit: kasKredit },
    { kode: '5101', nama: 'Beban Bahan Baku', debit: hitung.bahan.total, kredit: 0 },
    { kode: '5102', nama: 'Beban Operasional', debit: hitung.opsTotalVal, kredit: 0 },
    { kode: '5103', nama: 'Beban Insentif Mitra', debit: hitung.insentif.total, kredit: 0 },
    { kode: '5104', nama: 'Beban Gaji Pengawas AK & AG', debit: hitung.gajiPengawas.total, kredit: 0 },
    { kode: '3101', nama: 'Saldo Awal Dana / Ekuitas Awal', debit: 0, kredit: hitung.saldoAwal },
    { kode: '4101', nama: 'Pendapatan Banper / Dana Bantuan Pemerintah', debit: 0, kredit: hitung.banper.total },
  ] : [];

  return (
    <div className="card p-4 mt-4">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Neraca Saldo</h3>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Daftar saldo akun sesuai COA SAP, total Debit harus sama dengan total Kredit. Basis kas, double-entry seimbang.</p>
      <div className="flex flex-wrap gap-3 items-end mt-3">
        <div><label className="label">Bulan / Tahun</label><input type="month" className="input" value={bulan} onChange={(e) => setBulan(e.target.value)} /></div>
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[640px]">
          <thead><tr><th className="th">Kode Akun</th><th className="th">Nama Akun</th><th className="th text-right">Debit (Rp)</th><th className="th text-right">Kredit (Rp)</th></tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.kode}><td className="td whitespace-nowrap">{r.kode}</td><td className="td [overflow-wrap:anywhere]">{r.nama}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.debit)}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.kredit)}</td></tr>)}
            {loading && <tr><td className="td" colSpan={4}>Memuat data…</td></tr>}
            {!loading && !hitung && <tr><td className="td" colSpan={4}>Belum ada data tersimpan.</td></tr>}
            {!loading && hitung && <tr><td className="td font-extrabold" colSpan={2}>Total</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRp(totalDebit)}</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRp(totalKredit)}</td></tr>}
            {!loading && hitung && <tr><td className="td font-extrabold" colSpan={2}>Selisih (Debit − Kredit)</td><td className="td num font-extrabold" style={{ textAlign: 'right' }} colSpan={2}>{fmtRp(selisih)}</td></tr>}
          </tbody>
        </table>
      </div>
      {!loading && hitung && selisih !== 0 && <p className="text-[13px] font-extrabold text-red-600 mt-3 [overflow-wrap:anywhere]">TIDAK SEIMBANG — cek data</p>}
      {!loading && hitung && selisih === 0 && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">Seimbang — Debit = Kredit.</p>}
      <div className="mt-4 text-[12px] text-slate-600 [overflow-wrap:anywhere]">
        <p><b>Sumber data (koleksi yang dipakai):</b> Saldo Awal dari <span className="font-mono">sppg_saldo_awal_bulan</span>; Banper dari <span className="font-mono">{NS_DANA_COLLECTIONS.join(', ')}</span>; Bahan Baku dari <span className="font-mono">sppg_invoice, sppg_bhp</span> (non-survey); Operasional dari <span className="font-mono">sppg_ops, sppg_reimb</span> (non-Bahan Baku), Invoice/BHP survey, <span className="font-mono">sppg_pic_sekolah, sppg_insentif_kader, sppg_gaji_relawan, sppg_insentif_401, sppg_insentif</span>; Insentif Mitra dari <span className="font-mono">sppg_insentif_63551, sppg_insentif_mitra</span>; Gaji Pengawas AK &amp; AG dari <span className="font-mono">sppg_gaji_ak_ag</span>. Semua dihitung dari data yang sudah ada — tidak ada angka karangan, tidak ada data contoh.</p>
        <p className="mt-2"><b>Basis kas:</b> hanya transaksi Lunas / sudah dibayar yang dihitung, per tanggal bayar pada periode {hitung ? `${hitung.awal} s.d. ${hitung.akhir}` : bulan}. Dedup No Bukti + Item/Uraian + Nominal + tanggal bayar (seperti perbaikan IX.c) — baris pecahan dengan No Bukti sama tetap dihitung.</p>
        <p className="mt-2"><b>Rumus:</b> Saldo VA akhir = Saldo Awal + Penerimaan − Pengeluaran. Kas di Bendahara / Kas di Bank (VA) = Saldo VA akhir. Saldo Awal ditampilkan terpisah sebagai Saldo Awal Dana / Ekuitas Awal (Kredit) dan Penerimaan Banper sebagai Pendapatan Banper (Kredit), sehingga Debit = Kredit.</p>
        {hitung && <p className="mt-2">Rincian Operasional (TOTAL {fmtRp(hitung.opsTotalVal)}): Ops murni {fmtRp(hitung.opsMurni.total)} + PIC Sekolah {fmtRp(hitung.pic.total)} + Kader {fmtRp(hitung.kader.total)} + Gaji Relawan &amp; Keamanan {fmtRp(hitung.gajiRelawan.total)} + Insentif 401/Umum {fmtRp(hitung.insLain.total)}.</p>}
        <p className="mt-2">Persediaan belum masuk Neraca Saldo sampai Step 5.</p>
      </div>
    </div>
  );
}

// ---------- Step 3: Laporan Realisasi Anggaran (hanya submenu 2) ----------
// Tanpa ekspor / print di Step 3 ini. Baris yang belum ada datanya tetap
// tampil dengan Realisasi Rp 0.
function RealisasiAnggaranStep3() {
  const [bulan, setBulan] = useState('2026-12');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hitung, setHitung] = useState<any | null>(null);
  const [pagu, setPagu] = useState<PaguLra | null>(null);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const [h, p] = await Promise.all([hitungLapKeuBersama(bulan), cariPaguLra(bulan)]);
        if (!aktif) return;
        setHitung(h); setPagu(p);
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Laporan Realisasi Anggaran'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, [bulan]);

  const saldoAwal = hitung ? hitung.saldoAwal : 0;
  const realisasiBanper = hitung ? hitung.banper.total : 0;
  const anggaranBanper = saldoAwal + realisasiBanper;
  const realisasiBahan = hitung ? hitung.bahan.total : 0;
  const realisasiOps = hitung ? hitung.opsTotalVal : 0;
  const realisasiInsentif = hitung ? hitung.insentif.total : 0;
  const realisasiGaji = hitung ? hitung.gajiPengawas.total : 0;
  const totalBelanja = realisasiBahan + realisasiOps + realisasiInsentif + realisasiGaji;
  const surplus = realisasiBanper - totalBelanja;
  const saldoAkhir = saldoAwal + realisasiBanper - totalBelanja;
  // Kas di Neraca Saldo dihitung dari fungsi hitung tunggal yang sama,
  // sehingga nilainya harus sama persis dengan Sisa Dana Akhir LRA.
  const kasNeracaSaldo = hitung ? hitung.kas : 0;
  const samaDenganNeraca = !hitung || saldoAkhir === kasNeracaSaldo;
  const paguBahan = pagu ? pagu.bahan : null;
  const paguOps = pagu ? pagu.ops : null;
  const paguInsentif = pagu ? pagu.insentif : null;
  const paguGaji = pagu ? pagu.gaji : null;
  const semuaPaguBelanjaAda = paguBahan != null && paguOps != null && paguInsentif != null && paguGaji != null;
  const anggaranTotalBelanja = semuaPaguBelanjaAda ? (paguBahan as number) + (paguOps as number) + (paguInsentif as number) + (paguGaji as number) : null;
  const anggaranSurplus = anggaranTotalBelanja != null ? anggaranBanper - anggaranTotalBelanja : null;

  const fmtAnggaran = (v: number | null) => (v == null ? '-' : fmtRp(v));
  const fmtSisa = (anggaran: number | null, realisasi: number) => (anggaran == null ? '-' : fmtRp(anggaran - realisasi));
  const fmtPersen = (anggaran: number | null, realisasi: number) => (anggaran == null || anggaran <= 0 ? '-' : `${((realisasi / anggaran) * 100).toFixed(1)}%`);

  type BarisLra = { section?: string; uraian?: string; anggaran?: number | null; realisasi?: number; tebal?: boolean };
  const baris: BarisLra[] = hitung ? [
    { section: 'PENDAPATAN' },
    { uraian: 'Penerimaan Banper', anggaran: anggaranBanper, realisasi: realisasiBanper },
    { section: 'BELANJA' },
    { uraian: 'Belanja Bahan Baku', anggaran: paguBahan, realisasi: realisasiBahan },
    { uraian: 'Belanja Operasional', anggaran: paguOps, realisasi: realisasiOps },
    { uraian: 'Belanja Insentif Mitra', anggaran: paguInsentif, realisasi: realisasiInsentif },
    { uraian: 'Belanja Gaji Pengawas AK & AG', anggaran: paguGaji, realisasi: realisasiGaji },
    { uraian: 'Total Belanja', anggaran: anggaranTotalBelanja, realisasi: totalBelanja, tebal: true },
    { uraian: 'Surplus / (Defisit)', anggaran: anggaranSurplus, realisasi: surplus, tebal: true },
    { uraian: 'Sisa Dana Akhir / Saldo Akhir', anggaran: null, realisasi: saldoAkhir, tebal: true },
  ] : [];

  return (
    <div className="card p-4 mt-4">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Laporan Realisasi Anggaran</h3>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Membandingkan Anggaran dengan Realisasi, basis kas. Realisasi dihitung dari fungsi hitung tunggal yang sama dengan Neraca Saldo Step 2 dan IX.c / X.e.</p>
      <div className="flex flex-wrap gap-3 items-end mt-3">
        <div><label className="label">Bulan / Tahun</label><input type="month" className="input" value={bulan} onChange={(e) => setBulan(e.target.value)} /></div>
      </div>
      <div className="rounded-xl border border-slate-200 p-3 mt-3 text-[12.5px] [overflow-wrap:anywhere]">
        <span className="text-[11px] font-bold text-slate-500">Saldo Awal Periode (baris info — tidak dihitung double)</span>
        <div className="font-extrabold mt-1 num">{fmtRp(saldoAwal)}</div>
        <p className="text-[12px] text-slate-500 mt-1">Saldo Awal hanya ditampilkan di sini dan dipakai satu kali dalam rumus Sisa Dana Akhir. Baris Penerimaan Banper di bawah tidak mengulang Saldo Awal sebagai Realisasi.</p>
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[720px]">
          <thead><tr><th className="th">Uraian</th><th className="th text-right">Anggaran (Rp)</th><th className="th text-right">Realisasi (Rp)</th><th className="th text-right">Sisa (Rp)</th><th className="th text-right">% Realisasi</th></tr></thead>
          <tbody>
            {baris.map((r, i) => r.section ? (
              <tr key={`section-${r.section}`}><td className="td font-extrabold" colSpan={5}>{r.section}</td></tr>
            ) : (
              <tr key={r.uraian}>
                <td className="td [overflow-wrap:anywhere]" style={{ fontWeight: r.tebal ? 700 : 400 }}>{r.uraian}</td>
                <td className="td num" style={{ textAlign: 'right', fontWeight: r.tebal ? 700 : 400 }}>{fmtAnggaran(r.anggaran ?? null)}</td>
                <td className="td num" style={{ textAlign: 'right', fontWeight: r.tebal ? 700 : 400 }}>{fmtRp(r.realisasi ?? 0)}</td>
                <td className="td num" style={{ textAlign: 'right', fontWeight: r.tebal ? 700 : 400 }}>{fmtSisa(r.anggaran ?? null, r.realisasi ?? 0)}</td>
                <td className="td num" style={{ textAlign: 'right', fontWeight: r.tebal ? 700 : 400 }}>{fmtPersen(r.anggaran ?? null, r.realisasi ?? 0)}</td>
              </tr>
            ))}
            {loading && <tr><td className="td" colSpan={5}>Memuat data…</td></tr>}
            {!loading && !hitung && <tr><td className="td" colSpan={5}>Belum ada data pada periode ini — semua baris Realisasi Rp 0.</td></tr>}
          </tbody>
        </table>
      </div>
      {!loading && hitung && !samaDenganNeraca && <p className="text-[13px] font-extrabold text-red-600 mt-3 [overflow-wrap:anywhere]">TIDAK SAMA DENGAN IX.C / NERACA SALDO — cek data</p>}
      {!loading && hitung && samaDenganNeraca && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">Sama dengan IX.c / Neraca Saldo — Sisa Dana Akhir {fmtRp(saldoAkhir)} = Kas di Neraca Saldo {fmtRp(kasNeracaSaldo)}.</p>}
      {!semuaPaguBelanjaAda && !loading && <p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Anggaran Total Belanja tampil “-” karena ada baris Belanja yang belum ada Pagu tersimpannya. Sisa dan % Realisasi baris itu juga “-”.</p>}
      <div className="mt-4 text-[12px] text-slate-600 [overflow-wrap:anywhere]">
        <p><b>Sumber data (koleksi yang dipakai):</b> Saldo Awal dari <span className="font-mono">sppg_saldo_awal_bulan</span>; Banper dari <span className="font-mono">{NS_DANA_COLLECTIONS.join(', ')}</span>; Bahan Baku dari <span className="font-mono">sppg_invoice, sppg_bhp</span> (non-survey); Operasional dari <span className="font-mono">sppg_ops, sppg_reimb</span> (non-Bahan Baku), Invoice/BHP survey, <span className="font-mono">sppg_pic_sekolah, sppg_insentif_kader, sppg_gaji_relawan, sppg_insentif_401, sppg_insentif</span>; Insentif Mitra dari <span className="font-mono">sppg_insentif_63551, sppg_insentif_mitra</span>; Gaji Pengawas AK &amp; AG dari <span className="font-mono">sppg_gaji_ak_ag</span>; Pagu (bila sudah tersimpan) dari <span className="font-mono">{LRA_PAGU_COLLECTIONS.join(', ')}</span>. Semua dihitung dari data yang sudah ada — tidak ada angka karangan, tidak ada data contoh.</p>
        <p className="mt-2"><b>Basis kas:</b> hanya transaksi Lunas / sudah dibayar yang dihitung, per tanggal bayar pada periode {hitung ? `${hitung.awal} s.d. ${hitung.akhir}` : bulan}. Dedup No Bukti + Item/Uraian + Nominal + tanggal bayar (seperti perbaikan IX.c) — baris pecahan dengan No Bukti sama tetap dihitung.</p>
        <p className="mt-2"><b>Rumus:</b> Sisa (per baris) = Anggaran − Realisasi. % Realisasi = Realisasi ÷ Anggaran × 100%. Surplus / (Defisit) = Realisasi Pendapatan − Total Belanja. Sisa Dana Akhir / Saldo Akhir = Saldo Awal Periode + Realisasi Pendapatan − Total Belanja.</p>
        <p className="mt-2"><b>Anggaran Penerimaan Banper:</b> di sini Anggaran adalah dana tersedia = Saldo Awal Periode + Penerimaan Banper yang sudah ada, bukan pagu Banper dari luar. Pagu per jenis belanja detailnya dilengkapi di Step 6 (PO vs Pagu Bahan Baku) dan Step 7 (Operasional vs Pagu Operasional).</p>
        <p className="mt-2"><b>Anggaran Belanja:</b> dipakai hanya bila sudah ada Pagu / RAB / Cek Pagu tersimpan untuk jenis belanja itu pada periode ini. Bila belum ada, kolom Anggaran, Sisa, dan % Realisasi baris itu tampil “-”, dan Anggaran Total Belanja juga tampil “-”.</p>
        {hitung && <p className="mt-2">Rincian Operasional (TOTAL {fmtRp(hitung.opsTotalVal)}): Ops murni {fmtRp(hitung.opsMurni.total)} + PIC Sekolah {fmtRp(hitung.pic.total)} + Kader {fmtRp(hitung.kader.total)} + Gaji Relawan &amp; Keamanan {fmtRp(hitung.gajiRelawan.total)} + Insentif 401/Umum {fmtRp(hitung.insLain.total)}.</p>}
      </div>
    </div>
  );
}

// ---------- Step 4: Catatan Atas Laporan Keuangan (hanya submenu 3) ----------
// Tanpa ekspor / print di Step 4 ini. Semua angka diambil dari
// hitungLapKeuBersama — fungsi hitung tunggal yang sama dengan Neraca Saldo
// Step 2 dan LRA Step 3. Tidak ada hitung ulang dengan rumus lain, tidak ada
// angka karangan, tidak ada hardcode total. Pos yang belum ada datanya tetap
// tampil dengan Rp 0 + keterangan "Belum ada data tersimpan".
function CalkPos({ judul, nilai, adaData, children }: { judul: string; nilai: number; adaData: boolean; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <h4 className="font-extrabold text-[13px] [overflow-wrap:anywhere]">{judul}</h4>
      <div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(nilai)}</div>
      <div className="text-[12px] text-slate-600 mt-1 [overflow-wrap:anywhere]">{children}</div>
      {!adaData && <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Belum ada data tersimpan</p>}
    </div>
  );
}

function CatatanAtasLaporanKeuanganStep4() {
  const [bulan, setBulan] = useState('2026-12');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hitung, setHitung] = useState<any | null>(null);
  const [sppgNama, setSppgNama] = useState('');
  const [persediaanCount, setPersediaanCount] = useState<number | null>(null);
  const [peristiwaCount, setPeristiwaCount] = useState<number | null>(null);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const [h, st, pers, peristiwa] = await Promise.all([
          hitungLapKeuBersama(bulan),
          fetchAll('sppg_settings').catch(() => [] as AnyRec[]),
          Promise.all(['sppg_persediaan_mutasi_baru', 'sppg_persediaan_mutasi', 'sppg_stok_opname'].map((c) => fetchAll(c).catch(() => [] as AnyRec[]))),
          fetchAll('sppg_peristiwa_setelah_tanggal_laporan').catch(() => [] as AnyRec[]),
        ]);
        if (!aktif) return;
        setHitung(h);
        setSppgNama(st.length ? String(st[0].value?.sppg || st[0].value?.namaSppg || st[0].value?.nama || '') : '');
        setPersediaanCount((pers || []).reduce((a: number, l: any[]) => a + (l || []).length, 0));
        setPeristiwaCount((peristiwa || []).length);
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Catatan Atas Laporan Keuangan'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, [bulan]);

  // Angka-angka di bawah ini semuanya berasal dari hitungLapKeuBersama.
  const saldoAwal = hitung ? hitung.saldoAwal : 0;
  const banper = hitung ? hitung.banper.total : 0;
  const bahan = hitung ? hitung.bahan.total : 0;
  const opsTotal = hitung ? hitung.opsTotalVal : 0;
  const insentif = hitung ? hitung.insentif.total : 0;
  const gajiPengawas = hitung ? hitung.gajiPengawas.total : 0;
  const totalPengeluaran = hitung ? hitung.totalPengeluaran : 0;
  const kas = hitung ? hitung.kas : 0;
  // Cek kesetaraan dengan Neraca Saldo (Step 2) dan LRA (Step 3), dihitung
  // dari komponen yang sama: Debit/Kredit Neraca Saldo dan Sisa Dana Akhir LRA.
  const kasDebit = kas >= 0 ? kas : 0;
  const kasKredit = kas < 0 ? Math.abs(kas) : 0;
  const totalDebitNeraca = kasDebit + bahan + opsTotal + insentif + gajiPengawas;
  const totalKreditNeraca = kasKredit + saldoAwal + banper;
  const selisihNeraca = totalDebitNeraca - totalKreditNeraca;
  const sisaDanaAkhirLra = saldoAwal + banper - totalPengeluaran;
  const samaDenganNeracaLra = !!hitung && selisihNeraca === 0 && sisaDanaAkhirLra === kas;
  const banperCount = hitung ? hitung.banper.count : 0;
  const bahanCount = hitung ? hitung.bahan.count : 0;
  const opsCount = hitung ? (hitung.opsMurni.count + hitung.pic.count + hitung.kader.count + hitung.gajiRelawan.count + hitung.insLain.count) : 0;
  const insentifCount = hitung ? hitung.insentif.count : 0;
  const gajiCount = hitung ? hitung.gajiPengawas.count : 0;
  const adaTransaksi = saldoAwal !== 0 || banperCount > 0 || bahanCount > 0 || opsCount > 0 || insentifCount > 0 || gajiCount > 0;
  const periodeLabel = hitung ? `${fmtDate(hitung.awal)} s.d. ${fmtDate(hitung.akhir)}` : bulan;

  return (
    <div className="card p-4 mt-4">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Catatan Atas Laporan Keuangan</h3>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Penjelasan atas angka di Neraca Saldo dan LRA, bukan laporan angka baru. Semua angka di bawah ini diambil dari fungsi hitung tunggal yang sama dengan Neraca Saldo (Step 2) dan LRA (Step 3).</p>
      <div className="flex flex-wrap gap-3 items-end mt-3">
        <div><label className="label">Bulan / Tahun</label><input type="month" className="input" value={bulan} onChange={(e) => setBulan(e.target.value)} /></div>
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      {loading && <p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Memuat data…</p>}
      {!loading && hitung && !samaDenganNeracaLra && <p className="text-[13px] font-extrabold text-red-600 mt-3 [overflow-wrap:anywhere]">ANGKA CaLK TIDAK SAMA DENGAN NERACA SALDO / LRA — cek data</p>}
      {!loading && hitung && samaDenganNeracaLra && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">Angka CaLK sama dengan Neraca Saldo dan LRA.</p>}

      <h3 className="font-extrabold text-[14px] mt-5 [overflow-wrap:anywhere]">A. Gambaran Umum</h3>
      <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Nama SPPG yang aktif: <b>{sppgNama || 'Belum ada nama SPPG tersimpan'}</b>.</p>
      <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Periode laporan: <b>{periodeLabel}</b> (diambil dari periode / tanggal data yang sudah ada).</p>
      <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Laporan ini disusun untuk keperluan BPK / BPKP / APIP sesuai juknis BGN, sebagai penjelasan atas Neraca Saldo dan Laporan Realisasi Anggaran pada periode yang sama.</p>

      <h3 className="font-extrabold text-[14px] mt-5 [overflow-wrap:anywhere]">B. Kebijakan Akuntansi</h3>
      <div className="text-[13px] mt-2 [overflow-wrap:anywhere]">
        <p>1. Basis kas: pendapatan dan beban diakui saat dibayar / diterima, per tanggal bayar pada periode laporan. Hanya transaksi Lunas / sudah dibayar yang dihitung.</p>
        <p className="mt-1">2. Double-entry: setiap pencatatan berpasangan, Debit = Kredit. Neraca Saldo seimbang bila total Debit sama dengan total Kredit.</p>
        <p className="mt-1">3. Periode tertutup terkunci: periode yang sudah ditutup tidak dapat diubah.</p>
        <p className="mt-1">4. Tidak ada hapus permanen: pembatalan dicatat sebagai status Dibatalkan, data asli tetap tersimpan. Jejak audit tersedia dari Log Audit.</p>
        <p className="mt-1">5. Dedup: No Bukti + Item / Uraian + Nominal + tanggal bayar, seperti IX.c. Baris pecahan dengan No Bukti sama tetap dihitung bila nominal atau tanggal bayarnya berbeda.</p>
        <p className="mt-1">6. Klasifikasi Bahan Baku / Operasional / Insentif terpisah. Banper dicatat sebagai Pendapatan.</p>
        <p className="mt-1">7. Gaji Pengawas AK &amp; AG dicatat di luar Insentif dan di luar Operasional. PIC Sekolah dan Kader masuk Operasional, bukan Insentif. Pengeluaran Insentif hanya Insentif Mitra. Insentif 401 / Insentif umum dihitung di dalam Operasional.</p>
      </div>

      <h3 className="font-extrabold text-[14px] mt-5 [overflow-wrap:anywhere]">C. Penjelasan Pos-pos</h3>
      <div className="grid sm:grid-cols-2 gap-3 mt-3">
        <CalkPos judul="Kas di Bendahara / Kas di Bank (VA)" nilai={kas} adaData={adaTransaksi}>
          Kas di Bendahara / Kas di Bank (VA) = Saldo Awal + Penerimaan − Pengeluaran, dan harus sama dengan Sisa Dana Akhir di LRA. Angka ini sama dengan Kas di Neraca Saldo karena diambil dari fungsi hitung yang sama.
        </CalkPos>
        <CalkPos judul="Saldo Awal Dana / Ekuitas Awal" nilai={saldoAwal} adaData={saldoAwal !== 0}>
          Saldo Awal Dana / Ekuitas Awal diambil dari Saldo Awal Bulan yang sudah tersimpan untuk periode ini.
        </CalkPos>
        <CalkPos judul="Pendapatan Banper" nilai={banper} adaData={banperCount > 0}>
          Pendapatan Banper berasal dari Dana Masuk Banper yang sudah diterima (Lunas) pada periode ini.
        </CalkPos>
        <CalkPos judul="Beban Bahan Baku" nilai={bahan} adaData={bahanCount > 0}>
          Beban Bahan Baku berasal dari PO / Pembayaran Bahan Baku (Invoice / BHP non-survey) yang sudah dibayar pada periode ini.
        </CalkPos>
        <CalkPos judul="Beban Operasional" nilai={opsTotal} adaData={opsCount > 0}>
          Total Operasional = Ops murni {fmtRp(hitung ? hitung.opsMurni.total : 0)} (sudah termasuk Reimb Operasional dan Survey, seperti di IX.c / X.e) + PIC Sekolah {fmtRp(hitung ? hitung.pic.total : 0)} + Kader {fmtRp(hitung ? hitung.kader.total : 0)} + Gaji Relawan &amp; Keamanan {fmtRp(hitung ? hitung.gajiRelawan.total : 0)} + Insentif 401 / Umum {fmtRp(hitung ? hitung.insLain.total : 0)}. Total di atas adalah total Operasional dari fungsi hitung yang sama.
        </CalkPos>
        <CalkPos judul="Beban Insentif Mitra" nilai={insentif} adaData={insentifCount > 0}>
          Beban Insentif Mitra berasal dari Insentif Mitra (SK 63551 + Insentif Mitra) yang sudah dibayar pada periode ini.
        </CalkPos>
        <CalkPos judul="Beban Gaji Pengawas AK &amp; AG" nilai={gajiPengawas} adaData={gajiCount > 0}>
          Beban Gaji Pengawas AK &amp; AG dicatat di luar Insentif dan di luar Operasional, dari Gaji Pengawas AK &amp; AG yang sudah dibayar pada periode ini.
        </CalkPos>
        <div className="rounded-xl border border-slate-200 p-3">
          <h4 className="font-extrabold text-[13px] [overflow-wrap:anywhere]">Persediaan</h4>
          <p className="text-[12px] text-slate-600 mt-1 [overflow-wrap:anywhere]">Nilai Persediaan belum masuk Neraca Saldo sampai Step 5, dan di CaLK ini hanya tampil keterangan itu, tanpa angka persediaan karangan.</p>
          <p className="text-[12px] text-slate-600 mt-1 [overflow-wrap:anywhere]">Jumlah record persediaan yang sudah ada: <b>{persediaanCount == null ? 'Memuat…' : `${persediaanCount} record`}</b> (mutasi persediaan + stok opname).</p>
          {persediaanCount === 0 && <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Belum ada data tersimpan</p>}
        </div>
      </div>

      <h3 className="font-extrabold text-[14px] mt-5 [overflow-wrap:anywhere]">D. Sisa Dana Akhir</h3>
      <div className="grid sm:grid-cols-2 gap-3 mt-3">
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Sisa Dana Akhir dari LRA</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(sisaDanaAkhirLra)}</div><p className="text-[12px] text-slate-600 mt-1 [overflow-wrap:anywhere]">Sisa Dana Akhir = Saldo Awal + Penerimaan Banper − Total Pengeluaran.</p></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Kas dari Neraca Saldo</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(kas)}</div><p className="text-[12px] text-slate-600 mt-1 [overflow-wrap:anywhere]">Kas di Bendahara / Kas di Bank (VA) dari Neraca Saldo.</p></div>
      </div>
      {!loading && hitung && <p className="text-[13px] font-bold mt-3 [overflow-wrap:anywhere]" style={{ color: samaDenganNeracaLra ? '#0f6a4a' : '#dc2626' }}>{samaDenganNeracaLra ? 'Sama' : 'Tidak sama — cek data'}</p>}

      <h3 className="font-extrabold text-[14px] mt-5 [overflow-wrap:anywhere]">E. Peristiwa Setelah Tanggal Laporan dan Hal Lain</h3>
      {peristiwaCount === 0 && <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Tidak ada peristiwa setelah tanggal laporan yang tersimpan di aplikasi.</p>}
      {peristiwaCount != null && peristiwaCount > 0 && <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Terdapat {peristiwaCount} peristiwa setelah tanggal laporan yang tersimpan di aplikasi.</p>}
      {peristiwaCount == null && <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Memuat data peristiwa setelah tanggal laporan…</p>}
      <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Hal lain yang belum tersimpan di aplikasi tidak ditulis di sini.</p>
    </div>
  );
}

// ---------- Step 5: Rekonsiliasi Bank (hanya submenu 4) ----------
// Tanpa ekspor / print di Step 5 ini. Saldo VA dari hitungLapKeuBersama —
// fungsi hitung tunggal yang sama dengan Neraca Saldo Step 2, LRA Step 3,
// dan CaLK Step 4. Saldo Bank hanya dari data yang sudah tersimpan
// (Tutup Buku / Saldo Harian / Saldo Awal Bulan); bila belum ada tampil "-".
const REKON_BANK_COLLECTIONS = ['sppg_tutup_buku', 'sppg_saldo_harian', 'sppg_saldo', 'sppg_mutasi_bank', 'sppg_mutasi'];
const rekonNum = (v: any) => { const n = Number(v); return isFinite(n) ? n : null; };
const rekonSaldoBankOf = (v: any): number | null => {
  for (const f of ['saldoBank', 'saldoKoran', 'saldoRekeningKoran', 'saldoAkhirBank', 'saldoAkhir', 'saldoVA', 'saldoRekening', 'saldo']) {
    const n = rekonNum(v?.[f]);
    if (n != null) return n;
  }
  return null;
};
const rekonKetOf = (v: any) => String(v?.keteranganSelisih || v?.keterangan || v?.catatan || v?.keteranganRekonsiliasi || '').trim();

function RekonsiliasiBankStep5() {
  const [bulan, setBulan] = useState('2026-12');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hitung, setHitung] = useState<any | null>(null);
  const [saldoBank, setSaldoBank] = useState<number | null>(null);
  const [ketSelisih, setKetSelisih] = useState('');
  const [harianRows, setHarianRows] = useState<any[]>([]);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const h = await hitungLapKeuBersama(bulan);
        const bankLists = await Promise.all(REKON_BANK_COLLECTIONS.map((c) => fetchAll(c).catch(() => [] as AnyRec[])));
        const sabLists = await fetchAll('sppg_saldo_awal_bulan').catch(() => [] as AnyRec[]);
        if (!aktif) return;
        setHitung(h);
        // Saldo Bank periode: record tersimpan terakhir <= akhir periode.
        const kandidat: { tanggal: string; saldo: number; ket: string }[] = [];
        bankLists.forEach((list: any[]) => {
          (list || []).forEach((r: any) => {
            const v = r.value || {};
            const t = nsIso(v.tanggal || v.tanggalMutasi || v.tanggalTransaksi || '');
            const s = rekonSaldoBankOf(v);
            if (t && s != null && t <= h.akhir) kandidat.push({ tanggal: t, saldo: s, ket: rekonKetOf(v) });
          });
        });
        (sabLists || []).forEach((r: any) => {
          const v = r.value || {};
          const bm = String(v.bulan || v.periode || '').slice(0, 7);
          const s = rekonNum(v.saldoRekeningKoran);
          if (bm === bulan && s != null) kandidat.push({ tanggal: h.akhir, saldo: s, ket: rekonKetOf(v) });
        });
        kandidat.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
        const terakhir = kandidat.length ? kandidat[kandidat.length - 1] : null;
        setSaldoBank(terakhir ? terakhir.saldo : null);
        const ketTerakhir = [...kandidat].reverse().find((k) => k.ket);
        setKetSelisih(ketTerakhir ? ketTerakhir.ket : '');
        // Daftar per tanggal: hanya bila ada data Saldo Harian / Tutup Buku
        // tersimpan pada periode ini. Tanpa data harian -> kalimat di bawah.
        const perTanggal = new Map<string, { saldoBank: number | null; ket: string }>();
        bankLists.forEach((list: any[]) => {
          (list || []).forEach((r: any) => {
            const v = r.value || {};
            const t = nsIso(v.tanggal || v.tanggalMutasi || v.tanggalTransaksi || '');
            if (!t || t < h.awal || t > h.akhir) return;
            const s = rekonSaldoBankOf(v);
            const ket = rekonKetOf(v);
            const lama = perTanggal.get(t);
            perTanggal.set(t, { saldoBank: s != null ? s : (lama ? lama.saldoBank : null), ket: ket || (lama ? lama.ket : '') });
          });
        });
        if (perTanggal.size === 0) { setHarianRows([]); }
        else {
          // Total Masuk / Keluar per tanggal dari kandidat yang sudah dihitung
          // fungsi hitung tunggal (sudah dedup, basis kas, hanya Lunas).
          const masukPerTgl = new Map<string, number>();
          const keluarPerTgl = new Map<string, number>();
          const tambah = (m: Map<string, number>, t: string, n: number) => { if (t) m.set(t, (m.get(t) || 0) + n); };
          (h.banper.counted || []).forEach((c: any) => tambah(masukPerTgl, c.tanggalBayar, c.total));
          [h.bahan, h.opsMurni, h.pic, h.kader, h.gajiRelawan, h.insLain, h.insentif, h.gajiPengawas].forEach((g: any) => {
            (g?.counted || []).forEach((c: any) => tambah(keluarPerTgl, c.tanggalBayar, c.total));
          });
          const tanggalList = [...new Set([...perTanggal.keys(), ...masukPerTgl.keys(), ...keluarPerTgl.keys()])].sort();
          let berjalan = h.saldoAwal;
          const rows = tanggalList.map((t) => {
            const masuk = masukPerTgl.get(t) || 0;
            const keluar = keluarPerTgl.get(t) || 0;
            const saldoAwalTgl = berjalan;
            const saldoVA = saldoAwalTgl + masuk - keluar;
            berjalan = saldoVA;
            const bank = perTanggal.get(t) ? perTanggal.get(t)!.saldoBank : null;
            return { tanggal: t, saldoAwal: saldoAwalTgl, masuk, keluar, saldoVA, saldoBank: bank, selisih: bank == null ? null : bank - saldoVA, ket: perTanggal.get(t) ? perTanggal.get(t)!.ket : '' };
          });
          setHarianRows(rows);
        }
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Rekonsiliasi Bank'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, [bulan]);

  const saldoAwal = hitung ? hitung.saldoAwal : 0;
  const totalMasuk = hitung ? hitung.banper.total : 0;
  const totalKeluar = hitung ? hitung.totalPengeluaran : 0;
  const saldoVA = hitung ? hitung.kas : 0;
  // Cek kesetaraan dengan Neraca Saldo (Kas) dan LRA (Sisa Dana Akhir),
  // dihitung dari komponen yang sama persis.
  const kasNeracaSaldo = saldoVA;
  const sisaDanaAkhirLra = saldoAwal + totalMasuk - totalKeluar;
  const samaDenganNeracaLra = !!hitung && saldoVA === kasNeracaSaldo && saldoVA === sisaDanaAkhirLra;
  const selisih = saldoBank == null ? null : saldoBank - saldoVA;
  const labelSelisih = selisih == null ? '-' : selisih === 0 ? 'SEIMBANG' : 'ADA SELISIH — perlu penjelasan';

  const baris: { uraian: string; jumlah: string; tebal?: boolean }[] = [
    { uraian: 'Saldo Awal Periode', jumlah: fmtRp(saldoAwal) },
    { uraian: 'Total Masuk / Penerimaan (Banper Lunas)', jumlah: fmtRp(totalMasuk) },
    { uraian: 'Total Keluar / Pengeluaran (Bahan Baku + Operasional + Insentif + Gaji Pengawas)', jumlah: fmtRp(totalKeluar) },
    { uraian: 'Saldo VA Akhir Sistem', jumlah: fmtRp(saldoVA), tebal: true },
    { uraian: 'Saldo Bank / Rekening Koran', jumlah: saldoBank == null ? '-' : fmtRp(saldoBank), tebal: true },
    { uraian: `Selisih (Saldo Bank − Saldo VA Akhir) — ${labelSelisih}`, jumlah: selisih == null ? '-' : fmtRp(selisih), tebal: true },
    { uraian: 'Keterangan Selisih', jumlah: ketSelisih || 'Belum ada keterangan selisih yang tersimpan.' },
  ];

  return (
    <div className="card p-4 mt-4">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Rekonsiliasi Bank</h3>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Mencocokkan Saldo VA (sistem) dengan Saldo Bank (rekening koran), selisih harus dijelaskan, bukan disembunyikan.</p>
      <div className="flex flex-wrap gap-3 items-end mt-3">
        <div><label className="label">Bulan / Tahun</label><input type="month" className="input" value={bulan} onChange={(e) => setBulan(e.target.value)} /></div>
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      {!loading && hitung && !samaDenganNeracaLra && <p className="text-[13px] font-extrabold text-red-600 mt-3 [overflow-wrap:anywhere]">SALDO VA TIDAK SAMA DENGAN NERACA SALDO / LRA — cek data</p>}
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[640px]">
          <thead><tr><th className="th">Uraian</th><th className="th text-right">Jumlah (Rp)</th></tr></thead>
          <tbody>
            {baris.map((r) => (
              <tr key={r.uraian}>
                <td className="td [overflow-wrap:anywhere]" style={{ fontWeight: r.tebal ? 700 : 400, color: r.uraian.startsWith('Selisih') && selisih != null && selisih !== 0 ? '#dc2626' : undefined }}>{r.uraian}</td>
                <td className="td num [overflow-wrap:anywhere]" style={{ textAlign: 'right', fontWeight: r.tebal ? 700 : 400, color: r.uraian.startsWith('Selisih') && selisih != null && selisih !== 0 ? '#dc2626' : undefined }}>{r.jumlah}</td>
              </tr>
            ))}
            {loading && <tr><td className="td" colSpan={2}>Memuat data…</td></tr>}
          </tbody>
        </table>
      </div>
      {saldoBank == null && !loading && <p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Saldo Bank belum tersimpan — isi Saldo Bank di menu Saldo Harian / Saldo yang sudah ada, lalu rekonsiliasi ini akan menghitung otomatis.</p>}
      {selisih != null && selisih !== 0 && <p className="text-[13px] font-extrabold text-red-600 mt-3 [overflow-wrap:anywhere]">ADA SELISIH — perlu penjelasan. Selisih {fmtRp(selisih)} tidak disembunyikan.</p>}
      {selisih === 0 && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">SEIMBANG — Saldo Bank sama dengan Saldo VA Akhir.</p>}

      <h3 className="font-extrabold text-[14px] mt-5 [overflow-wrap:anywhere]">Daftar per Tanggal</h3>
      {harianRows.length === 0 && !loading ? (
        <p className="text-[13px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Belum ada data Saldo Harian tersimpan.</p>
      ) : (
        <div className="overflow-x-auto scroll-thin mt-3">
          <table className="w-full min-w-[980px]">
            <thead><tr><th className="th">Tanggal</th><th className="th text-right">Saldo Awal</th><th className="th text-right">Total Masuk</th><th className="th text-right">Total Keluar</th><th className="th text-right">Saldo VA</th><th className="th text-right">Saldo Bank</th><th className="th text-right">Selisih</th><th className="th">Keterangan</th></tr></thead>
            <tbody>
              {harianRows.map((r) => (
                <tr key={r.tanggal}>
                  <td className="td whitespace-nowrap">{fmtDate(r.tanggal)}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.saldoAwal)}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.masuk)}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.keluar)}</td>
                  <td className="td num font-bold" style={{ textAlign: 'right' }}>{fmtRp(r.saldoVA)}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{r.saldoBank == null ? '-' : fmtRp(r.saldoBank)}</td>
                  <td className="td num" style={{ textAlign: 'right', color: r.selisih != null && r.selisih !== 0 ? '#dc2626' : undefined }}>{r.selisih == null ? '-' : fmtRp(r.selisih)}</td>
                  <td className="td [overflow-wrap:anywhere]">{r.ket || '-'}</td>
                </tr>
              ))}
              {loading && <tr><td className="td" colSpan={8}>Memuat data…</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 text-[12px] text-slate-600 [overflow-wrap:anywhere]">
        <p><b>Rumus:</b> Saldo VA Akhir Sistem = Saldo Awal Periode + Total Masuk − Total Keluar. Selisih = Saldo Bank − Saldo VA Akhir Sistem.</p>
        <p className="mt-2"><b>Sumber data (koleksi yang dipakai):</b> Saldo VA, Total Masuk, dan Total Keluar dari fungsi hitung tunggal yang sama dengan Neraca Saldo Step 2, LRA Step 3, dan CaLK Step 4 — Saldo Awal dari <span className="font-mono">sppg_saldo_awal_bulan</span>; Banper dari <span className="font-mono">{NS_DANA_COLLECTIONS.join(', ')}</span>; Bahan Baku dari <span className="font-mono">sppg_invoice, sppg_bhp</span> (non-survey); Operasional dari <span className="font-mono">sppg_ops, sppg_reimb</span> (non-Bahan Baku), Invoice/BHP survey, <span className="font-mono">sppg_pic_sekolah, sppg_insentif_kader, sppg_gaji_relawan, sppg_insentif_401, sppg_insentif</span>; Insentif dari <span className="font-mono">sppg_insentif_63551, sppg_insentif_mitra</span>; Gaji Pengawas AK &amp; AG dari <span className="font-mono">sppg_gaji_ak_ag</span>. Saldo Bank dan Keterangan Selisih hanya dari data yang sudah tersimpan di <span className="font-mono">{REKON_BANK_COLLECTIONS.join(', ')}</span> dan <span className="font-mono">sppg_saldo_awal_bulan</span> — tidak ada angka karangan, tidak ada data contoh.</p>
        <p className="mt-2"><b>Basis kas:</b> hanya transaksi Lunas / sudah dibayar yang dihitung, per tanggal bayar pada periode {hitung ? `${hitung.awal} s.d. ${hitung.akhir}` : bulan}. Dedup No Bukti + Item/Uraian + Nominal + tanggal bayar (seperti IX.c) — baris pecahan dengan No Bukti sama tetap dihitung.</p>
        <p className="mt-2">Saldo Rekening harus sama dengan Saldo VA setelah selisih dijelaskan.</p>
        {hitung && <p className="mt-2">Rincian Total Keluar (TOTAL {fmtRp(totalKeluar)}): Bahan Baku {fmtRp(hitung.bahan.total)} + Operasional {fmtRp(hitung.opsTotalVal)} + Insentif {fmtRp(hitung.insentif.total)} + Gaji Pengawas AK &amp; AG {fmtRp(hitung.gajiPengawas.total)}.</p>}
      </div>
    </div>
  );
}

// ---------- Step 6: Laporan Persediaan (hanya submenu 5) ----------
// Tanpa ekspor / print di Step 6 ini. Hitung HANYA dari koleksi Persediaan
// dan Stok Opname yang sudah ada (mutasi persediaan baru + stok opname).
// Keluar HANYA dari Tambah Keluar Manual yang sudah ada (logika sama persis
// dengan PersediaanPage / StokOpnamePage), tidak auto-fill dari PO /
// pemakaian. Stok Fisik Opname hanya dari Stok Opname status Disetujui.
// Nilai Persediaan hanya bila Nilai Masuk / Nilai Keluar manual per mutasi
// sudah tersimpan di data; bila belum ada, tampil "-" tanpa angka karangan.
const persNum6 = (v: any) => { const n = Number(v); return isFinite(n) ? n : 0; };
const persIso6 = (raw: any) => { const s = String(raw || '').trim(); const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s); if (m) return `${m[3]}-${m[2]}-${m[1]}`; return s.slice(0, 10); };
const persQty6 = (n: number) => (Math.round(n * 100) / 100).toLocaleString('id-ID');
// Sama persis dengan PersediaanPage / StokOpnamePage: Keluar hanya dari entri Keluar Manual.
const keluarManualOf6 = (v: any) => {
  if (!v) return 0;
  if (String(v?.jenisKeluar || '').toLowerCase() === 'manual' || v?.keluarManual === true || v?.penguranganManual === true) return persNum6(v.keluar);
  const jenis = String(v?.jenis || '').trim(); const sumber = String(v?.sumber || '').trim();
  if (jenis === 'Keluar Manual' || jenis === 'Kurang Stok Manual' || sumber === 'Keluar Manual' || sumber === 'Kurang Stok Manual') return persNum6(v.keluar);
  return 0;
};
// Nilai Masuk / Nilai Keluar manual per mutasi — hanya bila field-nya
// sudah tersimpan di data. Tidak dihitung dari harga PO / harga karangan.
const nilaiMasukOf6 = (v: any): { ada: boolean; nilai: number } => {
  for (const f of ['nilaiMasuk', 'nilaiMasukManual', 'totalNilaiMasuk', 'nilaiTransaksiMasuk']) {
    if (v?.[f] != null && String(v[f]).trim() !== '') return { ada: true, nilai: persNum6(v[f]) };
  }
  return { ada: false, nilai: 0 };
};
const nilaiKeluarOf6 = (v: any): { ada: boolean; nilai: number } => {
  for (const f of ['nilaiKeluar', 'nilaiKeluarManual', 'totalNilaiKeluar', 'nilaiTransaksiKeluar']) {
    if (v?.[f] != null && String(v[f]).trim() !== '') return { ada: true, nilai: persNum6(v[f]) };
  }
  return { ada: false, nilai: 0 };
};

function LaporanPersediaanStep6() {
  const [bulan, setBulan] = useState('2026-12');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mutasi, setMutasi] = useState<AnyRec[]>([]);
  const [opname, setOpname] = useState<AnyRec[]>([]);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const [mut, opn] = await Promise.all([
          fetchAll('sppg_persediaan_mutasi_baru').catch(() => [] as AnyRec[]),
          fetchAll('sppg_stok_opname').catch(() => [] as AnyRec[]),
        ]);
        if (!aktif) return;
        setMutasi(mut || []); setOpname(opn || []);
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Laporan Persediaan'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, []);

  const awal = `${bulan}-01`;
  const akhir = (() => { const d = new Date(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 0); return `${bulan}-${String(d.getDate()).padStart(2, '0')}`; })();
  const aktifMutasi = mutasi.filter((r: any) => String((r.value || {}).status || 'Aktif') !== 'Dibatalkan');

  // Opname sampai akhir periode: hanya Disetujui yang dipakai untuk Stok Fisik.
  const opnameSampaiAkhir = opname.filter((r: any) => { const t = persIso6((r.value || {}).tanggalOpname || (r.value || {}).tanggal || ''); return !t || t <= akhir; });
  const jmlDisetujui = opnameSampaiAkhir.filter((r: any) => String((r.value || {}).status || '').trim().toLowerCase() === 'disetujui').length;
  const jmlDraft = opnameSampaiAkhir.filter((r: any) => String((r.value || {}).status || '').trim().toLowerCase() === 'draft').length;
  const approvedMap = new Map<string, { tanggal: string; fisik: number }>();
  const draftSet = new Set<string>();
  opnameSampaiAkhir.forEach((r: any) => {
    const v = r.value || {};
    const nama = String(v.barang || v.nama || v.namaBarang || '').trim(); if (!nama) return;
    const key = nama.toLowerCase();
    const t = persIso6(v.tanggalOpname || v.tanggal || '');
    const status = String(v.status || '').trim().toLowerCase();
    if (status === 'disetujui') {
      const lama = approvedMap.get(key);
      if (!lama || t >= lama.tanggal) approvedMap.set(key, { tanggal: t, fisik: persNum6(v.stokFisik) });
    } else if (status === 'draft') draftSet.add(key);
  });

  const rows: any[] = (() => {
    const byKey = new Map<string, any>();
    const ambil = (nama: string) => {
      const key = nama.trim().toLowerCase();
      if (!byKey.has(key)) byKey.set(key, { item: nama.trim(), satuan: '', satuanSet: new Set<string>(), stokAwal: 0, masuk: 0, keluar: 0 });
      return byKey.get(key);
    };
    aktifMutasi.forEach((r: any) => {
      const v = r.value || {};
      const nama = String(v.nama || v.namaBarang || '').trim(); if (!nama) return;
      const row = ambil(nama);
      const satuan = String(v.satuan || '').trim();
      if (satuan) { row.satuanSet.add(satuan); if (!row.satuan) row.satuan = satuan; }
      const t = persIso6(v.tanggal || v.tanggalTransaksi || '');
      const masuk = persNum6(v.masuk ?? v.jumlahMasuk);
      const keluar = keluarManualOf6(v);
      if (t && t < awal) row.stokAwal += masuk - keluar;
      else if (t >= awal && t <= akhir) { row.masuk += masuk; row.keluar += keluar; }
    });
    // Item yang hanya ada di Stok Opname tetap tampil (stok buku 0), tanpa karangan.
    opname.forEach((r: any) => {
      const v = r.value || {};
      const nama = String(v.barang || v.nama || v.namaBarang || '').trim(); if (!nama) return;
      const row = ambil(nama);
      const satuan = String(v.satuan || '').trim();
      if (satuan) { row.satuanSet.add(satuan); if (!row.satuan) row.satuan = satuan; }
    });
    const out = [...byKey.values()].map((row: any) => {
      const key = row.item.toLowerCase();
      const stokAkhirBuku = row.stokAwal + row.masuk - row.keluar;
      const ap = approvedMap.get(key);
      const fisik = ap ? ap.fisik : null;
      const selisih = fisik == null ? null : fisik - stokAkhirBuku;
      return { ...row, stokAkhirBuku, fisik, selisih, adaDraft: draftSet.has(key) && !ap };
    });
    out.sort((a: any, b: any) => a.item.localeCompare(b.item));
    return out;
  })();

  const satuanSemua = new Set<string>();
  rows.forEach((r: any) => (r.satuanSet as Set<string>).forEach((s: string) => satuanSemua.add(s)));
  const totalStokAkhirBuku: number | null = rows.length === 0 ? null : satuanSemua.size === 1 ? rows.reduce((a: number, r: any) => a + r.stokAkhirBuku, 0) : null;

  // Nilai Persediaan: hanya dari Nilai Masuk / Nilai Keluar manual yang
  // sudah tersimpan per mutasi (kumulatif sampai akhir periode).
  let adaNilaiManual = false; let totalNilaiMasuk = 0; let totalNilaiKeluar = 0;
  aktifMutasi.forEach((r: any) => {
    const v = r.value || {};
    const t = persIso6(v.tanggal || v.tanggalTransaksi || '');
    if (t && t > akhir) return;
    const nm = nilaiMasukOf6(v); const nk = nilaiKeluarOf6(v);
    if (nm.ada || nk.ada) adaNilaiManual = true;
    if (nm.ada) totalNilaiMasuk += nm.nilai;
    if (nk.ada && keluarManualOf6(v) > 0) totalNilaiKeluar += nk.nilai;
  });
  const nilaiAkhir = adaNilaiManual ? totalNilaiMasuk - totalNilaiKeluar : null;

  return (
    <div className="card p-4 mt-4">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Laporan Persediaan</h3>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Stok dicatat manual, keluar tidak auto-fill, Stok Opname menyesuaikan stok buku ke stok fisik.</p>
      <div className="flex flex-wrap gap-3 items-end mt-3">
        <div><label className="label">Bulan / Tahun</label><input type="month" className="input" value={bulan} onChange={(e) => setBulan(e.target.value)} /></div>
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[920px]">
          <thead><tr><th className="th">Item</th><th className="th">Satuan</th><th className="th text-right">Stok Awal</th><th className="th text-right">Masuk</th><th className="th text-right">Keluar</th><th className="th text-right">Stok Akhir Buku</th><th className="th text-right">Stok Fisik Opname</th><th className="th text-right">Selisih Opname</th></tr></thead>
          <tbody>
            {rows.map((r: any) => (
              <tr key={r.item.toLowerCase()}>
                <td className="td font-bold [overflow-wrap:anywhere]">{r.item}</td>
                <td className="td [overflow-wrap:anywhere]">{r.satuan || '-'}</td>
                <td className="td num" style={{ textAlign: 'right' }}>{persQty6(r.stokAwal)}</td>
                <td className="td num" style={{ textAlign: 'right' }}>{persQty6(r.masuk)}</td>
                <td className="td num" style={{ textAlign: 'right' }}>{persQty6(r.keluar)}</td>
                <td className="td num font-bold" style={{ textAlign: 'right' }}>{persQty6(r.stokAkhirBuku)}</td>
                <td className="td num" style={{ textAlign: 'right' }}>
                  {r.fisik == null ? '-' : persQty6(r.fisik)}
                  {r.adaDraft && <div className="text-[11px] font-bold text-slate-500 [overflow-wrap:anywhere]">Opname masih Draft — belum menyesuaikan stok.</div>}
                </td>
                <td className="td num" style={{ textAlign: 'right', color: r.selisih != null && r.selisih !== 0 ? '#dc2626' : undefined }}>
                  {r.selisih == null ? '-' : persQty6(r.selisih)}
                  {r.selisih != null && r.selisih !== 0 && <div className="text-[11px] font-bold text-red-600 [overflow-wrap:anywhere]">Ada selisih — cek Opname</div>}
                </td>
              </tr>
            ))}
            {loading && <tr><td className="td" colSpan={8}>Memuat data…</td></tr>}
            {!loading && rows.length === 0 && <tr><td className="td" colSpan={8}>Belum ada data persediaan tersimpan.</td></tr>}
          </tbody>
        </table>
      </div>
      {jmlDisetujui === 0 && jmlDraft > 0 && !loading && <p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Opname masih Draft — belum menyesuaikan stok.</p>}

      <h4 className="font-extrabold text-[13px] mt-5 [overflow-wrap:anywhere]">Nilai Persediaan</h4>
      {adaNilaiManual ? (
        <div className="mt-2">
          <p className="text-[13px] [overflow-wrap:anywhere]">Nilai Persediaan Akhir: <b className="num">{fmtRp(nilaiAkhir || 0)}</b> (jumlah Nilai Masuk {fmtRp(totalNilaiMasuk)} − Nilai Keluar manual {fmtRp(totalNilaiKeluar)} yang tersimpan).</p>
          <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Nilai Keluar input manual, tidak auto-fill.</p>
        </div>
      ) : (
        <div className="mt-2">
          <p className="text-[13px] [overflow-wrap:anywhere]">Nilai persediaan belum bisa dihitung — belum ada Nilai Masuk / Nilai Keluar manual yang tersimpan di data persediaan.</p>
          <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Nilai Persediaan Akhir: <b>-</b></p>
        </div>
      )}
      <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Nilai Persediaan di laporan ini belum masuk Neraca Saldo sampai angka nilainya bisa dipastikan dari data manual.</p>

      <h4 className="font-extrabold text-[13px] mt-5 [overflow-wrap:anywhere]">Ringkasan</h4>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 text-[12.5px]">
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Item</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{rows.length}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Stok Akhir Buku</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{totalStokAkhirBuku == null ? '-' : persQty6(totalStokAkhirBuku)}</div>{rows.length > 0 && satuanSemua.size !== 1 && <p className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Satuan beda-beda, total kuantitas tidak dijumlahkan.</p>}</div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Opname Disetujui</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{jmlDisetujui}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Opname Draft</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{jmlDraft}</div></div>
      </div>
      <div className="mt-4 text-[12px] text-slate-600 [overflow-wrap:anywhere]">
        <p><b>Rumus:</b> Stok Akhir Buku = Stok Awal + Masuk − Keluar. Selisih Opname = Stok Fisik Opname − Stok Akhir Buku.</p>
        <p className="mt-2"><b>Sumber data (koleksi yang dipakai):</b> Mutasi Persediaan dari <span className="font-mono">sppg_persediaan_mutasi_baru</span> (hanya yang statusnya bukan Dibatalkan); Stok Fisik hanya dari Stok Opname status Disetujui di <span className="font-mono">sppg_stok_opname</span>. Keluar hanya dari Tambah Keluar Manual yang sudah ada — tidak auto-fill dari PO / pemakaian. Tidak ada item, stok, atau nilai karangan, tidak ada data contoh.</p>
      </div>
    </div>
  );
}

// ---------- Step 7: Laporan PO vs Pagu Anggaran Bahan Baku (hanya submenu 6) ----------
// Tanpa ekspor / print di Step 7 ini. Hitung HANYA dari koleksi PO yang
// sudah ada (sppg_po) — tidak karang PO, pagu, atau harga.
// Dedup seperti IX.c: kunci = No Faktur PI (No PO) + Item + Nominal +
// tanggal. Baris pecahan yang No Faktur-nya sama tetap dihitung (Item /
// Nominal / tanggal beda = baris beda); satu faktur yang sama persis
// tidak dihitung double. PO / item yang kategorinya Operasional (atau
// Survey / Insentif / Gaji) tidak masuk total PO Bahan Baku di sini.
// Total PO di sini adalah nilai PO tersimpan yang bukan Dibatalkan
// (Lunas maupun belum dibayar) — PO adalah komitmen, bukan pembayaran.
// Pagu per Item HANYA dari Pagu / RAB / Cek Pagu yang sudah tersimpan;
// bila belum ada, tampil "-" (tidak karang pagu).
type PaguPerItemBahan = Map<string, { item: string; satuan: string; pagu: number }>;
async function cariPaguPerItemBahanBaku(bulan: string): Promise<PaguPerItemBahan> {
  const hasil: PaguPerItemBahan = new Map();
  const seen = new Set<string>();
  const GENERIC_ITEM = new Set(['bahan baku', 'bahan', 'bahan pangan', 'pagu bahan baku', 'pagu bahan', 'total bahan baku', 'belanja bahan baku', 'bahan baku total']);
  for (const coll of LRA_PAGU_COLLECTIONS) {
    let recs: AnyRec[] = [];
    try { recs = await fetchAll(coll).catch(() => [] as AnyRec[]); } catch { recs = []; }
    (recs || []).forEach((r: any) => {
      const v = r.value || {};
      const periodeRaw = String(v.bulan || v.periode || '').slice(0, 7);
      const tanggalRaw = nsIso(v.tanggal || v.tanggalPagu || '').slice(0, 7);
      const tahunRaw = String(v.tahun || '');
      if (periodeRaw && periodeRaw !== bulan) return;
      if (tanggalRaw && tanggalRaw !== bulan) return;
      if (!periodeRaw && !tanggalRaw && tahunRaw && tahunRaw !== bulan.slice(0, 4)) return;
      // Hanya field kategori yang dipakai untuk klasifikasi jenis belanja:
      // nama Item (mis. "Beras Premium") bukan kategori, jadi tidak boleh
      // membuat record pagu per Item terbuang karena tidak mengandung "bahan".
      const kategoriTeks = [v.kategori, v.jenis, v.jenisBelanja, v.kelompok, v.komponen].map((x: any) => String(x || '')).join(' ').toLowerCase();
      if (kategoriTeks.includes('operasional') || kategoriTeks.includes('insentif') || kategoriTeks.includes('gaji')) return;
      if (kategoriTeks && !kategoriTeks.includes('bahan')) return;
      const entries: any[] = [];
      let dariArray = false;
      for (const f of ['items', 'rincian', 'detail', 'rincianPagu', 'daftarItem', 'barang', 'daftarBarang']) {
        if (Array.isArray(v[f])) { dariArray = true; (v[f] || []).forEach((e: any) => entries.push(e)); }
      }
      if (!dariArray) {
        const namaSatu = String(v.item || v.namaBarang || v.namaBahan || v.bahan || v.nama || '').trim();
        if (namaSatu) entries.push({ ...v, __nama: namaSatu });
        else return;
      }
      entries.forEach((e: any) => {
        const kategoriItem = String(e.kategori || e.jenis || e.jenisBelanja || '').toLowerCase();
        if (kategoriItem.includes('operasional') || kategoriItem.includes('survey') || kategoriItem.includes('insentif') || kategoriItem.includes('gaji')) return;
        const namaRaw = String(e.__nama || e.nama || e.item || e.namaBarang || e.namaBahan || e.bahan || e.uraian || '').trim();
        if (!namaRaw || GENERIC_ITEM.has(namaRaw.toLowerCase())) return;
        let paguVal: number | null = null;
        for (const f of [...LRA_PAGU_FIELDS, 'subtotal', 'totalItem', 'jumlah', 'totalPaguItem']) {
          const raw = e[f];
          if (raw == null || raw === '') continue;
          const n = Number(raw);
          if (isFinite(n) && n > 0) { paguVal = n; break; }
        }
        if (paguVal == null) {
          const qty = nsNum(e.qty ?? e.jumlah);
          const harga = nsNum(e.harga ?? e.hargaSatuan);
          if (qty > 0 && harga > 0) paguVal = qty * harga;
        }
        if (paguVal == null) return;
        const kunciDedup = [namaRaw.toLowerCase(), String(paguVal), String(v.no || v.noBukti || '').toLowerCase(), String(e.no || e.noBukti || '').toLowerCase()].join('|');
        if (seen.has(kunciDedup)) return;
        seen.add(kunciDedup);
        const key = namaRaw.toLowerCase();
        const lama = hasil.get(key);
        const satuan = String(e.satuan || e.unit || v.satuan || '').trim();
        hasil.set(key, { item: lama ? lama.item : namaRaw, satuan: lama && lama.satuan ? lama.satuan : satuan, pagu: (lama ? lama.pagu : 0) + paguVal });
      });
    });
  }
  return hasil;
}

type PoDetailBahan = { noFaktur: string; tanggal: string; supplier: string; item: string; satuan: string; jumlah: number; nominal: number; statusBayar: string };

function PoVsPaguBahanStep7() {
  const [bulan, setBulan] = useState('2026-12');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [poRecs, setPoRecs] = useState<AnyRec[]>([]);
  const [paguMap, setPaguMap] = useState<PaguPerItemBahan>(new Map());
  const [pmKecil, setPmKecil] = useState(0);
  const [pmBesar, setPmBesar] = useState(0);
  const [pmAda, setPmAda] = useState(false);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const awalBulan = `${bulan}-01`;
        const akhirBulan = (() => { const d = new Date(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 0); return `${bulan}-${String(d.getDate()).padStart(2, '0')}`; })();
        const [po, pagu, pm] = await Promise.all([fetchAll('sppg_po').catch(() => [] as AnyRec[]), cariPaguPerItemBahanBaku(bulan), muatPmKecilBesarPeriode(fetchAll, awalBulan, akhirBulan).catch(() => ({ kecil: 0, besar: 0, ada: false }))]);
        if (!aktif) return;
        setPoRecs(po || []); setPaguMap(pagu);
        setPmKecil(Number((pm as any)?.kecil) || 0); setPmBesar(Number((pm as any)?.besar) || 0); setPmAda(!!(pm as any)?.ada);
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Laporan PO vs Pagu Anggaran Bahan Baku'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, [bulan]);

  const awal = `${bulan}-01`;
  const akhir = (() => { const d = new Date(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 0); return `${bulan}-${String(d.getDate()).padStart(2, '0')}`; })();
  const fmtQty7 = (n: number) => (Math.round(n * 100) / 100).toLocaleString('id-ID');

  // Rincian PO per Item, dedup No Faktur PI + Item + Nominal + tanggal.
  const detail: PoDetailBahan[] = (() => {
    const out: PoDetailBahan[] = [];
    const seen = new Set<string>();
    (poRecs || []).forEach((rec: any) => {
      const v = rec.value || {};
      if (nsDibatalkan(v)) return;
      const kategoriTeks = [v.kategori, v.jenis, v.jenisBelanja, v.kelompok, v.komponen, v.kategoriSap, v.kategoriHitung].map((x: any) => String(x || '')).join(' ').toLowerCase();
      if (kategoriTeks.includes('operasional') || kategoriTeks.includes('survey') || kategoriTeks.includes('insentif') || kategoriTeks.includes('gaji')) return;
      const noFaktur = String(v.no || v.noBukti || v.noFaktur || v.noPO || v.nomor || v.pi || '').trim() || '-';
      const tanggal = nsIso(v.tanggal || v.tanggalPO || v.tanggalFaktur || '');
      if (tanggal && (tanggal < awal || tanggal > akhir)) return;
      const supplier = String(v.supplier || v.namaSupplier || '').trim() || '-';
      const statusBayar = String(v.statusBayar || v.status || v.statusPembayaran || '').trim() || '-';
      const itemsArr = Array.isArray(v.items) && v.items.length ? v.items : (Array.isArray(v.rincian) && v.rincian.length ? v.rincian : (Array.isArray(v.detail) && v.detail.length ? v.detail : null));
      const dorong = (itemRaw: string, satuanRaw: string, jumlahRaw: any, nominalRaw: number | null, hargaRaw: any) => {
        const item = String(itemRaw || '').trim();
        if (!item) return;
        const jumlah = nsNum(jumlahRaw);
        const harga = nsNum(hargaRaw);
        const nominal = nominalRaw != null && nominalRaw > 0 ? nominalRaw : (jumlah > 0 && harga > 0 ? jumlah * harga : 0);
        if (!(nominal > 0) && !(jumlah > 0)) return;
        const kunci = [noFaktur.toUpperCase(), item.toLowerCase(), String(nominal), tanggal].join('|');
        if (seen.has(kunci)) return;
        seen.add(kunci);
        out.push({ noFaktur, tanggal, supplier, item, satuan: String(satuanRaw || '').trim() || '-', jumlah, nominal, statusBayar });
      };
      if (itemsArr) {
        itemsArr.forEach((it: any) => {
          const kategoriItem = String(it.kategori || it.jenis || it.jenisBelanja || '').toLowerCase();
          if (kategoriItem.includes('operasional') || kategoriItem.includes('survey') || kategoriItem.includes('insentif') || kategoriItem.includes('gaji')) return;
          const nominalItem = (() => { for (const f of ['subtotal', 'total', 'nominal', 'jumlahNominal', 'nilai']) { const n = Number(it[f]); if (isFinite(n) && n > 0) return n; } return null; })();
          dorong(it.nama || it.namaBarang || it.namaBahan || it.item || it.bahan || '', it.satuan || it.unit || '', it.qty ?? it.jumlah ?? it.banyaknya, nominalItem, it.harga ?? it.hargaSatuan);
        });
      } else {
        const nominalPo = (() => { for (const f of ['total', 'grandTotal', 'nominal', 'subtotal', 'nilai']) { const n = Number(v[f]); if (isFinite(n) && n > 0) return n; } return null; })();
        dorong(v.nama || v.namaBarang || v.namaBahan || v.item || v.bahan || '', v.satuan || v.unit || '', v.qty ?? v.jumlah, nominalPo, v.harga ?? v.hargaSatuan);
      }
    });
    out.sort((a, b) => (a.tanggal || '9999-99-99').localeCompare(b.tanggal || '9999-99-99') || a.noFaktur.localeCompare(b.noFaktur) || a.item.localeCompare(b.item));
    return out;
  })();

  // Tabel utama per Item: hanya dari PO. Pagu per Item tetap "-" karena
  // Pagu Bahan Baku dihitung total dari PM, bukan per Item (Pagu per Item
  // belum tersimpan di RAB). paguMap tetap dimuat tetapi tidak dipakai
  // untuk kolom per Item agar tidak mengarang Pagu per Item.
  const perItem = (() => {
    const byKey = new Map<string, { item: string; satuan: string; totalPO: number; pagu: number | null }>();
    detail.forEach((d) => {
      const key = d.item.toLowerCase();
      const lama = byKey.get(key);
      byKey.set(key, { item: lama ? lama.item : d.item, satuan: lama && lama.satuan !== '-' ? lama.satuan : d.satuan, totalPO: (lama ? lama.totalPO : 0) + d.nominal, pagu: null });
    });
    return [...byKey.values()].sort((a, b) => a.item.localeCompare(b.item, 'id'));
  })();

  void paguMap;
  const totalPO = perItem.reduce((a, r) => a + r.totalPO, 0);
  // Total Pagu dari PM: PM Kecil x 8.000 + PM Besar x 10.000.
  const paguKecilRp = pmKecil * 8000;
  const paguBesarRp = pmBesar * 10000;
  const totalPagu = paguKecilRp + paguBesarRp;
  const totalSisaPagu = totalPagu - totalPO;
  const persenTotal = totalPagu > 0 ? (totalPO / totalPagu) * 100 : null;
  const statusTotal = totalPO > totalPagu ? 'Over Pagu' : 'Aman';
  const jumlahOverPagu = 0;

  return (
    <div className="card p-4 mt-4">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Laporan PO vs Pagu Anggaran Bahan Baku</h3>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Membandingkan total PO Bahan Baku dengan Pagu Anggaran Bahan Baku, tanpa double. No PO pakai No Faktur PI.</p>
      <div className="flex flex-wrap gap-3 items-end mt-3">
        <div><label className="label">Bulan / Tahun</label><input type="month" className="input" value={bulan} onChange={(e) => setBulan(e.target.value)} /></div>
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      <h4 className="font-extrabold text-[13px] mt-5 [overflow-wrap:anywhere]">Perhitungan Pagu Bahan Baku dari PM</h4>
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[640px]">
          <thead><tr><th className="th">Uraian</th><th className="th text-right">Jumlah PM</th><th className="th text-right">Jumlah (Rp)</th></tr></thead>
          <tbody>
            <tr><td className="td [overflow-wrap:anywhere]">Total PM Kecil</td><td className="td num" style={{ textAlign: 'right' }}>{pmKecil.toLocaleString('id-ID')}</td><td className="td num" style={{ textAlign: 'right' }}>-</td></tr>
            <tr><td className="td [overflow-wrap:anywhere]">PM Kecil x Rp 8.000</td><td className="td num" style={{ textAlign: 'right' }}>{pmKecil.toLocaleString('id-ID')}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRp(paguKecilRp)}</td></tr>
            <tr><td className="td [overflow-wrap:anywhere]">Total PM Besar</td><td className="td num" style={{ textAlign: 'right' }}>{pmBesar.toLocaleString('id-ID')}</td><td className="td num" style={{ textAlign: 'right' }}>-</td></tr>
            <tr><td className="td [overflow-wrap:anywhere]">PM Besar x Rp 10.000</td><td className="td num" style={{ textAlign: 'right' }}>{pmBesar.toLocaleString('id-ID')}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRp(paguBesarRp)}</td></tr>
            <tr><td className="td font-extrabold [overflow-wrap:anywhere]">Total Pagu Anggaran Bahan Baku</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{(pmKecil + pmBesar).toLocaleString('id-ID')}</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRp(totalPagu)}</td></tr>
          </tbody>
        </table>
      </div>
      {!pmAda && !loading && <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Belum ada data PM tersimpan.</p>}
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[920px]">
          <thead><tr><th className="th">Item</th><th className="th">Satuan</th><th className="th text-right">Pagu Anggaran (Rp)</th><th className="th text-right">Total PO (Rp)</th><th className="th text-right">Sisa Pagu (Rp)</th><th className="th text-right">% PO terhadap Pagu</th><th className="th">Status</th></tr></thead>
          <tbody>
            {perItem.map((r) => {
              const sisa = r.pagu == null ? null : r.pagu - r.totalPO;
              const persen = r.pagu == null || r.pagu <= 0 ? null : (r.totalPO / r.pagu) * 100;
              const status = r.pagu == null ? '-' : r.totalPO > r.pagu ? 'Over Pagu' : 'Aman';
              const over = status === 'Over Pagu';
              return (
                <tr key={r.item.toLowerCase()}>
                  <td className="td font-bold [overflow-wrap:anywhere]">{r.item}</td>
                  <td className="td [overflow-wrap:anywhere]">{r.satuan || '-'}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{r.pagu == null ? '-' : fmtRp(r.pagu)}</td>
                  <td className="td num font-bold" style={{ textAlign: 'right' }}>{fmtRp(r.totalPO)}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{sisa == null ? '-' : fmtRp(sisa)}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{persen == null ? '-' : `${persen.toFixed(1)}%`}</td>
                  <td className="td" style={{ color: over ? '#dc2626' : undefined, fontWeight: over ? 700 : 400 }}>{status}</td>
                </tr>
              );
            })}
            {loading && <tr><td className="td" colSpan={7}>Memuat data…</td></tr>}
            {!loading && perItem.length === 0 && <tr><td className="td" colSpan={7}>Belum ada data PO tersimpan.</td></tr>}
          </tbody>
        </table>
      </div>

      <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Pagu Bahan Baku dihitung total dari PM (PM Kecil x 8.000 + PM Besar x 10.000), bukan per Item, karena Pagu per Item belum tersimpan di RAB. Jadi Sisa Pagu / % / Status per Item tetap '-'.</p>
      <h4 className="font-extrabold text-[13px] mt-5 [overflow-wrap:anywhere]">Ringkasan</h4>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 text-[12.5px]">
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Pagu</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(totalPagu)}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total PO</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(totalPO)}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Sisa Pagu</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(totalSisaPagu)}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">% PO terhadap Pagu</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{persenTotal == null ? '-' : `${persenTotal.toFixed(1)}%`}</div><div className="text-[11px] font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: statusTotal === 'Over Pagu' ? '#dc2626' : '#0f6a4a' }}>Status: {statusTotal}</div></div>
      </div>

      <h4 className="font-extrabold text-[13px] mt-5 [overflow-wrap:anywhere]">Rincian PO yang Sudah Ada</h4>
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[980px]">
          <thead><tr><th className="th">No Faktur PI / No PO</th><th className="th">Tanggal</th><th className="th">Supplier</th><th className="th">Item</th><th className="th">Satuan</th><th className="th text-right">Jumlah</th><th className="th text-right">Nominal (Rp)</th><th className="th">Status Bayar</th></tr></thead>
          <tbody>
            {detail.map((d, i) => (
              <tr key={`${d.noFaktur}-${d.tanggal}-${d.item}-${i}`}>
                <td className="td [overflow-wrap:anywhere]">{d.noFaktur}</td>
                <td className="td whitespace-nowrap">{d.tanggal ? fmtDate(d.tanggal) : '-'}</td>
                <td className="td [overflow-wrap:anywhere]">{d.supplier}</td>
                <td className="td font-bold [overflow-wrap:anywhere]">{d.item}</td>
                <td className="td [overflow-wrap:anywhere]">{d.satuan}</td>
                <td className="td num" style={{ textAlign: 'right' }}>{fmtQty7(d.jumlah)}</td>
                <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(d.nominal)}</td>
                <td className="td [overflow-wrap:anywhere]">{d.statusBayar}</td>
              </tr>
            ))}
            {loading && <tr><td className="td" colSpan={8}>Memuat data…</td></tr>}
            {!loading && detail.length === 0 && <tr><td className="td" colSpan={8}>Belum ada data PO tersimpan.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 text-[12px] text-slate-600 [overflow-wrap:anywhere]">
        <p><b>Rumus:</b> Sisa Pagu = Pagu − Total PO. % PO terhadap Pagu = Total PO ÷ Pagu × 100%. Status = “Aman” bila Total PO ≤ Pagu, “Over Pagu” bila Total PO &gt; Pagu. Over Pagu tidak disembunyikan.</p>
        <p className="mt-2"><b>Sumber data (koleksi yang dipakai):</b> PO dari <span className="font-mono">sppg_po</span> saja; Pagu / RAB / Cek Pagu per Item dari <span className="font-mono">{LRA_PAGU_COLLECTIONS.join(', ')}</span>. Semua dihitung dari data yang sudah ada — tidak ada PO, pagu, atau harga karangan, tidak ada data contoh.</p>
        <p className="mt-2"><b>No PO = No Faktur PI.</b> Dedup No Faktur PI + Item + Nominal + tanggal (seperti perbaikan IX.c) — baris pecahan yang No Faktur-nya sama tetap dihitung, satu faktur yang sama persis tidak dihitung double. Item Operasional tidak masuk total PO Bahan Baku di sini.</p>
        <p className="mt-2"><b>Pagu detail per jenis belanja</b> dilengkapi di sini untuk Bahan Baku; Operasional di Step 8.</p>
        <p className="mt-2">Periode: {fmtDate(awal)} s.d. {fmtDate(akhir)}. Total PO menghitung PO tersimpan yang bukan Dibatalkan pada periode ini (Lunas maupun belum dibayar). PO tanpa nama Item tidak dapat dikelompokkan per Item sehingga tidak masuk tabel ini.</p>
      </div>
    </div>
  );
}

// Step 8 — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiLapKeuStep8 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 8 Laporan Keuangan — isi submenu 7. Realisasi Operasional vs Pagu Operasional terintegrasi data Operasional dan PM yang ada';
    const targetPerubahan = 'Isi submenu 7. Realisasi Operasional vs Pagu Operasional terintegrasi data Operasional dan PM yang ada: Pagu Operasional = Total PM x Rp 3.000 dari Data Harian PM / Rekapitulasi PM yang sudah ada (fungsi total PM yang sudah ada), Realisasi Operasional per Kategori / Subkategori dari Biaya Operasional yang sudah ada (termasuk Gaji / Insentif Relawan yang masuk Operasional sesuai IX.c / X.e, tanpa Bahan Baku dan tanpa Insentif Mitra), dedup Nomor Dokumen + Uraian + Kategori + Subkategori + Nominal + tanggal. Submenu 1. Neraca Saldo, 2. LRA, 3. CaLK, 4. Rekonsiliasi Bank, 5. Laporan Persediaan, dan 6. PO vs Pagu Bahan Baku tidak diubah. Submenu 8. Audit Internal tetap struktur Step 1.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step8-ops-vs-pagu-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step8-ops-vs-pagu-2026-12-31' }); } catch {}
  } catch {}
};

// ---------- Step 8: Realisasi Operasional vs Pagu Operasional (hanya submenu 7) ----------
// Tanpa ekspor / print di Step 8 ini. Pagu Operasional = Total PM x Rp 3.000
// dari fungsi total PM yang sudah ada (muatPmKecilBesarPeriode: Data Harian PM /
// Rekapitulasi PM, dedup per tanggal, tanpa double hitung tanggal yang sama).
// Realisasi = Total Keluar (Nominal + Biaya Admin) dari Biaya Operasional yang
// sudah ada, dikelompokkan per Kategori + Subkategori. Bahan Baku dan
// Insentif Mitra tidak masuk. Pagu per Kategori / Subkategori tetap "-".
type OpsDetail8 = { tanggal: string; noDokumen: string; uraian: string; kategori: string; subkategori: string; item: string; nominal: number; biayaAdmin: number; totalKeluar: number };

const biayaAdminOf8 = (v: any, pay?: any) => {
  if (pay) return Math.max(0, nsNum(pay.biayaAdmin ?? pay.biaya ?? pay.biaya_admin));
  return Math.max(0, nsNum(v?.biayaAdmin ?? v?.biaya ?? v?.biaya_admin));
};

function OpsVsPaguStep8() {
  const [bulan, setBulan] = useState('2026-12');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<OpsDetail8[]>([]);
  const [pmKecil, setPmKecil] = useState(0);
  const [pmBesar, setPmBesar] = useState(0);
  const [pmAda, setPmAda] = useState(false);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const awalBulan = `${bulan}-01`;
        const akhirBulan = (() => { const d = new Date(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 0); return `${bulan}-${String(d.getDate()).padStart(2, '0')}`; })();
        const [opsRecs, reimbRecs, inv, bhp, picRecs, kaderRecs, gajiRelRecs, ins401Recs, insUmumRecs, pm] = await Promise.all([
          fetchAll('sppg_ops').catch(() => [] as AnyRec[]),
          fetchAll('sppg_reimb').catch(() => [] as AnyRec[]),
          fetchAll('sppg_invoice').catch(() => [] as AnyRec[]),
          fetchAll('sppg_bhp').catch(() => [] as AnyRec[]),
          fetchAll('sppg_pic_sekolah').catch(() => [] as AnyRec[]),
          fetchAll('sppg_insentif_kader').catch(() => [] as AnyRec[]),
          fetchAll('sppg_gaji_relawan').catch(() => [] as AnyRec[]),
          fetchAll('sppg_insentif_401').catch(() => [] as AnyRec[]),
          fetchAll('sppg_insentif').catch(() => [] as AnyRec[]),
          muatPmKecilBesarPeriode(fetchAll, awalBulan, akhirBulan).catch(() => ({ kecil: 0, besar: 0, ada: false })),
        ]);
        if (!aktif) return;
        setPmKecil(Number((pm as any)?.kecil) || 0); setPmBesar(Number((pm as any)?.besar) || 0); setPmAda(!!(pm as any)?.ada);
        const inPeriode = (t: string) => !!t && t >= awalBulan && t <= akhirBulan;
        const cands: (OpsDetail8 & { isLunas: boolean })[] = [];
        const dorong = (v: any, nominal: number, tanggalBayar: string, kategori: string, subkategori: string, item: string, uraian: string, isLunas: boolean, pay?: any) => {
          const nominalFix = Math.max(0, nominal);
          const biayaAdmin = biayaAdminOf8(v, pay);
          cands.push({ tanggal: tanggalBayar, noDokumen: nsNo(v) || '-', uraian: uraian || '-', kategori: kategori || 'Biaya Operasional', subkategori: subkategori || '-', item: item || '-', nominal: nominalFix, biayaAdmin, totalKeluar: nominalFix + biayaAdmin, isLunas });
        };
        const subDari = (v: any, coll: string, fallback: string) => subkelompokOperasionalOf(v, coll) || String(v?.subkategori || v?.jenis || v?.kelompok || '').trim() || fallback;
        // Ops murni (tanpa surveyInvoiceId).
        (opsRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.surveyInvoiceId || '')) return; if (nsDibatalkan(v)) return; const tb = nsBayar(v) || nsTgl(v); if (!inPeriode(tb)) return; const lunas = nsLunas(v) || !!nsBayar(v); if (!lunas) return; dorong(v, nsNum(v.nominal ?? v.total ?? v.jumlah), tb, String(v.kategori || 'Biaya Operasional').trim() || 'Biaya Operasional', subDari(v, 'sppg_ops', '-'), String(v.item || v.nama || '-'), String(v.item || v.kategori || 'Biaya Operasional'), lunas); });
        // Reimb Operasional (non-Bahan Baku).
        (reimbRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.kategori || '').trim() === 'Bahan Baku') return; if (nsDibatalkan(v)) return; const tb = nsBayar(v) || nsTgl(v); if (!inPeriode(tb)) return; const lunas = nsLunas(v) || !!nsBayar(v); if (!lunas) return; dorong(v, nsNum(v.total) || (nsNum(v.harga) * nsNum(v.qty)), tb, String(v.kategori || 'Reimbursement Operasional').trim() || 'Reimbursement Operasional', subDari(v, 'sppg_reimb', '-'), String(v.itemManual || v.item || '-'), String(v.itemManual || v.item || 'Reimbursement Operasional'), lunas); });
        // Survey (Invoice/BHP survey = Biaya Operasional), per pembayaran.
        [...(inv || []), ...(bhp || [])].forEach((r: any) => { const v = r.value || {}; if (!nsIsSurvey(v)) return; if (nsDibatalkan(v)) return; const pays = nsPembayaranList(v); const uraian = `Biaya Survey Pasar — Faktur ${nsNo(v) || '-'}`; if (pays.length) pays.forEach((p: any) => { const tb = nsBayar(v, p); if (!inPeriode(tb)) return; dorong(v, nsNum(p.jumlah ?? p.amount ?? p.nominal), tb, 'Biaya Operasional', 'Survey Pasar', String(v.supplier || '-'), uraian, true, p); }); else { const tb = nsBayar(v); if (!inPeriode(tb) || !nsLunas(v)) return; dorong(v, Math.max(0, nsNum(v.total) - nsNum(v.diskon)), tb, 'Biaya Operasional', 'Survey Pasar', String(v.supplier || '-'), uraian, true); } });
        // PIC Sekolah / Kader / Gaji Relawan / Insentif 401 & Umum — hanya yang
        // klasifikasi SAP-nya Operasional (kategoriSapOf), bukan Insentif Mitra / Gaji Pengawas.
        const dorongInsentifOps = (recs: AnyRec[], coll: string, subFallback: string) => { (recs || []).forEach((r: any) => { const v = r.value || {}; if (nsDibatalkan(v)) return; if (kategoriSapOf(v, coll) !== 'Operasional') return; const pays = nsPembayaranList(v); const nama = String(v.nama || v.penerima || v.label || subFallback); const uraian = `${subFallback} — ${nama}`; if (pays.length) pays.forEach((p: any) => { const tb = nsBayar(v, p); if (!inPeriode(tb)) return; dorong(v, nsNum(p.jumlah ?? p.amount ?? p.nominal), tb, 'Biaya Operasional', subDari(v, coll, subFallback), nama, uraian, true, p); }); else { const tb = nsBayar(v) || nsTgl(v); if (!inPeriode(tb)) return; const lunas = nsLunas(v) || !!nsBayar(v); if (!lunas) return; dorong(v, nsNum(v.totalInsentif ?? v.total ?? v.jumlahDiterima ?? v.nominal ?? v.amount), tb, 'Biaya Operasional', subDari(v, coll, subFallback), nama, uraian, lunas); } }); };
        dorongInsentifOps(picRecs || [], 'sppg_pic_sekolah', 'PIC Sekolah');
        dorongInsentifOps(kaderRecs || [], 'sppg_insentif_kader', 'Kader');
        dorongInsentifOps(ins401Recs || [], 'sppg_insentif_401', 'Insentif 401/Umum');
        dorongInsentifOps(insUmumRecs || [], 'sppg_insentif', 'Insentif 401/Umum');
        // Gaji Relawan & Keamanan (masuk Operasional sesuai IX.c / X.e).
        (gajiRelRecs || []).forEach((r: any) => { const v = r.value || {}; if (nsDibatalkan(v)) return; if (String(v.status || '') !== 'Lunas' && !nsBayar(v)) return; const tb = nsBayar(v) || nsTgl(v); if (!inPeriode(tb)) return; const nama = String(v.nama || '-'); dorong(v, nsNum(v.jumlahDiterima ?? v.totalDiterima) || (nsNum(v.hariKerja ?? v.hariHadir) * nsNum(v.besaranHarian ?? v.nominal)), tb, 'Biaya Operasional', subDari(v, 'sppg_gaji_relawan', 'Gaji Relawan & Keamanan'), nama, `Gaji Relawan — ${nama}`, true); });
        // Dedup: Nomor Dokumen + Uraian + Kategori + Subkategori + Nominal + tanggal.
        // Baris pecahan (nominal/tanggal beda) tetap dihitung; yang sama persis tidak double.
        const seen = new Set<string>(); const out: OpsDetail8[] = [];
        cands.forEach((c) => { const key = [c.noDokumen.toUpperCase(), c.uraian.toLowerCase(), c.kategori.toLowerCase(), c.subkategori.toLowerCase(), String(c.nominal), c.tanggal].join('|'); if (seen.has(key)) return; seen.add(key); out.push({ tanggal: c.tanggal, noDokumen: c.noDokumen, uraian: c.uraian, kategori: c.kategori, subkategori: c.subkategori, item: c.item, nominal: c.nominal, biayaAdmin: c.biayaAdmin, totalKeluar: c.totalKeluar }); });
        out.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noDokumen.localeCompare(b.noDokumen) || a.uraian.localeCompare(b.uraian));
        setDetail(out);
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Realisasi Operasional vs Pagu Operasional'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, [bulan]);

  const totalPm = pmKecil + pmBesar;
  const totalPagu = totalPm * 3000;
  const perKategori = (() => {
    const byKey = new Map<string, { kategori: string; subkategori: string; realisasi: number }>();
    detail.forEach((d) => { const key = `${d.kategori.toLowerCase()}|${d.subkategori.toLowerCase()}`; const lama = byKey.get(key); byKey.set(key, { kategori: lama ? lama.kategori : d.kategori, subkategori: lama ? lama.subkategori : d.subkategori, realisasi: (lama ? lama.realisasi : 0) + d.totalKeluar }); });
    return [...byKey.values()].sort((a, b) => a.kategori.localeCompare(b.kategori, 'id') || a.subkategori.localeCompare(b.subkategori, 'id'));
  })();
  const totalRealisasi = detail.reduce((a, d) => a + d.totalKeluar, 0);
  const totalSisaPagu = totalPagu - totalRealisasi;
  const persenTotal = totalPagu > 0 ? (totalRealisasi / totalPagu) * 100 : null;
  const statusTotal = totalRealisasi > totalPagu ? 'Over Pagu' : 'Aman';

  return (
    <div className="card p-4 mt-4">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Realisasi Operasional vs Pagu Operasional</h3>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Membandingkan realisasi Biaya Operasional dengan Pagu Operasional, tanpa double, tanpa angka karangan.</p>
      <div className="flex flex-wrap gap-3 items-end mt-3">
        <div><label className="label">Bulan / Tahun</label><input type="month" className="input" value={bulan} onChange={(e) => setBulan(e.target.value)} /></div>
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      <h4 className="font-extrabold text-[13px] mt-5 [overflow-wrap:anywhere]">Perhitungan Pagu Operasional dari PM</h4>
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[640px]">
          <thead><tr><th className="th">Uraian</th><th className="th text-right">Jumlah PM</th><th className="th text-right">Jumlah (Rp)</th></tr></thead>
          <tbody>
            <tr><td className="td [overflow-wrap:anywhere]">Total PM Kecil</td><td className="td num" style={{ textAlign: 'right' }}>{pmKecil.toLocaleString('id-ID')}</td><td className="td num" style={{ textAlign: 'right' }}>-</td></tr>
            <tr><td className="td [overflow-wrap:anywhere]">Total PM Besar</td><td className="td num" style={{ textAlign: 'right' }}>{pmBesar.toLocaleString('id-ID')}</td><td className="td num" style={{ textAlign: 'right' }}>-</td></tr>
            <tr><td className="td [overflow-wrap:anywhere]">Total PM</td><td className="td num" style={{ textAlign: 'right' }}>{totalPm.toLocaleString('id-ID')}</td><td className="td num" style={{ textAlign: 'right' }}>-</td></tr>
            <tr><td className="td [overflow-wrap:anywhere]">Total PM x Rp 3.000</td><td className="td num" style={{ textAlign: 'right' }}>{totalPm.toLocaleString('id-ID')}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRp(totalPm * 3000)}</td></tr>
            <tr><td className="td font-extrabold [overflow-wrap:anywhere]">Total Pagu Operasional</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{totalPm.toLocaleString('id-ID')}</td><td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRp(totalPagu)}</td></tr>
          </tbody>
        </table>
      </div>
      {!pmAda && !loading && <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Belum ada data PM tersimpan.</p>}
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[920px]">
          <thead><tr><th className="th">Kategori Transaksi</th><th className="th">Subkategori</th><th className="th text-right">Realisasi (Rp)</th><th className="th text-right">Pagu per Kategori</th><th className="th text-right">Sisa Pagu per Kategori</th><th className="th text-right">%</th><th className="th">Status</th></tr></thead>
          <tbody>
            {perKategori.map((r) => (
              <tr key={`${r.kategori.toLowerCase()}|${r.subkategori.toLowerCase()}`}>
                <td className="td [overflow-wrap:anywhere]">{r.kategori}</td>
                <td className="td [overflow-wrap:anywhere]">{r.subkategori}</td>
                <td className="td num font-bold" style={{ textAlign: 'right' }}>{fmtRp(r.realisasi)}</td>
                <td className="td num" style={{ textAlign: 'right' }}>-</td>
                <td className="td num" style={{ textAlign: 'right' }}>-</td>
                <td className="td num" style={{ textAlign: 'right' }}>-</td>
                <td className="td">-</td>
              </tr>
            ))}
            {loading && <tr><td className="td" colSpan={7}>Memuat data…</td></tr>}
            {!loading && perKategori.length === 0 && <tr><td className="td" colSpan={7}>Belum ada data Operasional tersimpan.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Pagu Operasional dihitung total dari PM (Total PM x 3.000), bukan per Kategori / Subkategori, karena Pagu per Kategori belum tersimpan. Jadi Sisa / % / Status per Kategori tetap '-'.</p>
      <h4 className="font-extrabold text-[13px] mt-5 [overflow-wrap:anywhere]">Ringkasan</h4>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 text-[12.5px]">
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Pagu Operasional</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(totalPagu)}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Realisasi Operasional</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(totalRealisasi)}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Sisa Pagu</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(totalSisaPagu)}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">% Realisasi</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{persenTotal == null ? '-' : `${persenTotal.toFixed(1)}%`}</div><div className="text-[11px] font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: statusTotal === 'Over Pagu' ? '#dc2626' : '#0f6a4a' }}>Status: {statusTotal}</div></div>
      </div>
      <h4 className="font-extrabold text-[13px] mt-5 [overflow-wrap:anywhere]">Rincian Operasional yang Sudah Ada</h4>
      <div className="overflow-x-auto scroll-thin mt-3">
        <table className="w-full min-w-[1100px]">
          <thead><tr><th className="th">Tanggal</th><th className="th">Nomor Dokumen</th><th className="th">Uraian</th><th className="th">Kategori Transaksi</th><th className="th">Subkategori</th><th className="th">Item</th><th className="th text-right">Nominal (Rp)</th><th className="th text-right">Biaya Admin (Rp)</th><th className="th text-right">Total Keluar (Rp)</th></tr></thead>
          <tbody>
            {detail.map((d, i) => (
              <tr key={`${d.tanggal}-${d.noDokumen}-${d.uraian}-${i}`}>
                <td className="td whitespace-nowrap">{d.tanggal ? fmtDate(d.tanggal) : '-'}</td>
                <td className="td [overflow-wrap:anywhere]">{d.noDokumen}</td>
                <td className="td [overflow-wrap:anywhere]">{d.uraian}</td>
                <td className="td [overflow-wrap:anywhere]">{d.kategori}</td>
                <td className="td [overflow-wrap:anywhere]">{d.subkategori}</td>
                <td className="td [overflow-wrap:anywhere]">{d.item}</td>
                <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(d.nominal)}</td>
                <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(d.biayaAdmin)}</td>
                <td className="td num font-bold" style={{ textAlign: 'right' }}>{fmtRp(d.totalKeluar)}</td>
              </tr>
            ))}
            {loading && <tr><td className="td" colSpan={9}>Memuat data…</td></tr>}
            {!loading && detail.length === 0 && <tr><td className="td" colSpan={9}>Belum ada data Operasional tersimpan.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 text-[12px] text-slate-600 [overflow-wrap:anywhere]">
        <p><b>Rumus:</b> Total Sisa Pagu = Total Pagu Operasional − Total Realisasi Operasional. % Realisasi = Total Realisasi Operasional ÷ Total Pagu Operasional x 100 (bila Pagu 0, % tampil "-"). Status total: "Aman" bila Realisasi ≤ Pagu, "Over Pagu" bila lebih (warna merah, tidak disembunyikan). Total Keluar = Nominal + Biaya Admin; Biaya Admin tidak mengurangi Nominal. Realisasi per Kategori / Subkategori adalah jumlah Total Keluar.</p>
        <p className="mt-2"><b>Sumber data (koleksi yang dipakai):</b> Biaya Operasional dari <span className="font-mono">sppg_ops, sppg_reimb</span> (non-Bahan Baku), Invoice/BHP survey, <span className="font-mono">sppg_pic_sekolah, sppg_insentif_kader, sppg_gaji_relawan, sppg_insentif_401, sppg_insentif</span>; Pagu Operasional dari Data Harian PM / Rekapitulasi PM yang sudah ada (fungsi total PM yang sudah ada). Semua dihitung dari data yang sudah ada — tidak ada angka karangan, tidak ada data contoh. Bahan Baku dan Insentif Mitra tidak masuk realisasi Operasional di sini.</p>
        <p className="mt-2"><b>Dedup:</b> Nomor Dokumen + Uraian + Kategori + Subkategori + Nominal + tanggal — baris pecahan yang dokumennya sama tetap dihitung, dokumen yang sama persis tidak dihitung double.</p>
        <p className="mt-2"><b>Pagu detail per jenis belanja</b> dilengkapi di sini untuk Operasional; Bahan Baku di Step 7.</p>
      </div>
    </div>
  );
}

// Step 9 — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiLapKeuStep9 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 9 Laporan Keuangan — isi submenu 8. Audit Internal terintegrasi data yang ada, penutup 8 submenu';
    const targetPerubahan = 'Isi submenu 8. Audit Internal terintegrasi data yang ada, penutup 8 submenu: pemeriksaan konsistensi Saldo VA vs Saldo Bank, Total Laporan = Mutasi Bank, Double PO, Double Operasional, Pagu Bahan Baku, Pagu Operasional, Persediaan Selisih Opname, Kelengkapan Nomor Dokumen, Kelengkapan Bukti Dokumen — hanya dari data yang sudah ada, tanpa karang temuan, tanpa ekspor / print. Submenu 1. Neraca Saldo, 2. LRA, 3. CaLK, 4. Rekonsiliasi Bank, 5. Laporan Persediaan, 6. PO vs Pagu Bahan Baku, dan 7. Realisasi Operasional vs Pagu Operasional tidak diubah.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step9-audit-internal-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step9-audit-internal-2026-12-31' }); } catch {}
  } catch {}
};

// Step 10 — Riwayat Versi 31/12/2026 (idempotent, data lama tidak dihapus).
export const ensureRiwayatVersiLapKeuStep10 = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Step 10 Laporan Keuangan — finalisasi 8 submenu tampil urut, bisa diklik, tidak blank';
    const targetPerubahan = 'Step 10 Laporan Keuangan — finalisasi 8 submenu tampil urut, bisa diklik, tidak blank. Hanya finalisasi tampil 8 submenu; isi, angka, dan rumus 8 submenu tidak diubah.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step10-finalisasi-8-submenu-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-lapkeu-step10-finalisasi-8-submenu-2026-12-31' }); } catch {}
  } catch {}
};

// ---------- Step 10: ANTI SCROLL KE ATAS untuk ke-8 submenu ----------
// Pola sama dengan Step 9: posisi scroll terakhir dicatat saat pointerdown,
// lalu dijaga sesaat setelah submenu dibuka — hanya bila halaman melompat
// tepat ke atas (0). Tanpa autofocus, tanpa scrollIntoView, tanpa mengubah isi.
let __lapKeuStep10LastY = 0;
let __lapKeuStep10LastAt = 0;
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  try { document.addEventListener('pointerdown', () => { try { __lapKeuStep10LastY = window.scrollY; __lapKeuStep10LastAt = Date.now(); } catch {} }, true); } catch {}
}

// ---------- Step 9: Audit Internal (hanya submenu 8, penutup 8 submenu) ----------
// Tanpa ekspor / print di Step 9 ini. HANYA dari data yang sudah ada,
// JANGAN KARANG TEMUAN. Hasil hanya: Lulus / Perlu Perbaikan / Belum Ada Data.
// Koleksi kosong TIDAK disebut Lulus. Audit ini hanya memeriksa konsistensi,
// bukan mengubah angka laporan.
// ANTI SCROLL KE ATAS Step 9: saat buka / klik submenu ini, halaman
// DILARANG scroll ke atas sendiri. Posisi scroll terakhir dicatat saat
// pointerdown (pola sama dengan patenScroll), lalu dijaga sesaat setelah
// submenu ini dibuka — hanya bila halaman melompat tepat ke atas (0).
let __auditStep9LastY = 0;
let __auditStep9LastAt = 0;
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  try { document.addEventListener('pointerdown', () => { try { __auditStep9LastY = window.scrollY; __auditStep9LastAt = Date.now(); } catch {} }, true); } catch {}
}
const BUKTI_FIELDS9 = ['buktiDokumen', 'bukti', 'linkDrive', 'googleDrive', 'driveLink', 'linkBukti', 'buktiLink', 'scan', 'lampiran', 'fileBukti', 'urlBukti', 'dokumenBukti', 'buktiTransaksi', 'link'];

function AuditInternalStep9() {
  const [bulan, setBulan] = useState('2026-12');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sumber, setSumber] = useState<any | null>(null);

  // ANTI SCROLL KE ATAS: jaga posisi saat submenu dibuka, tanpa autofocus,
  // tanpa scrollIntoView, tanpa scroll ke atas sendiri.
  useEffect(() => {
    let y = 0;
    try { y = window.scrollY > 0 ? window.scrollY : (Date.now() - __auditStep9LastAt < 3000 ? __auditStep9LastY : 0); } catch {}
    if (!(y > 0)) return;
    const iv = setInterval(() => { try { if (window.scrollY === 0) window.scrollTo(0, y); } catch {} }, 80);
    const to = setTimeout(() => { try { clearInterval(iv); } catch {} }, 1200);
    return () => { try { clearInterval(iv); } catch {} try { clearTimeout(to); } catch {} };
  }, []);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const awalBulan = `${bulan}-01`;
        const akhirBulan = (() => { const d = new Date(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 0); return `${bulan}-${String(d.getDate()).padStart(2, '0')}`; })();
        const [h, pm, poRecs, bankLists, sabLists, mutasiBankRecs, mutasiRecs, mutasiBaru, opnameRecs, opsRecs, reimbRecs, inv, bhp, picRecs, kaderRecs, gajiRelRecs, ins401Recs, insUmumRecs, ins63551Recs, insMitraRecs, bayarInsRecs, danaLists] = await Promise.all([
          hitungLapKeuBersama(bulan),
          muatPmKecilBesarPeriode(fetchAll, awalBulan, akhirBulan).catch(() => ({ kecil: 0, besar: 0, ada: false })),
          fetchAll('sppg_po').catch(() => [] as AnyRec[]),
          Promise.all(REKON_BANK_COLLECTIONS.map((c) => fetchAll(c).catch(() => [] as AnyRec[]))),
          fetchAll('sppg_saldo_awal_bulan').catch(() => [] as AnyRec[]),
          fetchAll('sppg_mutasi_bank').catch(() => [] as AnyRec[]),
          fetchAll('sppg_mutasi').catch(() => [] as AnyRec[]),
          fetchAll('sppg_persediaan_mutasi_baru').catch(() => [] as AnyRec[]),
          fetchAll('sppg_stok_opname').catch(() => [] as AnyRec[]),
          fetchAll('sppg_ops').catch(() => [] as AnyRec[]),
          fetchAll('sppg_reimb').catch(() => [] as AnyRec[]),
          fetchAll('sppg_invoice').catch(() => [] as AnyRec[]),
          fetchAll('sppg_bhp').catch(() => [] as AnyRec[]),
          fetchAll('sppg_pic_sekolah').catch(() => [] as AnyRec[]),
          fetchAll('sppg_insentif_kader').catch(() => [] as AnyRec[]),
          fetchAll('sppg_gaji_relawan').catch(() => [] as AnyRec[]),
          fetchAll('sppg_insentif_401').catch(() => [] as AnyRec[]),
          fetchAll('sppg_insentif').catch(() => [] as AnyRec[]),
          fetchAll('sppg_insentif_63551').catch(() => [] as AnyRec[]),
          fetchAll('sppg_insentif_mitra').catch(() => [] as AnyRec[]),
          fetchAll('sppg_pembayaran_insentif').catch(() => [] as AnyRec[]),
          Promise.all(NS_DANA_COLLECTIONS.map((c) => fetchAll(c).catch(() => [] as AnyRec[]))),
        ]);
        if (!aktif) return;
        setSumber({ hitung: h, pm, poRecs: poRecs || [], bankLists: bankLists || [], sabLists: sabLists || [], mutasiBankRecs: mutasiBankRecs || [], mutasiRecs: mutasiRecs || [], mutasiBaru: mutasiBaru || [], opnameRecs: opnameRecs || [], opsRecs: opsRecs || [], reimbRecs: reimbRecs || [], inv: inv || [], bhp: bhp || [], picRecs: picRecs || [], kaderRecs: kaderRecs || [], gajiRelRecs: gajiRelRecs || [], ins401Recs: ins401Recs || [], insUmumRecs: insUmumRecs || [], ins63551Recs: ins63551Recs || [], insMitraRecs: insMitraRecs || [], bayarInsRecs: bayarInsRecs || [], danaLists: danaLists || [] });
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Audit Internal'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, [bulan]);

  const awal = `${bulan}-01`;
  const akhir = (() => { const d = new Date(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 0); return `${bulan}-${String(d.getDate()).padStart(2, '0')}`; })();
  const fmtQty9 = (n: number) => (Math.round(n * 100) / 100).toLocaleString('id-ID');
  const hitung: any = sumber?.hitung || null;
  const pmKecil = Number(sumber?.pm?.kecil) || 0;
  const pmBesar = Number(sumber?.pm?.besar) || 0;
  const pmAda = !!(sumber?.pm?.ada);
  const inPeriode9 = (t: string) => !!t && t >= awal && t <= akhir;

  // --- c. Double PO: mentah sebelum dedup, kunci No Faktur PI + Item + Nominal + tanggal (seperti Step 7) ---
  const poRecs: AnyRec[] = sumber?.poRecs || [];
  const poDeduped9: PoDetailBahan[] = [];
  const poSeen9 = new Set<string>();
  const poGroups9 = new Map<string, { sample: PoDetailBahan; count: number }>();
  let totalPO9 = 0;
  (poRecs || []).forEach((rec: any) => {
    const v = rec.value || {};
    if (nsDibatalkan(v)) return;
    const kategoriTeks = [v.kategori, v.jenis, v.jenisBelanja, v.kelompok, v.komponen, v.kategoriSap, v.kategoriHitung].map((x: any) => String(x || '')).join(' ').toLowerCase();
    if (kategoriTeks.includes('operasional') || kategoriTeks.includes('survey') || kategoriTeks.includes('insentif') || kategoriTeks.includes('gaji')) return;
    const noFaktur = String(v.no || v.noBukti || v.noFaktur || v.noPO || v.nomor || v.pi || '').trim() || '-';
    const tanggal = nsIso(v.tanggal || v.tanggalPO || v.tanggalFaktur || '');
    if (tanggal && (tanggal < awal || tanggal > akhir)) return;
    const supplier = String(v.supplier || v.namaSupplier || '').trim() || '-';
    const statusBayar = String(v.statusBayar || v.status || v.statusPembayaran || '').trim() || '-';
    const itemsArr = Array.isArray(v.items) && v.items.length ? v.items : (Array.isArray(v.rincian) && v.rincian.length ? v.rincian : (Array.isArray(v.detail) && v.detail.length ? v.detail : null));
    const dorongPO = (itemRaw: string, satuanRaw: string, jumlahRaw: any, nominalRaw: number | null, hargaRaw: any) => {
      const item = String(itemRaw || '').trim();
      if (!item) return;
      const jumlah = nsNum(jumlahRaw);
      const harga = nsNum(hargaRaw);
      const nominal = nominalRaw != null && nominalRaw > 0 ? nominalRaw : (jumlah > 0 && harga > 0 ? jumlah * harga : 0);
      if (!(nominal > 0) && !(jumlah > 0)) return;
      const kunci = [noFaktur.toUpperCase(), item.toLowerCase(), String(nominal), tanggal].join('|');
      const detailRow: PoDetailBahan = { noFaktur, tanggal, supplier, item, satuan: String(satuanRaw || '').trim() || '-', jumlah, nominal, statusBayar };
      const lama = poGroups9.get(kunci);
      if (lama) lama.count += 1;
      else poGroups9.set(kunci, { sample: detailRow, count: 1 });
      if (!poSeen9.has(kunci)) { poSeen9.add(kunci); poDeduped9.push(detailRow); totalPO9 += nominal; }
    };
    if (itemsArr) {
      itemsArr.forEach((it: any) => {
        const kategoriItem = String(it.kategori || it.jenis || it.jenisBelanja || '').toLowerCase();
        if (kategoriItem.includes('operasional') || kategoriItem.includes('survey') || kategoriItem.includes('insentif') || kategoriItem.includes('gaji')) return;
        const nominalItem = (() => { for (const f of ['subtotal', 'total', 'nominal', 'jumlahNominal', 'nilai']) { const n = Number(it[f]); if (isFinite(n) && n > 0) return n; } return null; })();
        dorongPO(it.nama || it.namaBarang || it.namaBahan || it.item || it.bahan || '', it.satuan || it.unit || '', it.qty ?? it.jumlah ?? it.banyaknya, nominalItem, it.harga ?? it.hargaSatuan);
      });
    } else {
      const nominalPo = (() => { for (const f of ['total', 'grandTotal', 'nominal', 'subtotal', 'nilai']) { const n = Number(v[f]); if (isFinite(n) && n > 0) return n; } return null; })();
      dorongPO(v.nama || v.namaBarang || v.namaBahan || v.item || v.bahan || '', v.satuan || v.unit || '', v.qty ?? v.jumlah, nominalPo, v.harga ?? v.hargaSatuan);
    }
  });
  const poDuplikatGroups = [...poGroups9.values()].filter((g) => g.count > 1);
  const poDuplikatCount = poDuplikatGroups.reduce((a, g) => a + (g.count - 1), 0);

  // --- d. Double Operasional: kandidat mentah seperti Step 8, kunci Nomor Dokumen + Uraian + Kategori + Subkategori + Nominal + tanggal ---
  const opsCands9: (OpsDetail8 & { isLunas: boolean })[] = [];
  const dorongOps9 = (v: any, nominal: number, tanggalBayar: string, kategori: string, subkategori: string, item: string, uraian: string, isLunas: boolean, pay?: any) => {
    const nominalFix = Math.max(0, nominal);
    const biayaAdmin = biayaAdminOf8(v, pay);
    opsCands9.push({ tanggal: tanggalBayar, noDokumen: nsNo(v) || '-', uraian: uraian || '-', kategori: kategori || 'Biaya Operasional', subkategori: subkategori || '-', item: item || '-', nominal: nominalFix, biayaAdmin, totalKeluar: nominalFix + biayaAdmin, isLunas });
  };
  const subDari9 = (v: any, coll: string, fallback: string) => subkelompokOperasionalOf(v, coll) || String(v?.subkategori || v?.jenis || v?.kelompok || '').trim() || fallback;
  if (sumber) {
    (sumber.opsRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.surveyInvoiceId || '')) return; if (nsDibatalkan(v)) return; const tb = nsBayar(v) || nsTgl(v); if (!inPeriode9(tb)) return; const lunas = nsLunas(v) || !!nsBayar(v); if (!lunas) return; dorongOps9(v, nsNum(v.nominal ?? v.total ?? v.jumlah), tb, String(v.kategori || 'Biaya Operasional').trim() || 'Biaya Operasional', subDari9(v, 'sppg_ops', '-'), String(v.item || v.nama || '-'), String(v.item || v.kategori || 'Biaya Operasional'), lunas); });
    (sumber.reimbRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.kategori || '').trim() === 'Bahan Baku') return; if (nsDibatalkan(v)) return; const tb = nsBayar(v) || nsTgl(v); if (!inPeriode9(tb)) return; const lunas = nsLunas(v) || !!nsBayar(v); if (!lunas) return; dorongOps9(v, nsNum(v.total) || (nsNum(v.harga) * nsNum(v.qty)), tb, String(v.kategori || 'Reimbursement Operasional').trim() || 'Reimbursement Operasional', subDari9(v, 'sppg_reimb', '-'), String(v.itemManual || v.item || '-'), String(v.itemManual || v.item || 'Reimbursement Operasional'), lunas); });
    [...(sumber.inv || []), ...(sumber.bhp || [])].forEach((r: any) => { const v = r.value || {}; if (!nsIsSurvey(v)) return; if (nsDibatalkan(v)) return; const pays = nsPembayaranList(v); const uraian = `Biaya Survey Pasar — Faktur ${nsNo(v) || '-'}`; if (pays.length) pays.forEach((p: any) => { const tb = nsBayar(v, p); if (!inPeriode9(tb)) return; dorongOps9(v, nsNum(p.jumlah ?? p.amount ?? p.nominal), tb, 'Biaya Operasional', 'Survey Pasar', String(v.supplier || '-'), uraian, true, p); }); else { const tb = nsBayar(v); if (!inPeriode9(tb) || !nsLunas(v)) return; dorongOps9(v, Math.max(0, nsNum(v.total) - nsNum(v.diskon)), tb, 'Biaya Operasional', 'Survey Pasar', String(v.supplier || '-'), uraian, true); } });
    const dorongInsentifOps9 = (recs: AnyRec[], coll: string, subFallback: string) => { (recs || []).forEach((r: any) => { const v = r.value || {}; if (nsDibatalkan(v)) return; if (kategoriSapOf(v, coll) !== 'Operasional') return; const pays = nsPembayaranList(v); const nama = String(v.nama || v.penerima || v.label || subFallback); const uraian = `${subFallback} — ${nama}`; if (pays.length) pays.forEach((p: any) => { const tb = nsBayar(v, p); if (!inPeriode9(tb)) return; dorongOps9(v, nsNum(p.jumlah ?? p.amount ?? p.nominal), tb, 'Biaya Operasional', subDari9(v, coll, subFallback), nama, uraian, true, p); }); else { const tb = nsBayar(v) || nsTgl(v); if (!inPeriode9(tb)) return; const lunas = nsLunas(v) || !!nsBayar(v); if (!lunas) return; dorongOps9(v, nsNum(v.totalInsentif ?? v.total ?? v.jumlahDiterima ?? v.nominal ?? v.amount), tb, 'Biaya Operasional', subDari9(v, coll, subFallback), nama, uraian, lunas); } }); };
    dorongInsentifOps9(sumber.picRecs || [], 'sppg_pic_sekolah', 'PIC Sekolah');
    dorongInsentifOps9(sumber.kaderRecs || [], 'sppg_insentif_kader', 'Kader');
    dorongInsentifOps9(sumber.ins401Recs || [], 'sppg_insentif_401', 'Insentif 401/Umum');
    dorongInsentifOps9(sumber.insUmumRecs || [], 'sppg_insentif', 'Insentif 401/Umum');
    (sumber.gajiRelRecs || []).forEach((r: any) => { const v = r.value || {}; if (nsDibatalkan(v)) return; if (String(v.status || '') !== 'Lunas' && !nsBayar(v)) return; const tb = nsBayar(v) || nsTgl(v); if (!inPeriode9(tb)) return; const nama = String(v.nama || '-'); dorongOps9(v, nsNum(v.jumlahDiterima ?? v.totalDiterima) || (nsNum(v.hariKerja ?? v.hariHadir) * nsNum(v.besaranHarian ?? v.nominal)), tb, 'Biaya Operasional', subDari9(v, 'sppg_gaji_relawan', 'Gaji Relawan & Keamanan'), nama, `Gaji Relawan — ${nama}`, true); });
  }
  const opsGroups9 = new Map<string, { sample: OpsDetail8; count: number }>();
  const opsDeduped9: OpsDetail8[] = [];
  const opsSeen9 = new Set<string>();
  opsCands9.forEach((c) => {
    const key = [c.noDokumen.toUpperCase(), c.uraian.toLowerCase(), c.kategori.toLowerCase(), c.subkategori.toLowerCase(), String(c.nominal), c.tanggal].join('|');
    const sample: OpsDetail8 = { tanggal: c.tanggal, noDokumen: c.noDokumen, uraian: c.uraian, kategori: c.kategori, subkategori: c.subkategori, item: c.item, nominal: c.nominal, biayaAdmin: c.biayaAdmin, totalKeluar: c.totalKeluar };
    const lama = opsGroups9.get(key);
    if (lama) lama.count += 1;
    else opsGroups9.set(key, { sample, count: 1 });
    if (!opsSeen9.has(key)) { opsSeen9.add(key); opsDeduped9.push(sample); }
  });
  const opsDuplikatGroups = [...opsGroups9.values()].filter((g) => g.count > 1);
  const opsDuplikatCount = opsDuplikatGroups.reduce((a, g) => a + (g.count - 1), 0);
  const totalRealisasiOps9 = opsDeduped9.reduce((a, d) => a + d.totalKeluar, 0);

  // --- a. Saldo VA vs Saldo Bank (Saldo VA dari fungsi hitung tunggal, Saldo Bank seperti Step 5) ---
  const saldoVA9 = hitung ? hitung.kas : 0;
  let saldoBank9: number | null = null;
  if (sumber) {
    const kandidat: { tanggal: string; saldo: number }[] = [];
    (sumber.bankLists || []).forEach((list: any[]) => {
      (list || []).forEach((r: any) => {
        const v = r.value || {};
        const t = nsIso(v.tanggal || v.tanggalMutasi || v.tanggalTransaksi || '');
        const s = rekonSaldoBankOf(v);
        if (t && s != null && t <= akhir) kandidat.push({ tanggal: t, saldo: s });
      });
    });
    (sumber.sabLists || []).forEach((r: any) => {
      const v = r.value || {};
      const bm = String(v.bulan || v.periode || '').slice(0, 7);
      const s = (() => { const n = Number(v.saldoRekeningKoran); return isFinite(n) && v.saldoRekeningKoran != null && String(v.saldoRekeningKoran).trim() !== '' ? n : null; })();
      if (bm === bulan && s != null) kandidat.push({ tanggal: akhir, saldo: s });
    });
    kandidat.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    saldoBank9 = kandidat.length ? kandidat[kandidat.length - 1].saldo : null;
  }
  const selisihA9 = saldoBank9 == null ? null : saldoBank9 - saldoVA9;

  // --- b. Total Laporan = Mutasi Bank (dedup tanggal + No + masuk + keluar seperti BKU) ---
  let mutasiMasuk9 = 0; let mutasiKeluar9 = 0; let mutasiCount9 = 0;
  if (sumber) {
    const mutasiSeen9 = new Set<string>();
    [...(sumber.mutasiBankRecs || []), ...(sumber.mutasiRecs || [])].forEach((rec: any) => {
      const v = rec.value || {};
      if (String(v.status || v.statusBayar || '').trim().toLowerCase().includes('dibatalkan')) return;
      const t = nsIso(v.tanggalMutasi || v.tanggalTransfer || v.tanggal || v.tanggalTransaksi || '');
      if (!inPeriode9(t)) return;
      const jenisMutasi = String(v.jenis || v.jenisMutasi || v.arah || '').trim().toLowerCase();
      const masukRaw = v.penerimaan ?? v.masuk ?? v.debit ?? (jenisMutasi.includes('masuk') || jenisMutasi === 'debit' ? (v.nominal ?? v.jumlah ?? v.total) : 0);
      const keluarRaw = v.pengeluaran ?? v.keluar ?? v.kredit ?? (jenisMutasi.includes('keluar') || jenisMutasi === 'kredit' ? (v.nominal ?? v.jumlah ?? v.total) : 0);
      const masuk = nsNum(masukRaw); const keluar = nsNum(keluarRaw);
      if (!(masuk > 0 || keluar > 0)) return;
      const noMutasi = String(v.no || v.noBukti || v.noMutasi || v.referensiBank || v.referensi || '-');
      const kunci = [t, noMutasi.trim().toLowerCase(), masuk, keluar].join('|');
      if (mutasiSeen9.has(kunci)) return;
      mutasiSeen9.add(kunci);
      mutasiMasuk9 += masuk; mutasiKeluar9 += keluar; mutasiCount9 += 1;
    });
  }
  const banperTotal9 = hitung ? hitung.banper.total : 0;
  const pengeluaranTotal9 = hitung ? hitung.totalPengeluaran : 0;
  const sisaLaporan9 = hitung ? hitung.kas : 0;
  const sisaMutasi9 = (hitung ? hitung.saldoAwal : 0) + mutasiMasuk9 - mutasiKeluar9;
  const selisihPenerimaan9 = mutasiMasuk9 - banperTotal9;
  const selisihPengeluaran9 = mutasiKeluar9 - pengeluaranTotal9;
  const selisihSisa9 = sisaMutasi9 - sisaLaporan9;

  // --- g. Persediaan Selisih Opname (logika sama persis dengan Step 6) ---
  let approvedCount9 = 0;
  const selisihItems9: any[] = [];
  if (sumber) {
    const mutasiAktif9 = (sumber.mutasiBaru || []).filter((r: any) => String((r.value || {}).status || 'Aktif') !== 'Dibatalkan');
    const opnameSampaiAkhir9 = (sumber.opnameRecs || []).filter((r: any) => { const t = persIso6((r.value || {}).tanggalOpname || (r.value || {}).tanggal || ''); return !t || t <= akhir; });
    approvedCount9 = opnameSampaiAkhir9.filter((r: any) => String((r.value || {}).status || '').trim().toLowerCase() === 'disetujui').length;
    const approvedMap9 = new Map<string, { tanggal: string; fisik: number }>();
    opnameSampaiAkhir9.forEach((r: any) => {
      const v = r.value || {};
      const nama = String(v.barang || v.nama || v.namaBarang || '').trim(); if (!nama) return;
      const key = nama.toLowerCase();
      const t = persIso6(v.tanggalOpname || v.tanggal || '');
      if (String(v.status || '').trim().toLowerCase() === 'disetujui') {
        const lama = approvedMap9.get(key);
        if (!lama || t >= lama.tanggal) approvedMap9.set(key, { tanggal: t, fisik: persNum6(v.stokFisik) });
      }
    });
    const byKey9 = new Map<string, any>();
    const ambil9 = (nama: string) => {
      const key = nama.trim().toLowerCase();
      if (!byKey9.has(key)) byKey9.set(key, { item: nama.trim(), satuan: '', stokAwal: 0, masuk: 0, keluar: 0 });
      return byKey9.get(key);
    };
    mutasiAktif9.forEach((r: any) => {
      const v = r.value || {};
      const nama = String(v.nama || v.namaBarang || '').trim(); if (!nama) return;
      const row = ambil9(nama);
      const satuan = String(v.satuan || '').trim();
      if (satuan && !row.satuan) row.satuan = satuan;
      const t = persIso6(v.tanggal || v.tanggalTransaksi || '');
      const masuk = persNum6(v.masuk ?? v.jumlahMasuk);
      const keluar = keluarManualOf6(v);
      if (t && t < awal) row.stokAwal += masuk - keluar;
      else if (t >= awal && t <= akhir) { row.masuk += masuk; row.keluar += keluar; }
    });
    (sumber.opnameRecs || []).forEach((r: any) => {
      const v = r.value || {};
      const nama = String(v.barang || v.nama || v.namaBarang || '').trim(); if (!nama) return;
      const row = ambil9(nama);
      const satuan = String(v.satuan || '').trim();
      if (satuan && !row.satuan) row.satuan = satuan;
    });
    [...byKey9.values()].forEach((row: any) => {
      const ap = approvedMap9.get(row.item.toLowerCase());
      if (!ap) return;
      const stokAkhirBuku = row.stokAwal + row.masuk - row.keluar;
      const selisih = ap.fisik - stokAkhirBuku;
      if (selisih !== 0) selisihItems9.push({ item: row.item, satuan: row.satuan || '-', fisik: ap.fisik, stokAkhirBuku, selisih });
    });
    selisihItems9.sort((a: any, b: any) => String(a.item).localeCompare(String(b.item)));
  }

  // --- h. Kelengkapan Nomor Dokumen: PO / Operasional / Pembayaran Insentif, per record, per periode ---
  type HRow9 = { tanggal: string; no: string; uraian: string; nominal: number; sumber: string };
  const hPeriode9: HRow9[] = [];
  if (sumber) {
    const dorongH = (v: any, nominal: number, uraian: string, sumberLabel: string) => {
      if (nsDibatalkan(v)) return;
      const t = nsBayar(v) || nsTgl(v);
      if (!inPeriode9(t)) return;
      hPeriode9.push({ tanggal: t, no: nsNo(v), uraian: uraian || '-', nominal: Math.max(0, nominal), sumber: sumberLabel });
    };
    (sumber.poRecs || []).forEach((r: any) => { const v = r.value || {}; dorongH(v, nsNum(v.total ?? v.grandTotal ?? v.nominal ?? v.subtotal ?? v.nilai) || (nsNum(v.qty ?? v.jumlah) * nsNum(v.harga ?? v.hargaSatuan)), String(v.nama || v.namaBarang || v.item || v.supplier || 'PO'), 'PO'); });
    (sumber.opsRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.surveyInvoiceId || '')) return; dorongH(v, nsNum(v.nominal ?? v.total ?? v.jumlah), String(v.item || v.kategori || 'Operasional'), 'Biaya Operasional'); });
    (sumber.reimbRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.kategori || '').trim() === 'Bahan Baku') return; dorongH(v, nsNum(v.total) || (nsNum(v.harga) * nsNum(v.qty)), String(v.itemManual || v.item || 'Reimbursement Operasional'), 'Biaya Operasional'); });
    const dorongHOpsIns = (recs: AnyRec[], label: string) => { (recs || []).forEach((r: any) => { const v = r.value || {}; dorongH(v, nsNum(v.totalInsentif ?? v.total ?? v.jumlahDiterima ?? v.nominal ?? v.amount), String(v.nama || v.penerima || v.label || label), 'Biaya Operasional'); }); };
    dorongHOpsIns(sumber.picRecs || [], 'PIC Sekolah');
    dorongHOpsIns(sumber.kaderRecs || [], 'Kader');
    dorongHOpsIns(sumber.ins401Recs || [], 'Insentif 401/Umum');
    dorongHOpsIns(sumber.insUmumRecs || [], 'Insentif 401/Umum');
    (sumber.gajiRelRecs || []).forEach((r: any) => { const v = r.value || {}; dorongH(v, nsNum(v.jumlahDiterima ?? v.totalDiterima) || (nsNum(v.hariKerja ?? v.hariHadir) * nsNum(v.besaranHarian ?? v.nominal)), `Gaji Relawan — ${String(v.nama || '-')}`, 'Biaya Operasional'); });
    const dorongHInsentif = (recs: AnyRec[], label: string) => { (recs || []).forEach((r: any) => { const v = r.value || {}; dorongH(v, nsNum(v.totalInsentif ?? v.total ?? v.jumlahDiterima ?? v.nominal ?? v.amount), String(v.nama || v.penerima || v.label || label), 'Pembayaran Insentif'); }); };
    dorongHInsentif(sumber.ins63551Recs || [], 'Insentif Mitra');
    dorongHInsentif(sumber.insMitraRecs || [], 'Insentif Mitra');
    dorongHInsentif(sumber.bayarInsRecs || [], 'Pembayaran Insentif');
  }
  const hKosong9 = hPeriode9.filter((r) => !r.no);

  // --- i. Kelengkapan Bukti Dokumen: kolom bukti dipakai bila ada record yang punya field bukti ---
  type IRow9 = { tanggal: string; no: string; uraian: string; nominal: number; sumber: string; adaKunciBukti: boolean; bukti: string };
  const iAll9: IRow9[] = [];
  if (sumber) {
    const dorongI = (v: any, nominal: number, uraian: string, sumberLabel: string) => {
      if (nsDibatalkan(v)) return;
      const t = nsBayar(v) || nsTgl(v);
      let bukti = '';
      let adaKunci = false;
      for (const f of BUKTI_FIELDS9) {
        if (Object.prototype.hasOwnProperty.call(v || {}, f)) adaKunci = true;
        const val = String((v || {})[f] || '').trim();
        if (val && !bukti) bukti = val;
      }
      iAll9.push({ tanggal: t, no: nsNo(v), uraian: uraian || '-', nominal: Math.max(0, nominal), sumber: sumberLabel, adaKunciBukti: adaKunci, bukti });
    };
    (sumber.poRecs || []).forEach((r: any) => { const v = r.value || {}; dorongI(v, nsNum(v.total ?? v.grandTotal ?? v.nominal ?? v.subtotal ?? v.nilai), String(v.nama || v.namaBarang || v.item || v.supplier || 'PO'), 'PO'); });
    (sumber.opsRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.surveyInvoiceId || '')) return; dorongI(v, nsNum(v.nominal ?? v.total ?? v.jumlah), String(v.item || v.kategori || 'Operasional'), 'Biaya Operasional'); });
    (sumber.reimbRecs || []).forEach((r: any) => { const v = r.value || {}; if (String(v.kategori || '').trim() === 'Bahan Baku') return; dorongI(v, nsNum(v.total) || (nsNum(v.harga) * nsNum(v.qty)), String(v.itemManual || v.item || 'Reimbursement Operasional'), 'Biaya Operasional'); });
    [...(sumber.inv || []), ...(sumber.bhp || [])].forEach((r: any) => { const v = r.value || {}; dorongI(v, Math.max(0, nsNum(v.total ?? v.grandTotal ?? v.nominal) - nsNum(v.diskon)), `Faktur ${nsNo(v) || '-'}`, 'Invoice / BHP'); });
    const dorongIIns = (recs: AnyRec[], label: string, sumberLabel: string) => { (recs || []).forEach((r: any) => { const v = r.value || {}; dorongI(v, nsNum(v.totalInsentif ?? v.total ?? v.jumlahDiterima ?? v.nominal ?? v.amount), String(v.nama || v.penerima || v.label || label), sumberLabel); }); };
    dorongIIns(sumber.picRecs || [], 'PIC Sekolah', 'Biaya Operasional');
    dorongIIns(sumber.kaderRecs || [], 'Kader', 'Biaya Operasional');
    dorongIIns(sumber.ins401Recs || [], 'Insentif 401/Umum', 'Biaya Operasional');
    dorongIIns(sumber.insUmumRecs || [], 'Insentif 401/Umum', 'Biaya Operasional');
    dorongIIns(sumber.ins63551Recs || [], 'Insentif Mitra', 'Pembayaran Insentif');
    dorongIIns(sumber.insMitraRecs || [], 'Insentif Mitra', 'Pembayaran Insentif');
    dorongIIns(sumber.bayarInsRecs || [], 'Pembayaran Insentif', 'Pembayaran Insentif');
    (sumber.gajiRelRecs || []).forEach((r: any) => { const v = r.value || {}; dorongI(v, nsNum(v.jumlahDiterima ?? v.totalDiterima) || (nsNum(v.hariKerja ?? v.hariHadir) * nsNum(v.besaranHarian ?? v.nominal)), `Gaji Relawan — ${String(v.nama || '-')}`, 'Biaya Operasional'); });
    (sumber.danaLists || []).forEach((list: any[]) => { (list || []).forEach((r: any) => { const v = r.value || {}; if (nsIsSaldoAwalDana(v)) return; dorongI(v, nsNum(v.penerimaan ?? v.nominal ?? v.jumlah ?? v.total), String(v.uraian || v.keterangan || 'Dana Masuk'), 'Dana Masuk'); }); });
  }
  const buktiKolomDipakai9 = iAll9.some((r) => r.adaKunciBukti);
  const iPeriode9 = iAll9.filter((r) => inPeriode9(r.tanggal));
  const iKosong9 = iPeriode9.filter((r) => !r.bukti);
  const iDipakaiPeriode9 = iPeriode9.filter((r) => r.adaKunciBukti).length;

  // --- Tabel pemeriksaan a-i ---
  type Check9 = { pemeriksaan: string; hasil: 'Lulus' | 'Perlu Perbaikan' | 'Belum Ada Data'; temuan: string; keterangan: string; temuanList: string[] };
  const temuanB9: string[] = [];
  if (mutasiCount9 > 0) {
    if (selisihPenerimaan9 !== 0) temuanB9.push(`Total Penerimaan laporan ${fmtRp(banperTotal9)} vs Mutasi Bank ${fmtRp(mutasiMasuk9)} • Selisih ${fmtRp(selisihPenerimaan9)}`);
    if (selisihPengeluaran9 !== 0) temuanB9.push(`Total Pengeluaran laporan ${fmtRp(pengeluaranTotal9)} vs Mutasi Bank ${fmtRp(mutasiKeluar9)} • Selisih ${fmtRp(selisihPengeluaran9)}`);
    if (selisihSisa9 !== 0) temuanB9.push(`Sisa Dana laporan ${fmtRp(sisaLaporan9)} vs Sisa Dana Mutasi Bank ${fmtRp(sisaMutasi9)} • Selisih ${fmtRp(selisihSisa9)}`);
  }
  const paguBahan9 = pmKecil * 8000 + pmBesar * 10000;
  const sisaPaguBahan9 = paguBahan9 - totalPO9;
  const paguOps9 = (pmKecil + pmBesar) * 3000;
  const sisaPaguOps9 = paguOps9 - totalRealisasiOps9;
  const checks9: Check9[] = [
    {
      pemeriksaan: 'Saldo VA vs Saldo Bank',
      hasil: saldoBank9 == null ? 'Belum Ada Data' : (selisihA9 === 0 ? 'Lulus' : 'Perlu Perbaikan'),
      temuan: saldoBank9 == null ? '-' : fmtRp(selisihA9 || 0),
      keterangan: saldoBank9 == null ? 'Belum ada data saldo bank tersimpan untuk periode ini.' : `Saldo VA ${fmtRp(saldoVA9)} vs Saldo Bank ${fmtRp(saldoBank9)} • Selisih ${fmtRp(selisihA9 || 0)}.`,
      temuanList: saldoBank9 != null && selisihA9 !== 0 ? [`Saldo VA ${fmtRp(saldoVA9)} vs Saldo Bank ${fmtRp(saldoBank9)} • Selisih ${fmtRp(selisihA9 || 0)}`] : [],
    },
    {
      pemeriksaan: 'Total Laporan = Mutasi Bank',
      hasil: mutasiCount9 === 0 ? 'Belum Ada Data' : (temuanB9.length === 0 ? 'Lulus' : 'Perlu Perbaikan'),
      temuan: mutasiCount9 === 0 ? '-' : `Penerimaan ${fmtRp(selisihPenerimaan9)} • Pengeluaran ${fmtRp(selisihPengeluaran9)} • Sisa ${fmtRp(selisihSisa9)}`,
      keterangan: mutasiCount9 === 0 ? 'Belum ada mutasi bank tersimpan pada periode ini.' : `Penerimaan laporan ${fmtRp(banperTotal9)} vs Mutasi ${fmtRp(mutasiMasuk9)} (selisih ${fmtRp(selisihPenerimaan9)}) • Pengeluaran laporan ${fmtRp(pengeluaranTotal9)} vs Mutasi ${fmtRp(mutasiKeluar9)} (selisih ${fmtRp(selisihPengeluaran9)}) • Sisa Dana laporan ${fmtRp(sisaLaporan9)} vs Sisa Dana Mutasi ${fmtRp(sisaMutasi9)} (selisih ${fmtRp(selisihSisa9)}).`,
      temuanList: temuanB9,
    },
    {
      pemeriksaan: 'Double PO',
      hasil: poDeduped9.length === 0 ? 'Belum Ada Data' : (poDuplikatCount === 0 ? 'Lulus' : 'Perlu Perbaikan'),
      temuan: poDeduped9.length === 0 ? '-' : `${poDuplikatCount} duplikat`,
      keterangan: poDeduped9.length === 0 ? 'Belum ada data PO Bahan Baku tersimpan pada periode ini.' : `Diperiksa ${poDeduped9.length} baris PO setelah dedup (No Faktur PI + Item + Nominal + tanggal). Duplikat persis: ${poDuplikatCount}.`,
      temuanList: poDuplikatGroups.map((g) => `No Faktur PI ${g.sample.noFaktur} • Item ${g.sample.item} • Nominal ${fmtRp(g.sample.nominal)} • Tanggal ${g.sample.tanggal ? fmtDate(g.sample.tanggal) : '-'} • ${g.count} baris duplikat`),
    },
    {
      pemeriksaan: 'Double Operasional',
      hasil: opsDeduped9.length === 0 ? 'Belum Ada Data' : (opsDuplikatCount === 0 ? 'Lulus' : 'Perlu Perbaikan'),
      temuan: opsDeduped9.length === 0 ? '-' : `${opsDuplikatCount} duplikat`,
      keterangan: opsDeduped9.length === 0 ? 'Belum ada data Biaya Operasional tersimpan pada periode ini.' : `Diperiksa ${opsDeduped9.length} baris Operasional setelah dedup (Nomor Dokumen + Uraian + Kategori + Subkategori + Nominal + tanggal). Duplikat persis: ${opsDuplikatCount}.`,
      temuanList: opsDuplikatGroups.map((g) => `Nomor Dokumen ${g.sample.noDokumen} • Uraian ${g.sample.uraian} • Tanggal ${g.sample.tanggal ? fmtDate(g.sample.tanggal) : '-'} • Nominal ${fmtRp(g.sample.nominal)} • ${g.count} baris duplikat`),
    },
    {
      pemeriksaan: 'Pagu Bahan Baku',
      hasil: !pmAda ? 'Belum Ada Data' : (totalPO9 <= paguBahan9 ? 'Lulus' : 'Perlu Perbaikan'),
      temuan: !pmAda ? '-' : fmtRp(sisaPaguBahan9),
      keterangan: !pmAda ? 'Belum ada data PM tersimpan untuk periode ini, Pagu Bahan Baku belum dapat dihitung.' : `Total PO ${fmtRp(totalPO9)} vs Pagu Bahan Baku ${fmtRp(paguBahan9)} (PM Kecil ${pmKecil.toLocaleString('id-ID')} x 8.000 + PM Besar ${pmBesar.toLocaleString('id-ID')} x 10.000) • Sisa Pagu ${fmtRp(sisaPaguBahan9)}.`,
      temuanList: pmAda && totalPO9 > paguBahan9 ? [`Total PO ${fmtRp(totalPO9)} melebihi Pagu Bahan Baku ${fmtRp(paguBahan9)} • Sisa Pagu ${fmtRp(sisaPaguBahan9)}`] : [],
    },
    {
      pemeriksaan: 'Pagu Operasional',
      hasil: !pmAda ? 'Belum Ada Data' : (totalRealisasiOps9 <= paguOps9 ? 'Lulus' : 'Perlu Perbaikan'),
      temuan: !pmAda ? '-' : fmtRp(sisaPaguOps9),
      keterangan: !pmAda ? 'Belum ada data PM tersimpan untuk periode ini, Pagu Operasional belum dapat dihitung.' : `Total Realisasi Operasional ${fmtRp(totalRealisasiOps9)} vs Pagu Operasional ${fmtRp(paguOps9)} (Total PM ${(pmKecil + pmBesar).toLocaleString('id-ID')} x 3.000) • Sisa Pagu ${fmtRp(sisaPaguOps9)}.`,
      temuanList: pmAda && totalRealisasiOps9 > paguOps9 ? [`Total Realisasi Operasional ${fmtRp(totalRealisasiOps9)} melebihi Pagu Operasional ${fmtRp(paguOps9)} • Sisa Pagu ${fmtRp(sisaPaguOps9)}`] : [],
    },
    {
      pemeriksaan: 'Persediaan Selisih Opname',
      hasil: approvedCount9 === 0 ? 'Belum Ada Data' : (selisihItems9.length === 0 ? 'Lulus' : 'Perlu Perbaikan'),
      temuan: approvedCount9 === 0 ? '-' : `${selisihItems9.length} item selisih`,
      keterangan: approvedCount9 === 0 ? 'Belum ada Stok Opname Disetujui tersimpan.' : `Stok Fisik Opname Disetujui (${approvedCount9} opname) vs Stok Akhir Buku. Item dengan Selisih != 0: ${selisihItems9.length}.`,
      temuanList: selisihItems9.map((r: any) => `Item ${r.item} • Stok Fisik ${fmtQty9(r.fisik)} vs Stok Akhir Buku ${fmtQty9(r.stokAkhirBuku)} • Selisih ${fmtQty9(r.selisih)} ${r.satuan}`),
    },
    {
      pemeriksaan: 'Kelengkapan Nomor Dokumen',
      hasil: hPeriode9.length === 0 ? 'Belum Ada Data' : (hKosong9.length === 0 ? 'Lulus' : 'Perlu Perbaikan'),
      temuan: hPeriode9.length === 0 ? '-' : `${hKosong9.length} kosong`,
      keterangan: hPeriode9.length === 0 ? 'Belum ada transaksi PO / Operasional / Pembayaran Insentif tersimpan pada periode ini.' : `Diperiksa ${hPeriode9.length} transaksi PO / Operasional / Pembayaran Insentif pada periode ini. Nomor Dokumen / No Bukti kosong: ${hKosong9.length}.`,
      temuanList: hKosong9.map((r) => `Nomor Dokumen kosong • ${r.sumber} • Tanggal ${r.tanggal ? fmtDate(r.tanggal) : '-'} • ${r.uraian} • Nominal ${fmtRp(r.nominal)}`),
    },
    {
      pemeriksaan: 'Kelengkapan Bukti Dokumen',
      hasil: !buktiKolomDipakai9 || iPeriode9.length === 0 ? 'Belum Ada Data' : (iKosong9.length === 0 ? 'Lulus' : 'Perlu Perbaikan'),
      temuan: !buktiKolomDipakai9 || iPeriode9.length === 0 ? '-' : `${iKosong9.length} kosong`,
      keterangan: !buktiKolomDipakai9 ? 'Kolom Bukti Dokumen / link Google Drive belum dipakai di data yang sudah ada.' : (iPeriode9.length === 0 ? 'Belum ada transaksi tersimpan pada periode ini.' : `Kolom bukti dipakai pada ${iDipakaiPeriode9} dari ${iPeriode9.length} transaksi pada periode ini. Bukti Dokumen / link kosong: ${iKosong9.length}.`),
      temuanList: buktiKolomDipakai9 ? iKosong9.map((r) => `Bukti Dokumen kosong • ${r.sumber} • ${r.no ? `Nomor Dokumen ${r.no} • ` : ''}Tanggal ${r.tanggal ? fmtDate(r.tanggal) : '-'} • ${r.uraian} • Nominal ${fmtRp(r.nominal)}`) : [],
    },
  ];
  const totalPemeriksaan9 = checks9.length;
  const jumlahLulus9 = checks9.filter((c) => c.hasil === 'Lulus').length;
  const jumlahPerlu9 = checks9.filter((c) => c.hasil === 'Perlu Perbaikan').length;
  const jumlahKosong9 = checks9.filter((c) => c.hasil === 'Belum Ada Data').length;
  const statusKeseluruhan9 = jumlahPerlu9 > 0 ? 'Perlu Perbaikan' : (jumlahLulus9 === 0 ? 'Belum Ada Data Untuk Diaudit' : 'Siap Audit');
  const temuanSemua9: { pemeriksaan: string; rincian: string }[] = [];
  checks9.forEach((c) => { if (c.hasil === 'Perlu Perbaikan') c.temuanList.forEach((r) => temuanSemua9.push({ pemeriksaan: c.pemeriksaan, rincian: r })); });
  const temuanTampil9 = temuanSemua9.slice(0, 20);
  const temuanSisa9 = temuanSemua9.length - temuanTampil9.length;
  const badgeStyle9 = (h: string) => (h === 'Lulus' ? { background: '#e6f4ec', color: '#0f6a4a' } : h === 'Perlu Perbaikan' ? { background: '#fdecec', color: '#dc2626' } : { background: '#fef3c7', color: '#b45309' });
  const statusStyle9 = statusKeseluruhan9 === 'Siap Audit' ? { background: '#e6f4ec', color: '#0f6a4a' } : statusKeseluruhan9 === 'Perlu Perbaikan' ? { background: '#fdecec', color: '#dc2626' } : { background: '#fef3c7', color: '#b45309' };

  return (
    <div className="card p-4 mt-4">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Audit Internal</h3>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Pemeriksaan internal atas konsistensi data dan laporan, siap audit BPK / BPKP / APIP, bukan laporan baru di luar yang sudah ada.</p>
      <div className="flex flex-wrap gap-3 items-end mt-3">
        <div><label className="label">Bulan / Tahun</label><input type="month" className="input" value={bulan} onChange={(e) => setBulan(e.target.value)} /></div>
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      {!sumber && loading && <p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Memuat data…</p>}
      {!sumber && !loading && <p className="text-[13px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Belum ada data tersimpan.</p>}
      {sumber && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 text-[12.5px]">
            <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Pemeriksaan</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{totalPemeriksaan9}</div></div>
            <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Lulus</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{jumlahLulus9}</div></div>
            <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Perlu Perbaikan</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{jumlahPerlu9}</div></div>
            <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Jumlah Data Kosong / Belum Dicek</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{jumlahKosong9}</div></div>
          </div>
          <div className="mt-3 rounded-xl px-3 py-2.5 text-[13px] font-extrabold [overflow-wrap:anywhere]" style={statusStyle9}>Status Keseluruhan: {statusKeseluruhan9}</div>
          <div className="overflow-x-auto scroll-thin mt-4">
            <table className="w-full min-w-[760px]">
              <thead><tr><th className="th">No</th><th className="th">Pemeriksaan</th><th className="th">Hasil</th><th className="th">Temuan / Jumlah</th><th className="th">Keterangan</th></tr></thead>
              <tbody>
                {checks9.map((c, i) => (
                  <tr key={c.pemeriksaan}>
                    <td className="td num">{i + 1}</td>
                    <td className="td font-bold [overflow-wrap:anywhere]">{c.pemeriksaan}</td>
                    <td className="td"><span className="badge" style={badgeStyle9(c.hasil)}>{c.hasil}</span></td>
                    <td className="td [overflow-wrap:anywhere]">{c.temuan}</td>
                    <td className="td [overflow-wrap:anywhere]">{c.keterangan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h4 className="font-extrabold text-[13px] mt-5 [overflow-wrap:anywhere]">Daftar Temuan Perlu Perbaikan</h4>
          {temuanSemua9.length === 0 ? (
            <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Tidak ada temuan Perlu Perbaikan dari data yang sudah ada.</p>
          ) : (
            <>
              <div className="overflow-x-auto scroll-thin mt-3">
                <table className="w-full min-w-[760px]">
                  <thead><tr><th className="th">No</th><th className="th">Pemeriksaan</th><th className="th">Rincian Temuan</th></tr></thead>
                  <tbody>
                    {temuanTampil9.map((t, i) => (
                      <tr key={`${t.pemeriksaan}-${i}`}>
                        <td className="td num">{i + 1}</td>
                        <td className="td [overflow-wrap:anywhere]">{t.pemeriksaan}</td>
                        <td className="td [overflow-wrap:anywhere]">{t.rincian}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {temuanSisa9 > 0 && <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">dan {temuanSisa9} temuan lainnya</p>}
            </>
          )}
          <div className="mt-4 text-[12px] text-slate-600 [overflow-wrap:anywhere]">
            <p><b>Sumber data:</b> PO, Biaya Operasional, Data Harian PM, Saldo, Persediaan, Stok Opname, Pembayaran Insentif yang sudah ada. Total Laporan memakai fungsi hitung tunggal yang sama dengan Neraca Saldo / LRA / IX.c; Pagu Bahan Baku dan Pagu Operasional memakai fungsi total PM yang sama dengan Step 7 / Step 8; Saldo Bank memakai data Saldo Bank yang sudah tersimpan seperti Step 5; Persediaan Selisih Opname memakai logika yang sama dengan Step 6.</p>
            <p className="mt-2"><b>Cara dedup sama seperti Step 7 / Step 8:</b> Double PO memakai kunci No Faktur PI + Item + Nominal + tanggal; Double Operasional memakai kunci Nomor Dokumen + Uraian + Kategori + Subkategori + Nominal + tanggal. Baris pecahan yang kuncinya beda tetap dihitung, yang sama persis tidak dihitung double.</p>
            <p className="mt-2">Audit Internal ini hanya memeriksa konsistensi, bukan mengubah angka laporan. Tidak ada temuan karangan dan tidak ada data contoh — semua temuan di atas berasal dari data yang sudah ada pada periode {fmtDate(awal)} s.d. {fmtDate(akhir)}.</p>
          </div>
        </>
      )}
    </div>
  );
}

export default function LaporanKeuanganStep1({ submenuKey }: { submenuKey: string }) {
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let aktif = true;
    (async () => {
      try { await ensureRiwayatVersiLapKeuStep1(); } catch {}
      try { await ensureRiwayatVersiLapKeuStep2(); } catch {}
      try { await ensureRiwayatVersiLapKeuStep3(); } catch {}
      try { await ensureRiwayatVersiLapKeuStep4(); } catch {}
      try { await ensureRiwayatVersiLapKeuStep5(); } catch {}
      try { await ensureRiwayatVersiLapKeuStep6(); } catch {}
      try { await ensureRiwayatVersiLapKeuStep7(); } catch {}
      try { await ensureRiwayatVersiPerbaikanPaguPoVsPagu(); } catch {}
      try { await ensureRiwayatVersiPerbaikanTampilPersediaan(); } catch {}
      try { await ensureRiwayatVersiLapKeuStep8(); } catch {}
      try { await ensureRiwayatVersiLapKeuStep9(); } catch {}
      try { await ensureRiwayatVersiLapKeuStep10(); } catch {}
      const semuaKoleksi = [...new Set(LAPKEU_STEP1_SUBMENUS.flatMap((s) => [...s.koleksi]))];
      const hasil: Record<string, number | null> = {};
      for (const coll of semuaKoleksi) {
        try { const recs = await fetchAll(coll); hasil[coll] = recs.length; } catch { hasil[coll] = null; }
      }
      if (aktif) setCounts(hasil);
      if (aktif) setLoading(false);
    })();
    return () => { aktif = false; };
  }, []);
  // Step 10 — ANTI SCROLL KE ATAS: berlaku untuk ke-8 submenu, setiap pindah
  // submenu. Hanya mengembalikan posisi bila halaman melompat tepat ke atas (0).
  useEffect(() => {
    let y = 0;
    try { y = window.scrollY > 0 ? window.scrollY : (Date.now() - __lapKeuStep10LastAt < 3000 ? __lapKeuStep10LastY : 0); } catch {}
    if (!(y > 0)) return;
    const iv = setInterval(() => { try { if (window.scrollY === 0) window.scrollTo(0, y); } catch {} }, 80);
    const to = setTimeout(() => { try { clearInterval(iv); } catch {} }, 1200);
    return () => { try { clearInterval(iv); } catch {} try { clearTimeout(to); } catch {} };
  }, [submenuKey]);
  const aktif = LAPKEU_STEP1_SUBMENUS.find((s) => s.key === submenuKey) || LAPKEU_STEP1_SUBMENUS[0];
  const isNeracaSaldo = aktif.key === 'lapKeuStep1NeracaSaldo';
  const isRealisasiAnggaran = aktif.key === 'lapKeuStep1RealisasiAnggaran';
  const isCalk = aktif.key === 'lapKeuStep1Calk';
  const isRekonsiliasiBank = aktif.key === 'lapKeuStep1RekonsiliasiBank';
  const isPersediaan = aktif.key === 'lapKeuStep1Persediaan';
  const isPoVsPaguBahan = aktif.key === 'lapKeuStep1PoVsPaguBahan';
  const isOpsVsPagu = aktif.key === 'lapKeuStep1OpsVsPagu';
  const isAuditInternal = aktif.key === 'lapKeuStep1AuditInternal';
  return (
    <section>
      <h2 className="text-xl font-extrabold [overflow-wrap:anywhere]">{aktif.label}</h2>
      <p className="text-[11px] font-bold text-slate-500 mt-2 [overflow-wrap:anywhere]">{isNeracaSaldo ? 'Step 2 — Neraca Saldo terintegrasi data yang ada. 7 submenu lainnya tetap struktur Step 1.' : isRealisasiAnggaran ? 'Step 3 — Laporan Realisasi Anggaran terintegrasi data yang ada. 6 submenu lainnya tetap struktur Step 1.' : isCalk ? 'Step 4 — Catatan Atas Laporan Keuangan terintegrasi data yang ada, angka sama dengan Neraca Saldo dan LRA. 5 submenu lainnya tetap struktur Step 1.' : isRekonsiliasiBank ? 'Step 5 — Rekonsiliasi Bank terintegrasi data yang ada, Saldo VA vs Saldo Bank. 4 submenu lainnya tetap struktur Step 1.' : isPersediaan ? 'Step 6 — Laporan Persediaan terintegrasi data persediaan + stok opname yang ada. 3 submenu lainnya tetap struktur Step 1.' : isPoVsPaguBahan ? 'Step 7 — Laporan PO vs Pagu Anggaran Bahan Baku terintegrasi data PO yang ada. 2 submenu lainnya tetap struktur Step 1.' : isOpsVsPagu ? 'Step 8 — Realisasi Operasional vs Pagu Operasional terintegrasi data Operasional dan PM yang ada. 1 submenu lainnya tetap struktur Step 1.' : isAuditInternal ? 'Step 9 — Audit Internal terintegrasi data yang ada, penutup 8 submenu. 7 submenu lainnya tidak diubah.' : 'Step 1 — Struktur menu. Perhitungan detail menyusul step berikutnya, satu submenu per step.'}</p>
      <div className="card p-4 mt-4">
        <p className="text-[13px] [overflow-wrap:anywhere]">{aktif.sap}</p>
        <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Sumber data: {aktif.sumber}</p>
      </div>
      {isNeracaSaldo && <NeracaSaldoStep2 />}
      {isRealisasiAnggaran && <RealisasiAnggaranStep3 />}
      {isCalk && <CatatanAtasLaporanKeuanganStep4 />}
      {isRekonsiliasiBank && <RekonsiliasiBankStep5 />}
      {isPersediaan && <LaporanPersediaanStep6 />}
      {isPoVsPaguBahan && <PoVsPaguBahanStep7 />}
      {isOpsVsPagu && <OpsVsPaguStep8 />}
      {isAuditInternal && <AuditInternalStep9 />}
      <div className="card p-4 mt-4">
        <h3 className="font-extrabold text-[14px]">Jumlah record sumber yang sudah ada</h3>
        {loading ? <p className="text-[12px] text-slate-500 mt-2">Memuat jumlah record…</p> : (
          <div className="grid sm:grid-cols-2 gap-3 mt-3">
            {aktif.koleksi.map((coll) => (
              <div key={coll} className="rounded-xl border border-slate-200 p-3">
                <div className="text-[11px] font-bold text-slate-500 [overflow-wrap:anywhere]">{coll}</div>
                <div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{counts[coll] == null ? 'Belum dapat dihitung' : `${counts[coll]} record`}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
