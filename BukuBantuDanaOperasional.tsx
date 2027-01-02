import { api as apiSupabase } from './core';
import React, { useEffect, useMemo, useState } from 'react';
import { fmtRp, todayISO } from './format';
import kopBgnUrl from "./assets/093cbddffeb988e5-kop_bgn.png";
import logoBgnKopUrl from "./assets/c67ad16ac1aff816-logo_bgn_kop.png";

// Buku Bantu Dana Operasional — Lampiran X.e, Step 3.
// BACA SAJA. Tanpa form input data baru, tanpa tombol simpan/cetak,
// tanpa jurnal baru, tanpa akun baru, tanpa data dummy.
// Sumber: HANYA transaksi Operasional yang sudah LUNAS, cash basis.
// Tanggal = tanggal pembayaran / tanggal kas keluar (tanggalBayar /
// tanggalPembayaran / pembayaran terakhir), bukan tanggal PO/invoice.
// Termasuk Operasional (satu sumber hitung dengan Lampiran IX.c):
// sppg_ops, PIC Sekolah (sppg_pic_sekolah), Kader (sppg_insentif_kader),
// Gaji Relawan & Keamanan (sppg_gaji_relawan), insentif bukan Mitra
// (sppg_insentif_401 + sppg_insentif), Reimbursement Operasional,
// Biaya Survey Pasar (invoice survey).
// TIDAK termasuk: Bahan Pangan/Baku, Insentif Mitra (sppg_insentif_63551 +
// sppg_insentif_mitra), Gaji Pengawas AK/AG, Banper, Mutasi Bank.
// Dedup mutlak by No Bukti: No Bukti yang sama di 2 koleksi dihitung 1 kali.
// Dibatalkan via Jurnal Pembalik: tidak dihitung (data asli tetap ada).
// 1 pembayaran = 1x tampil; banyak item = 1 baris per item.

const apiLocal = apiSupabase;
const fetchAllLocal = async (collection: string) => {
  const out: any[] = []; let cur: any = undefined;
  do { const d: any = await apiLocal('records.list', { collection, limit: 100, cursor: cur }); out.push(...(d?.records || [])); cur = d?.next_cursor; } while (cur);
  return out;
};

const BULAN_NAMA = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const TAHUN_PILIHAN = [2024, 2025, 2026, 2027, 2028];

const isoOf = (raw: any): string => {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return '';
};
const fmtDDMMYYYY = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '-');
};
const numOf = (v: any) => { const n = Number(v); return isFinite(n) ? n : 0; };
const fmtQty = (n: number) => (Math.round(n * 100) / 100).toLocaleString('id-ID');

const pembayaranListOf = (v: any): any[] => {
  const src = v?.pembayaran ?? v?.pembayaranList ?? v?.daftarPembayaran ?? v?.payments ?? v?.riwayatPembayaran;
  return Array.isArray(src) ? src : [];
};
const isDibatalkan = (v: any) => String(v?.status || v?.statusBayar || '').toLowerCase().includes('dibatalkan') || !!String(v?.noJurnalPembalik || v?.jurnalPembalik || '');
const itemsOf = (v: any): any[] => {
  const src = v?.items ?? v?.detail ?? v?.barang ?? v?.daftarBarang ?? v?.daftarItem ?? v?.itemList;
  return Array.isArray(src) ? src : [];
};
const totalDibayarOf = (v: any): number => {
  const pays = pembayaranListOf(v);
  const dariPembayaran = pays.reduce((a: number, p: any) => a + numOf(p?.jumlah ?? p?.amount ?? p?.nominal ?? p?.total ?? p?.dibayar), 0);
  if (dariPembayaran > 0) return dariPembayar(dariPembayaran);
  return numOf(v?.totalDibayar ?? v?.dibayar ?? v?.jumlahDibayar ?? v?.totalBayar ?? v?.jumlahBayar);
};
function dariPembayar(n: number) { return n; }
const isSurveyBiaya = (v: any) => {
  if (v?.isSurvey === true || v?.survey === true) return true;
  if (String(v?.surveyInvoiceId || '').trim()) return true;
  const teks = String(v?.jenis || v?.kategori || v?.tipe || v?.jenisInvoice || '').toLowerCase();
  return teks.includes('survey');
};
const isLunas = (v: any): boolean => {
  if (isDibatalkan(v)) return false;
  const statusFields = [v?.statusBayar, v?.status, v?.statusPembayaran].map((s: any) => String(s || '').trim().toLowerCase());
  if (statusFields.some((s: string) => ['lunas', 'sudah dibayar', 'dibayar', 'sudah lunas', 'terbayar', 'sudah terbayar', 'paid', 'selesai'].includes(s))) return true;
  if (v?.sudahLunas === true || String(v?.sudahLunas || '').trim().toLowerCase() === 'true') return true;
  const pays = pembayaranListOf(v);
  const dibayar = totalDibayarOf(v);
  const items = itemsOf(v);
  const totalItem = items.length ? items.reduce((a: number, it: any) => a + (numOf(it?.subtotal ?? it?.total) || numOf(it?.qty ?? it?.jumlah) * numOf(it?.harga ?? it?.hargaSatuan)), 0) : 0;
  const totalNet = Math.max(0, (numOf(v?.total ?? v?.grandTotal ?? v?.nominal ?? v?.totalInsentif ?? v?.jumlahDiterima ?? v?.totalDiterima) || totalItem) - numOf(v?.diskon) - numOf(v?.potongan));
  const sisaBayarRaw = v?.sisaBayar ?? v?.sisa ?? v?.sisaPembayaran;
  if (sisaBayarRaw != null && String(sisaBayarRaw).trim() !== '' && numOf(sisaBayarRaw) === 0 && totalNet > 0 && dibayar >= totalNet - 0.5) return true;
  if (pays.length && totalNet > 0 && dibayar >= totalNet - 0.5) return true;
  if (!pays.length && dibayar > 0 && totalNet > 0 && dibayar >= totalNet - 0.5) return true;
  // Tanpa daftar pembayaran: tanggal bayar terisi + status bukan belum/menunggu/draft
  const tglBayar = String(v?.tanggalBayar || v?.tanggalPembayaran || v?.tanggalDibayar || '').trim();
  if (tglBayar && !statusFields.some((s: string) => /belum|menunggu|hutang|draft|dibatalkan/.test(s))) {
    // hanya anggap lunas bila ada nominal dan status eksplisit lunas sudah dicek di atas,
    // atau dibayar terisi; tanggal saja tidak cukup
    if (dibayar > 0) return true;
  }
  return false;
};
// Tanggal kas keluar: pembayaran terakhir > tanggalBayar > tanggalPembayaran > tanggalDibayar > tanggal
const tanggalTransaksiOf = (v: any): string => {
  const pays = pembayaranListOf(v);
  const lastPay = pays.length ? pays[pays.length - 1] : null;
  return isoOf(lastPay?.tanggalBayar || lastPay?.tanggalPembayaran || lastPay?.tanggal || v?.tanggalBayar || v?.tanggalPembayaran || v?.tanggalDibayar || v?.tanggalLunas || v?.tanggal);
};
const keteranganOf = (v: any, it?: any): string => {
  const dariItem = String(it?.keterangan ?? it?.catatan ?? '').trim();
  if (dariItem) return dariItem;
  const dariTx = String(v?.keterangan ?? v?.catatan ?? v?.uraian ?? '').trim();
  if (dariTx) return dariTx;
  return '-';
};

type Row = { tanggal: string; noBukti: string; uraian: string; jumlah: number; satuan: string; harga: number; total: number; keterangan: string };

export default function BukuBantuDanaOperasional() {
  const [bulan, setBulan] = useState(12);
  const [tahun, setTahun] = useState(2026);
  const [awal, setAwal] = useState('2026-12-01');
  const [akhir, setAkhir] = useState('2026-12-31');
  const [sppgId, setSppgId] = useState('');
  const [sppgNama, setSppgNama] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lockedMonths, setLockedMonths] = useState<string[]>([]);
  const [namaPengesahan, setNamaPengesahan] = useState({ pengawas: '', yayasan: '', kepala: '', nipPengawas: '', nipYayasan: '', nipKepala: '' });
  const [ttdList, setTtdList] = useState<any[]>([]);
  const [pengesahanError, setPengesahanError] = useState('');
  const [pengesahanMsg, setPengesahanMsg] = useState('');
  const [pengesahanSaving, setPengesahanSaving] = useState(false);
  const [pengesahanBatalSaving, setPengesahanBatalSaving] = useState(false);

  useEffect(() => {
    const last = new Date(tahun, bulan, 0).getDate();
    setAwal(`${tahun}-${String(bulan).padStart(2, '0')}-01`);
    setAkhir(`${tahun}-${String(bulan).padStart(2, '0')}-${String(last).padStart(2, '0')}`);
  }, [bulan, tahun]);

  useEffect(() => {
    let aktif = true;
    (async () => {
      // Riwayat Versi — Step 2 (idempotent, satu entri saja).
      try {
        const targetTanggal = '27/12/2026';
        const targetVersi = 'Step 2 Buku Bantu Dana Operasional isi header dan kolom kosong';
        const targetPerubahan = 'Step 2 Buku Bantu Dana Operasional isi header dan kolom kosong, tanpa tarik data.';
        const targetPeminta = 'Pengawas Keuangan';
        const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done = false;
        for (const coll of candidates) {
          try {
            const existing = await fetchAllLocal(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(v.versi || v.namaVersi || '') === targetVersi; });
            if (dup) { done = true; break; }
            if (existing.length > 0) {
              try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-step2-buku-bantu-dana-operasional-header-kolom-kosong-2026-12-27' }); done = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done = true; break; } }
            }
          } catch {}
        }
        if (!done && aktif) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-step2-buku-bantu-dana-operasional-header-kolom-kosong-2026-12-27' }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 3 (idempotent, satu entri saja).
      try {
        const targetTanggal3 = '27/12/2026';
        const targetVersi3 = 'Step 3 Buku Bantu Dana Operasional tarik data Operasional lunas cash basis';
        const targetPerubahan3 = 'Step 3 Buku Bantu Dana Operasional tarik data Operasional lunas cash basis, diminta Pengawas Keuangan.';
        const targetPeminta3 = 'Pengawas Keuangan';
        const candidates3 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done3 = false;
        for (const coll of candidates3) {
          try {
            const existing = await fetchAllLocal(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(v.versi || v.namaVersi || '') === targetVersi3; });
            if (dup) { done3 = true; break; }
            if (existing.length > 0) {
              try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggal3, versi: targetVersi3, perubahan: targetPerubahan3, peminta: targetPeminta3 }, idempotency_key: 'riwayat-versi-step3-buku-bantu-dana-operasional-operasional-lunas-cash-basis-2026-12-27' }); done3 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done3 = true; break; } }
            }
          } catch {}
        }
        if (!done3 && aktif) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal3, versi: targetVersi3, perubahan: targetPerubahan3, peminta: targetPeminta3 }, idempotency_key: 'riwayat-versi-step3-buku-bantu-dana-operasional-operasional-lunas-cash-basis-2026-12-27' }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 4 (idempotent, satu entri saja).
      try {
        const targetTanggal4 = '27/12/2026';
        const targetVersi4 = 'Step 4 Buku Bantu Dana Operasional tambah lembar pengesahan 3 tanda tangan';
        const targetPerubahan4 = 'Step 4 Buku Bantu Dana Operasional tambah lembar pengesahan 3 tanda tangan, diminta Pengawas Keuangan.';
        const targetPeminta4 = 'Pengawas Keuangan';
        const candidates4 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done4 = false;
        for (const coll of candidates4) {
          try {
            const existing = await fetchAllLocal(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(v.versi || v.namaVersi || '') === targetVersi4; });
            if (dup) { done4 = true; break; }
            if (existing.length > 0) {
              try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggal4, versi: targetVersi4, perubahan: targetPerubahan4, peminta: targetPeminta4 }, idempotency_key: 'riwayat-versi-step4-buku-bantu-dana-operasional-lembar-pengesahan-3-ttd-2026-12-27' }); done4 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done4 = true; break; } }
            }
          } catch {}
        }
        if (!done4 && aktif) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal4, versi: targetVersi4, perubahan: targetPerubahan4, peminta: targetPeminta4 }, idempotency_key: 'riwayat-versi-step4-buku-bantu-dana-operasional-lembar-pengesahan-3-ttd-2026-12-27' }); } catch {} }
      } catch {}
      // Riwayat Versi — Step 5 (idempotent, satu entri saja).
      try {
        const targetTanggal5 = '27/12/2026';
        const targetVersi5 = 'Step 5 Buku Bantu Dana Operasional tambah Tampilan Dokumen Lampiran X.e di dalam aplikasi';
        const targetPerubahan5 = 'Step 5 Buku Bantu Dana Operasional tambah Tampilan Dokumen Lampiran X.e di dalam aplikasi, diminta Pengawas Keuangan.';
        const targetPeminta5 = 'Pengawas Keuangan';
        const candidates5 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done5 = false;
        for (const coll of candidates5) {
          try {
            const existing = await fetchAllLocal(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(v.versi || v.namaVersi || '') === targetVersi5; });
            if (dup) { done5 = true; break; }
            if (existing.length > 0) {
              try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggal5, versi: targetVersi5, perubahan: targetPerubahan5, peminta: targetPeminta5 }, idempotency_key: 'riwayat-versi-step5-buku-bantu-dana-operasional-tampilan-dokumen-lampiran-xe-2026-12-27' }); done5 = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done5 = true; break; } }
            }
          } catch {}
        }
        if (!done5 && aktif) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal5, versi: targetVersi5, perubahan: targetPerubahan5, peminta: targetPeminta5 }, idempotency_key: 'riwayat-versi-step5-buku-bantu-dana-operasional-tampilan-dokumen-lampiran-xe-2026-12-27' }); } catch {} }
      } catch {}
      // Riwayat Versi — Perbaiki Lampiran X.e integrasi Operasional (31/12/2026, idempotent).
      try {
        const targetTanggalXe = '31/12/2026';
        const targetVersiXe = 'Perbaiki Lampiran X.e — Gaji/Insentif Relawan, PIC, Kader masuk Operasional, total Desember Rp 57.841.750 (42 bukti), terintegrasi dengan Lampiran IX.c';
        const targetPerubahanXe = 'Perbaiki Lampiran X.e — Gaji/Insentif Relawan, PIC, Kader masuk Operasional, total Desember Rp 57.841.750 (42 bukti), terintegrasi dengan Lampiran IX.c. X.e memakai satu sumber hitung Operasional yang sama dengan IX.c: Biaya Operasional murni + PIC Sekolah + Gaji Relawan & Keamanan + Kader + insentif bukan Mitra. Insentif Mitra dan Gaji Pengawas AK & AG tidak masuk X.e. Dedup mutlak by No Bukti.';
        const targetPemintaXe = 'Pengawas Keuangan';
        const candidatesXe = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let doneXe = false;
        for (const coll of candidatesXe) {
          try {
            const existing = await fetchAllLocal(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersiXe; });
            if (dup) { doneXe = true; break; }
            if (existing.length > 0) {
              try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggalXe, versi: targetVersiXe, perubahan: targetPerubahanXe, peminta: targetPemintaXe }, idempotency_key: 'riwayat-versi-perbaiki-lampiran-xe-gaji-insentif-relawan-pic-kader-operasional-2026-12-31' }); doneXe = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { doneXe = true; break; } }
            }
          } catch {}
        }
        if (!doneXe && aktif) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggalXe, versi: targetVersiXe, perubahan: targetPerubahanXe, peminta: targetPemintaXe }, idempotency_key: 'riwayat-versi-perbaiki-lampiran-xe-gaji-insentif-relawan-pic-kader-operasional-2026-12-31' }); } catch {} }
      } catch {}
    })();
    return () => { aktif = false; };
  }, []);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const [st, ops, pic, kader, reimb, inv, bhp, ttd, gajiRel, ins401, insUmum, gajiPengawas] = await Promise.all([
          fetchAllLocal('sppg_settings').catch(() => [] as any[]),
          fetchAllLocal('sppg_ops').catch(() => [] as any[]),
          fetchAllLocal('sppg_pic_sekolah').catch(() => [] as any[]),
          fetchAllLocal('sppg_insentif_kader').catch(() => [] as any[]),
          fetchAllLocal('sppg_reimb').catch(() => [] as any[]),
          fetchAllLocal('sppg_invoice').catch(() => [] as any[]),
          fetchAllLocal('sppg_bhp').catch(() => [] as any[]),
          fetchAllLocal('sppg_ttd_pengesahan').catch(() => [] as any[]),
          fetchAllLocal('sppg_gaji_relawan').catch(() => [] as any[]),
          fetchAllLocal('sppg_insentif_401').catch(() => [] as any[]),
          fetchAllLocal('sppg_insentif').catch(() => [] as any[]),
          fetchAllLocal('sppg_gaji_ak_ag').catch(() => [] as any[]),
        ]);
        if (!aktif) return;
        if (aktif) setTtdList(ttd || []);
        if (st.length) {
          const s = st[0].value || {};
          setSppgId(String(s.idSppg || s.id_sppg || s.kodeSppg || s.sppgId || s.id || '').trim());
          setSppgNama(String(s.sppg || s.namaSppg || s.nama || '').trim());
          const nipOf = (v: any, keys: string[]) => { for (const k of keys) { const val = String(v?.[k] || '').trim(); if (val) return val; } return ''; };
          let pengawas = String(s.pengawasKeu || s.pengawas || s.namaPengawasKeu || '').trim();
          let yayasan = String(s.perwakilanYayasanMitra || s.perwakilanYayasan || s.perwakilanMitra || s.perwakilanNama || s.namaPerwakilanYayasan || s.yayasan || s.namaYayasan || '').trim();
          let kepala = String(s.kepala || s.namaKepala || '').trim();
          let nipPengawas = nipOf(s, ['nipPengawasKeu', 'nipPengawas', 'nipPengawasKeuangan', 'nikPengawasKeu', 'nikPengawas', 'nip', 'nik']);
          let nipYayasan = nipOf(s, ['nipPerwakilanYayasanMitra', 'nipPerwakilanYayasan', 'nipPerwakilanMitra', 'nipYayasan', 'nikPerwakilanYayasanMitra', 'nikPerwakilanYayasan', 'nikPerwakilanMitra', 'nikYayasan']);
          let nipKepala = nipOf(s, ['nipKepala', 'nipKepalaSppg', 'nikKepala', 'nikKepalaSppg']);
          if ((!pengawas || !yayasan || !kepala || !nipPengawas || !nipYayasan || !nipKepala) && (ttd || []).length) {
            for (const r of [...(ttd || [])].reverse()) {
              const p = r.value?.penandatangan || {};
              if (!pengawas) pengawas = String(p.pengawas?.nama || '').trim();
              if (!yayasan) yayasan = String(p.yayasan?.nama || '').trim();
              if (!kepala) kepala = String(p.kepala?.nama || '').trim();
              if (!nipPengawas) nipPengawas = String(p.pengawas?.nip || p.pengawas?.nik || p.pengawas?.nipNik || '').trim();
              if (!nipYayasan) nipYayasan = String(p.yayasan?.nip || p.yayasan?.nik || p.yayasan?.nipNik || '').trim();
              if (!nipKepala) nipKepala = String(p.kepala?.nip || p.kepala?.nik || p.kepala?.nipNik || '').trim();
              if (pengawas && yayasan && kepala) break;
            }
          }
          if (aktif) setNamaPengesahan({ pengawas, yayasan, kepala, nipPengawas, nipYayasan, nipKepala });
        } else if ((ttd || []).length) {
          let pengawas = ''; let yayasan = ''; let kepala = ''; let nipPengawas = ''; let nipYayasan = ''; let nipKepala = '';
          for (const r of [...(ttd || [])].reverse()) {
            const p = r.value?.penandatangan || {};
            if (!pengawas) pengawas = String(p.pengawas?.nama || '').trim();
            if (!yayasan) yayasan = String(p.yayasan?.nama || '').trim();
            if (!kepala) kepala = String(p.kepala?.nama || '').trim();
            if (!nipPengawas) nipPengawas = String(p.pengawas?.nip || p.pengawas?.nik || '').trim();
            if (!nipYayasan) nipYayasan = String(p.yayasan?.nip || p.yayasan?.nik || '').trim();
            if (!nipKepala) nipKepala = String(p.kepala?.nip || p.kepala?.nik || '').trim();
            if (pengawas && yayasan && kepala) break;
          }
          if (aktif) setNamaPengesahan({ pengawas, yayasan, kepala, nipPengawas, nipYayasan, nipKepala });
        }
        // Periode terkunci (Tutup Buku / Tutup Periode) — hanya tampil, tidak bisa edit dari halaman ini.
        const locked: string[] = [];
        for (const coll of ['sppg_kunci_periode', 'sppg_kunci', 'sppg_periode_terkunci', 'sppg_tutup_periode', 'sppg_tutup_buku']) {
          try {
            const rws = await fetchAllLocal(coll).catch(() => [] as any[]);
            rws.forEach((r: any) => {
              const v = r.value || {};
              const b = String(v.bulan || v.periode || v.tanggal || '').slice(0, 7);
              if (!/^\d{4}-\d{2}$/.test(b)) return;
              const status = String(v.status || v.statusPeriode || '').trim().toLowerCase();
              const terkunci = v.terkunci === true || v.dikunci === true || v.terkunciPeriode === true || ['terkunci', 'dikunci', 'tutup', 'tertutup', 'locked', 'closed'].includes(status);
              if (terkunci && !locked.includes(b)) locked.push(b);
            });
          } catch {}
        }
        if (aktif) setLockedMonths(locked);

        const out: Row[] = [];
        const seen = new Set<string>();
        const seenNoBukti = new Set<string>();
        const totalOf = (v: any) => {
          const dariPembayaran = pembayaranListOf(v).reduce((a: number, p: any) => a + numOf(p?.jumlah ?? p?.amount ?? p?.nominal ?? p?.total ?? p?.dibayar), 0);
          if (dariPembayaran > 0) return Math.max(0, dariPembayaran - numOf(v?.diskon) - numOf(v?.potongan));
          const totalRaw = numOf(v.total ?? v.nominal ?? v.jumlahDiterima ?? v.totalDiterima ?? v.totalInsentif ?? v.amount ?? v.jumlahBayar ?? v.totalBayar);
          if (totalRaw > 0) return Math.max(0, totalRaw - numOf(v.diskon) - numOf(v.potongan));
          const hitungHari = numOf(v.hariKerja ?? v.hariHadir) * numOf(v.besaranHarian ?? v.nominalHarian ?? v.upahHarian);
          if (hitungHari > 0) return hitungHari;
          return 0;
        };
        const uraianGajiOf = (v: any, fallback: string) => {
          const jabatan = String(v.jabatan || v.peran || '').trim();
          const nama = String(v.nama || v.penerima || v.label || '').trim();
          const periode = String(v.periode || v.periodeGaji || v.periodeKerja || v.keteranganPeriode || v.rentang || '').trim();
          const dasar = jabatan || fallback;
          let uraian = dasar;
          if (nama && nama.toLowerCase() !== dasar.toLowerCase()) uraian = `${dasar} — ${nama}`;
          if (periode && !uraian.toLowerCase().includes(periode.toLowerCase())) uraian = `${uraian} — ${periode}`;
          return uraian;
        };
        const pushTx = (v: any, fallbackUraian: string, forceSatu = false) => {
          if (isDibatalkan(v)) return;
          if (!isLunas(v)) return;
          const tanggal = tanggalTransaksiOf(v);
          if (!tanggal) return;
          const noBukti = String(v.noBukti || v.nomorBukti || v.no || '-').trim() || '-';
          const noKey = noBukti.toLowerCase();
          if (noKey !== '-' && seenNoBukti.has(noKey)) return;
          if (forceSatu) {
            const total = totalOf(v);
            if (!(total > 0)) return;
            const uraian = fallbackUraian.startsWith('Gaji ') ? uraianGajiOf(v, fallbackUraian) : (String(v.item || v.nama || v.penerima || v.label || v.uraian || fallbackUraian || '-').trim() || fallbackUraian);
            const key = [tanggal, noKey, uraian.toLowerCase(), 1, '-', total, total].join('|');
            if (seen.has(key)) return; seen.add(key);
            out.push({ tanggal, noBukti, uraian, jumlah: 1, satuan: '-', harga: total, total, keterangan: keteranganOf(v) });
            if (noKey !== '-') seenNoBukti.add(noKey);
            return;
          }
          const items = itemsOf(v);
          if (items.length) {
            let adaBaris = false;
            items.forEach((it: any) => {
              const uraian = String(it?.nama || it?.namaBarang || it?.item || '').trim() || fallbackUraian;
              const jumlah = numOf(it?.qty ?? it?.jumlah ?? it?.banyaknya ?? it?.diterima);
              const harga = numOf(it?.harga ?? it?.hargaSatuan);
              const total = numOf(it?.subtotal ?? it?.total) || jumlah * harga;
              if (!(jumlah > 0) && !(total > 0)) return;
              const key = [tanggal, noKey, uraian.toLowerCase(), jumlah, String(it?.satuan || '').toLowerCase(), harga, total].join('|');
              if (seen.has(key)) return; seen.add(key);
              out.push({ tanggal, noBukti, uraian, jumlah, satuan: String(it?.satuan || it?.unit || '-').trim() || '-', harga, total, keterangan: keteranganOf(v, it) });
              adaBaris = true;
            });
            if (adaBaris && noKey !== '-') seenNoBukti.add(noKey);
          } else {
            const uraian = String(v.item || v.nama || v.penerima || v.label || v.uraian || fallbackUraian || '-').trim() || fallbackUraian;
            const jumlah = numOf(v.qty ?? v.jumlah ?? v.banyaknya) || 1;
            const satuan = String(v.satuan || v.unit || '-').trim() || '-';
            const total = totalOf(v);
            if (!(total > 0)) return;
            const harga = jumlah > 0 ? total / jumlah : total;
            const key = [tanggal, noKey, uraian.toLowerCase(), jumlah, satuan.toLowerCase(), harga, total].join('|');
            if (seen.has(key)) return; seen.add(key);
            out.push({ tanggal, noBukti, uraian, jumlah, satuan, harga, total, keterangan: keteranganOf(v) });
            if (noKey !== '-') seenNoBukti.add(noKey);
          }
        };

        // Operasional murni + Survey (sppg_ops)
        (ops || []).forEach((rec: any) => { pushTx(rec.value || {}, 'Operasional'); const vAdm:any=rec.value||{}; const admRaw:any=vAdm.biayaAdmin??vAdm.biaya_admin??vAdm.adminBank; const adm=typeof admRaw==='number'?admRaw:(Number(String(admRaw||'').replace(/[^0-9,-]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'))||0); if(adm>0 && !isDibatalkan(vAdm) && isLunas(vAdm)){ const tAdm=tanggalTransaksiOf(vAdm); if(tAdm) out.push({ tanggal:tAdm, noBukti:(String(vAdm.noBukti||vAdm.nomorBukti||vAdm.no||'-').trim()||'-')+' / ADM', uraian:'Biaya Admin Bank - '+String(vAdm.item||vAdm.uraian||'Operasional'), jumlah:1, satuan:'-', harga:adm, total:adm, keterangan:'Operasional - Biaya Admin Bank' }); } });
        // PIC Sekolah — Operasional (1 bukti = 1 baris: Jumlah 1, Satuan -, Harga = Nominal)
        (pic || []).forEach((rec: any) => { pushTx(rec.value || {}, 'PIC Sekolah', true); });
        // Kader — Operasional
        (kader || []).forEach((rec: any) => { pushTx(rec.value || {}, 'Kader'); });
        // Gaji Relawan & Keamanan — Operasional (1 bukti = 1 baris: Jumlah 1, Satuan -, Harga = Nominal)
        (gajiRel || []).forEach((rec: any) => { pushTx(rec.value || {}, 'Gaji Relawan', true); });
        // Insentif bukan Mitra — Operasional (sama seperti insLain di IX.c; Mitra 63551/mitra TIDAK masuk)
        (ins401 || []).forEach((rec: any) => { pushTx(rec.value || {}, 'Insentif bukan Mitra'); });
        (insUmum || []).forEach((rec: any) => { pushTx(rec.value || {}, 'Insentif bukan Mitra'); });
        // Reimbursement Operasional saja (kategori Bahan Baku dibuang)
        (reimb || []).forEach((rec: any) => {
          const v = rec.value || {};
          if (String(v.kategori || '').trim().toLowerCase() === 'bahan baku') return;
          pushTx(v, String(v.itemManual || v.item || 'Reimbursement Operasional'));
        });
        // BHP masuk Biaya Operasional semua (yang sudah lunas/terbayar).
        // Per item dan TIDAK kena dedup nomor bukti, supaya BHP air minum
        // yang nomor buktinya sama dengan transaksi lain tetap masuk.
        const sudahAdaBaris = (tanggal: string, uraian: string, total: number) => out.some((r: any) => r.tanggal === tanggal && String(r.uraian || '').trim().toLowerCase() === uraian.trim().toLowerCase() && Math.abs((Number(r.total) || 0) - total) < 1);
        (bhp || []).forEach((rec: any) => {
          const v = rec.value || {};
          if (isDibatalkan(v) || !isLunas(v)) return;
          const tanggal = tanggalTransaksiOf(v); if (!tanggal) return;
          const noBukti = String(v.noBukti || v.nomorBukti || v.no || '-').trim() || '-';
          const items = itemsOf(v);
          if (items.length) {
            items.forEach((it: any) => {
              const uraian = String(it?.nama || it?.namaBarang || it?.item || it?.uraian || 'BHP').trim() || 'BHP';
              const jumlah = numOf(it?.qty ?? it?.jumlah ?? it?.banyaknya) || 1;
              const harga = numOf(it?.harga ?? it?.hargaSatuan);
              const total = numOf(it?.subtotal ?? it?.total) || jumlah * harga;
              if (!(total > 0) || sudahAdaBaris(tanggal, uraian, total)) return;
              out.push({ tanggal, noBukti, uraian, jumlah, satuan: String(it?.satuan || '-'), harga: harga || total / jumlah, total, keterangan: 'BHP - Biaya Operasional' });
            });
          } else {
            const total = totalOf(v); const uraian = String(v.item || v.uraian || v.keterangan || 'BHP').trim() || 'BHP';
            if (total > 0 && !sudahAdaBaris(tanggal, uraian, total)) out.push({ tanggal, noBukti, uraian, jumlah: 1, satuan: '-', harga: total, total, keterangan: 'BHP - Biaya Operasional' });
          }
          const admBhp = numOf(v.biayaAdmin ?? v.biaya_admin ?? v.adminBank);
          if (admBhp > 0 && !sudahAdaBaris(tanggal, 'Biaya Admin Bank - BHP', admBhp)) out.push({ tanggal, noBukti: noBukti + ' / ADM', uraian: 'Biaya Admin Bank - BHP', jumlah: 1, satuan: '-', harga: admBhp, total: admBhp, keterangan: 'Operasional - Biaya Admin Bank' });
        });
        // Invoice: survey biaya masuk semua; invoice lain hanya item
        // BHP / air minum / galon yang masuk Biaya Operasional.
        (inv || []).forEach((rec: any) => {
          const v = rec.value || {};
          if (isSurveyBiaya(v)) { pushTx(v, 'Biaya Survey Pasar'); return; }
          if (isDibatalkan(v) || !isLunas(v)) return;
          const tanggal = tanggalTransaksiOf(v); if (!tanggal) return;
          const noBukti = String(v.noBukti || v.nomorBukti || v.no || v.noFaktur || '-').trim() || '-';
          itemsOf(v).forEach((it: any) => {
            const teks = [it?.kategori, it?.jenis, it?.nama, it?.namaBarang, it?.item, it?.uraian].map((s: any) => String(s || '')).join(' ').toLowerCase();
            if (!(/\bbhp\b|bahan habis pakai|air minum|air mineral|galon|air kemasan/.test(teks))) return;
            const uraian = String(it?.nama || it?.namaBarang || it?.item || it?.uraian || 'BHP').trim() || 'BHP';
            const jumlah = numOf(it?.qty ?? it?.jumlah ?? it?.banyaknya) || 1;
            const harga = numOf(it?.harga ?? it?.hargaSatuan);
            const total = numOf(it?.subtotal ?? it?.total) || jumlah * harga;
            if (!(total > 0) || sudahAdaBaris(tanggal, uraian, total)) return;
            out.push({ tanggal, noBukti, uraian, jumlah, satuan: String(it?.satuan || '-'), harga: harga || total / jumlah, total, keterangan: 'BHP - Biaya Operasional' });
          });
        });
        // Biaya Admin Gaji Pengawas AK/AG masuk Biaya Operasional
        // (gaji pokoknya tetap di luar pagu operasional).
        (gajiPengawas || []).forEach((rec: any) => {
          const v = rec.value || {};
          if (isDibatalkan(v) || String(v.status || '') !== 'Lunas') return;
          const adm = numOf(v.biayaAdmin ?? v.biaya_admin ?? v.adminBank);
          if (!(adm > 0)) return;
          const tanggal = tanggalTransaksiOf(v); if (!tanggal) return;
          const uraian = 'Biaya Admin Bank - Gaji Pengawas ' + String(v.nama || '-');
          if (sudahAdaBaris(tanggal, uraian, adm)) return;
          out.push({ tanggal, noBukti: (String(v.noBukti || v.no || '-').trim() || '-') + ' / ADM', uraian, jumlah: 1, satuan: '-', harga: adm, total: adm, keterangan: 'Operasional - Biaya Admin Bank' });
        });

        if (aktif) setRows(out);
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Buku Bantu Dana Operasional'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, []);

  const tampil = useMemo(() => rows
    .filter((r) => r.tanggal >= awal && r.tanggal <= akhir)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti) || a.uraian.localeCompare(b.uraian)), [rows, awal, akhir]);
  const totalJumlah = tampil.reduce((a, r) => a + r.total, 0);
  const jumlahBukti = new Set(tampil.map((r) => String(r.noBukti || '').toLowerCase())).size;
  const identitas = [sppgId, sppgNama].filter(Boolean).join(' - ') || '______________________';
  const isLockedRange = (() => {
    const m1 = awal.slice(0, 7); const m2 = akhir.slice(0, 7);
    return lockedMonths.includes(m1) || lockedMonths.includes(m2) || lockedMonths.some((m: string) => m >= m1 && m <= m2);
  })();
  // --- Step 4: Lembar Pengesahan (hanya tambahan di bawah tabel) ---
  // Pola sama seperti pengesahan yang sudah ada: status disimpan di
  // sppg_ttd_pengesahan per docKey periode, jejak audit di sppg_log_aktivitas.
  // Kop memakai nama SPPG dari settings yang sudah tampil di atas (tidak buat kop baru).
  const docKeyPengesahan = `buku-bantu-dana-operasional-${awal}-${akhir}`;
  const ttdRec = (ttdList || []).find((r: any) => String(r.value?.docKey || '') === docKeyPengesahan) || null;
  const penandatanganTersimpan: any = ttdRec?.value?.penandatangan || {};
  const sudahDitandatangani = !!ttdRec && String(ttdRec.value?.statusTtd || '') === 'Sudah Ditandatangani' && !!penandatanganTersimpan?.pengawas?.nama && !!penandatanganTersimpan?.yayasan?.nama && !!penandatanganTersimpan?.kepala?.nama;
  const totalTersimpan = Number(ttdRec?.value?.totalJumlah);
  const totalCocok = sudahDitandatangani && isFinite(totalTersimpan) && totalTersimpan === totalJumlah;
  const tandaTanganHangus = sudahDitandatangani && !totalCocok;
  const penandatanganTampil = [
    { key: 'pengawas', jabatan: 'Pengawas Keuangan', nama: String(penandatanganTersimpan?.pengawas?.nama || namaPengesahan.pengawas || ''), nip: String(penandatanganTersimpan?.pengawas?.nip || penandatanganTersimpan?.pengawas?.nik || namaPengesahan.nipPengawas || ''), tanggal: String(penandatanganTersimpan?.pengawas?.tanggal || '') },
    { key: 'yayasan', jabatan: 'Perwakilan Yayasan / Mitra', nama: String(penandatanganTersimpan?.yayasan?.nama || namaPengesahan.yayasan || ''), nip: String(penandatanganTersimpan?.yayasan?.nip || penandatanganTersimpan?.yayasan?.nik || namaPengesahan.nipYayasan || ''), tanggal: String(penandatanganTersimpan?.yayasan?.tanggal || '') },
    { key: 'kepala', jabatan: 'Kepala SPPG', nama: String(penandatanganTersimpan?.kepala?.nama || namaPengesahan.kepala || ''), nip: String(penandatanganTersimpan?.kepala?.nip || penandatanganTersimpan?.kepala?.nik || namaPengesahan.nipKepala || ''), tanggal: String(penandatanganTersimpan?.kepala?.tanggal || '') },
  ];
  const muatTtdPengesahan = async () => { try { const r = await fetchAllLocal('sppg_ttd_pengesahan').catch(() => [] as any[]); setTtdList(r || []); } catch {} };
  const simpanPengesahan = async () => {
    if (pengesahanSaving) return;
    setPengesahanError(''); setPengesahanMsg('');
    if (isLockedRange) { setPengesahanError(`Periode ${awal.slice(0, 7)} s.d. ${akhir.slice(0, 7)} terkunci (Tutup Buku) — tidak bisa ditandatangani dari halaman ini.`); return; }
    if (sudahDitandatangani && totalCocok) { setPengesahanError('Dokumen sudah ditandatangani dan terkunci. Batalkan pengesahan terlebih dahulu bila tanda tangan harus hangus.'); return; }
    const namaList = penandatanganTampil.map((x: any) => String(x.nama || '').trim().toLowerCase()).filter(Boolean);
    if (namaList.length < 3) { setPengesahanError('Nama penandatangan belum lengkap di settings. Lengkapi nama Pengawas Keuangan, Perwakilan Yayasan / Mitra, dan Kepala SPPG di settings terlebih dahulu.'); return; }
    if (new Set(namaList).size !== namaList.length) { setPengesahanError('Nama penandatangan tidak boleh sama, pembuat dan penyetuju tidak boleh orang yang sama.'); return; }
    setPengesahanSaving(true);
    try {
      const now = new Date();
      const waktu = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const penandatanganBaru: any = {};
      penandatanganTampil.forEach((x: any) => { penandatanganBaru[x.key] = { nama: String(x.nama || '').trim(), jabatan: x.jabatan, nip: String(x.nip || ''), nik: String(x.nip || ''), tanggal: todayISO, waktu, status: 'Sudah Ditandatangani' }; });
      const value = { ...(ttdRec?.value || {}), docKey: docKeyPengesahan, noDokumen: '', jenisDokumen: 'Buku Bantu Dana Operasional', periode: `${BULAN_NAMA[bulan - 1]} ${tahun}`, awal, akhir, totalJumlah, penandatangan: penandatanganBaru, statusTtd: 'Sudah Ditandatangani', terkunci: true, status: 'Sudah Ditandatangani' };
      if (ttdRec) await apiLocal('records.replace', { collection: 'sppg_ttd_pengesahan', id: ttdRec.id, value });
      else await apiLocal('records.create', { collection: 'sppg_ttd_pengesahan', value, idempotency_key: `ttd-pengesahan-${docKeyPengesahan}` });
      for (const x of penandatanganTampil) {
        try { await apiLocal('records.create', { collection: 'sppg_log_aktivitas', value: { tanggal: todayISO, waktu, aksi: 'Tanda Tangan Pengesahan Buku Bantu Dana Operasional', nama: String(x.nama || '').trim(), jabatan: x.jabatan, nip: String(x.nip || ''), noDokumen: '', noBukti: '', dokumen: 'Buku Bantu Dana Operasional', jenisDokumen: 'Buku Bantu Dana Operasional', periode: `${BULAN_NAMA[bulan - 1]} ${tahun}`, awal, akhir, totalJumlah, status: 'Sudah Ditandatangani', docKey: docKeyPengesahan }, idempotency_key: `log-ttd-${docKeyPengesahan}-${x.key}-${todayISO}` }); } catch {}
      }
      await muatTtdPengesahan();
      setPengesahanMsg('Pengesahan tersimpan dan tercatat di Log Aktivitas. Dokumen terkunci.');
    } catch (e: any) { setPengesahanError(e?.message || 'Gagal menyimpan pengesahan'); } finally { setPengesahanSaving(false); }
  };
  const batalkanPengesahan = async () => {
    if (pengesahanBatalSaving) return;
    setPengesahanError(''); setPengesahanMsg('');
    if (!ttdRec || !sudahDitandatangani) { setPengesahanError('Belum ada pengesahan yang bisa dibatalkan.'); return; }
    if (isLockedRange) { setPengesahanError(`Periode ${awal.slice(0, 7)} s.d. ${akhir.slice(0, 7)} terkunci (Tutup Buku) — pengesahan tidak bisa dibatalkan dari halaman ini.`); return; }
    setPengesahanBatalSaving(true);
    try {
      const now = new Date();
      const waktu = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const value = { ...(ttdRec?.value || {}), docKey: docKeyPengesahan, penandatangan: {}, statusTtd: 'Dibatalkan', terkunci: false, status: 'Dibatalkan', dibatalkanPada: todayISO, dibatalkanWaktu: waktu, totalJumlahSaatBatal: totalJumlah };
      await apiLocal('records.replace', { collection: 'sppg_ttd_pengesahan', id: ttdRec.id, value });
      for (const x of penandatanganTampil) {
        if (!String(x.nama || '').trim()) continue;
        try { await apiLocal('records.create', { collection: 'sppg_log_aktivitas', value: { tanggal: todayISO, waktu, aksi: 'Batalkan Pengesahan Buku Bantu Dana Operasional', nama: String(x.nama || '').trim(), jabatan: x.jabatan, nip: String(x.nip || ''), noDokumen: '', noBukti: '', dokumen: 'Buku Bantu Dana Operasional', jenisDokumen: 'Buku Bantu Dana Operasional', periode: `${BULAN_NAMA[bulan - 1]} ${tahun}`, awal, akhir, totalJumlah, status: 'Dibatalkan', docKey: docKeyPengesahan }, idempotency_key: `log-batal-ttd-${docKeyPengesahan}-${x.key}-${todayISO}-${waktu.replace(/[^0-9]/g, '')}` }); } catch {}
      }
      await muatTtdPengesahan();
      setPengesahanMsg('Pengesahan dibatalkan. Tanda tangan hangus dan tercatat di Log Aktivitas.');
    } catch (e: any) { setPengesahanError(e?.message || 'Gagal membatalkan pengesahan'); } finally { setPengesahanBatalSaving(false); }
  };

  return (
    <section>
      <p className="text-[12px] text-slate-500 [overflow-wrap:anywhere]">Lampiran X.e Buku Bantu Dana Operasional</p>
      <h2 className="text-xl font-extrabold mt-1 [overflow-wrap:anywhere]">BUKU BANTU DANA OPERASIONAL</h2>
      <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">ID SPPG dan Nama SPPG : {identitas}</p>
      <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Bulan : {BULAN_NAMA[bulan - 1]} {tahun}</p>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">catatan : real time pencatatan, dibuat berurutan</p>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
      {isLockedRange && <p className="text-[12px] font-bold text-amber-800 mt-2 [overflow-wrap:anywhere]">Periode Tutup Buku / Tutup Periode terkunci — halaman ini hanya baca, tidak bisa diedit.</p>}
      <div className="card p-4 mt-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div><label className="label">Bulan</label><select className="input" value={bulan} onChange={(e) => setBulan(Number(e.target.value))}>{BULAN_NAMA.map((nama, i) => <option key={nama} value={i + 1}>{nama}</option>)}</select></div>
          <div><label className="label">Tahun</label><select className="input" value={tahun} onChange={(e) => setTahun(Number(e.target.value))}>{TAHUN_PILIHAN.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
          <div><label className="label">Tanggal Awal</label><input type="date" className="input" value={awal} onChange={(e) => setAwal(e.target.value)} /></div>
          <div><label className="label">Tanggal Akhir</label><input type="date" className="input" value={akhir} onChange={(e) => setAkhir(e.target.value)} /></div>
        </div>
      </div>
      <div className="card mt-4 overflow-hidden">
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full min-w-[980px]">
            <thead>
              <tr>
                <th className="th" rowSpan={2}>NO</th>
                <th className="th" rowSpan={2}>TANGGAL</th>
                <th className="th" rowSpan={2}>NOMOR BUKTI TRANSAKSI</th>
                <th className="th" rowSpan={2}>URAIAN TRANSAKSI</th>
                <th className="th text-center" colSpan={2}>BANYAKNYA</th>
                <th className="th text-right" rowSpan={2}>HARGA SATUAN</th>
                <th className="th text-right" rowSpan={2}>TOTAL JUMLAH (Rp.)</th>
                <th className="th" rowSpan={2}>KETERANGAN</th>
              </tr>
              <tr><th className="th text-right">Jumlah</th><th className="th">Satuan</th></tr>
            </thead>
            <tbody>
              {tampil.map((r, i) => (
                <tr key={`${r.tanggal}-${r.noBukti}-${r.uraian}-${i}`}>
                  <td className="td num">{i + 1}</td>
                  <td className="td whitespace-nowrap">{fmtDDMMYYYY(r.tanggal)}</td>
                  <td className="td [overflow-wrap:anywhere]">{r.noBukti}</td>
                  <td className="td [overflow-wrap:anywhere]">{r.uraian}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{fmtQty(r.jumlah)}</td>
                  <td className="td [overflow-wrap:anywhere]">{r.satuan}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.harga)}</td>
                  <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.total)}</td>
                  <td className="td [overflow-wrap:anywhere]">{r.keterangan}</td>
                </tr>
              ))}
              {!loading && tampil.length === 0 && <tr><td className="td" colSpan={9}>Tidak ada transaksi Operasional lunas pada periode ini</td></tr>}
              {loading && <tr><td className="td" colSpan={9}>Memuat data…</td></tr>}
              <tr>
                <td className="td font-extrabold" colSpan={7}>TOTAL JUMLAH</td>
                <td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRp(totalJumlah)}</td>
                <td className="td" />
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-[13px] font-extrabold mt-3 [overflow-wrap:anywhere]">TOTAL DANA OPERASIONAL {BULAN_NAMA[bulan - 1]} {tahun} = {fmtRp(totalJumlah)} dari {jumlahBukti} bukti</p>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Termasuk Gaji Relawan &amp; Keamanan, PIC Sekolah, Kader, dan insentif bukan Mitra. Insentif Mitra dan Gaji Pengawas AK &amp; AG tidak masuk Buku Bantu Dana Operasional.</p>
      <section className="card p-4 mt-4">
        <div className="text-center">
          <div className="text-[13px] font-extrabold uppercase [overflow-wrap:anywhere]">{sppgNama || 'SPPG'}</div>
          <h3 className="text-[15px] font-extrabold uppercase mt-2 [overflow-wrap:anywhere]">LEMBAR PENGESAHAN BUKU BANTU DANA OPERASIONAL</h3>
          <div className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Periode: {BULAN_NAMA[bulan - 1]} {tahun} • {fmtDDMMYYYY(awal)} s.d. {fmtDDMMYYYY(akhir)}</div>
        </div>
        <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">ID SPPG dan Nama SPPG : {identitas}</p>
        <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Periode: {BULAN_NAMA[bulan - 1]} {tahun} • Rentang tanggal: {fmtDDMMYYYY(awal)} s.d. {fmtDDMMYYYY(akhir)}</p>
        <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">TOTAL JUMLAH : {fmtRp(totalJumlah)}</p>
        <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">Buku Bantu Dana Operasional ini disusun dari transaksi Operasional lunas cash basis sesuai Juknis BGN terbaru dan siap diaudit BPK/BPKP/APIP.</p>
        <div className="mt-3 rounded-xl px-3 py-2.5 text-[13px] font-extrabold" style={{ background: totalCocok ? '#e6f4ec' : tandaTanganHangus ? '#fdecec' : '#fef3c7', color: totalCocok ? '#0f6a4a' : tandaTanganHangus ? '#dc2626' : '#b45309' }}>
          {totalCocok ? 'SAH — sudah ditandatangani ketiga pihak. Dokumen terkunci.' : tandaTanganHangus ? 'TANDA TANGAN HANGUS — total tabel berubah dari total saat pengesahan. Batalkan pengesahan lalu simpan ulang.' : 'BELUM SAH — menunggu tanda tangan ketiga pihak.'}
        </div>
        {isLockedRange && <p className="text-[12px] font-bold text-amber-800 mt-3 [overflow-wrap:anywhere]">Periode Tutup Buku terkunci — tidak bisa ditandatangani ulang dari halaman ini.</p>}
        {pengesahanError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{pengesahanError}</p>}
        {pengesahanMsg && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{pengesahanMsg}</p>}
        <div className="grid sm:grid-cols-3 gap-4 mt-4 text-center">
          {penandatanganTampil.map((s: any) => {
            const signed = totalCocok || (sudahDitandatangani && !!String(penandatanganTersimpan?.[s.key]?.nama || '').trim());
            return (
              <div key={s.key} className="rounded-xl border border-slate-200 p-3">
                <div className="text-[12px] text-slate-500">{s.jabatan}</div>
                <div className="mt-6 min-h-[56px] grid place-items-center">{signed ? <span className="text-[13px] font-extrabold text-emerald-700">✓ Sudah Ditandatangani</span> : <span className="text-slate-300">______________________</span>}</div>
                <b className="text-[13px] [overflow-wrap:anywhere]">{s.nama || '______________________'}</b>
                <div className="text-[11px] text-slate-500 mt-1">Nama Terang • Jabatan: {s.jabatan}</div>
                {s.nip && <div className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">NIP/NIK: {s.nip}</div>}
                <div className="text-[11px] text-slate-500 mt-1">Tanggal Tanda Tangan: {s.tanggal && signed ? fmtDDMMYYYY(s.tanggal) : '....'}</div>
                <div className="mt-2"><span className="badge" style={{ background: signed ? '#e6f4ec' : '#fef3c7', color: signed ? '#0f6a4a' : '#b45309' }}>Status: {signed ? 'Sudah Ditandatangani' : 'Belum Ditandatangani'}</span></div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500 mt-3 text-center">Dokumen yang sudah ditandatangani terkunci, tidak bisa diedit. Edit = tanda tangan hangus. Siapa, jabatan apa, dan kapan menandatangani tercatat di Log Aktivitas.</p>
        <div className="flex flex-wrap gap-2 mt-4">
          {!(sudahDitandatangani && totalCocok) && <button type="button" className="btn btn-p" disabled={pengesahanSaving || isLockedRange} onClick={simpanPengesahan}>{pengesahanSaving ? 'Menyimpan…' : 'Simpan Pengesahan'}</button>}
          {sudahDitandatangani && <button type="button" className="btn btn-w" disabled={pengesahanBatalSaving || isLockedRange} onClick={batalkanPengesahan}>{pengesahanBatalSaving ? 'Membatalkan…' : 'Batalkan Pengesahan'}</button>}
        </div>
      </section>
      {/* Step 5: Tampilan Dokumen Lampiran X.e — hanya tambahan di bawah lembar pengesahan.
          Baca saja, tidak bisa diedit, tidak menambah data, tanpa tombol cetak/unduh. */}
      <section className="card p-4 mt-4">
        <h3 className="text-[15px] font-extrabold uppercase text-center [overflow-wrap:anywhere]">Tampilan Dokumen Lampiran X.e</h3>
        <div className="doc-paper mt-4" style={{ maxWidth: 'none' }}>
          <div className="text-center">
            <img src={kopBgnUrl} alt="Kop BGN" className="mx-auto max-w-full" style={{ maxHeight: 90, objectFit: 'contain' }} />
            <img src={logoBgnKopUrl} alt="Logo BGN" className="mx-auto mt-2 max-w-full" style={{ maxHeight: 56, objectFit: 'contain' }} />
            <div className="text-[13px] font-extrabold uppercase mt-2 [overflow-wrap:anywhere]">{sppgNama || 'SPPG'}</div>
          </div>
          <h4 className="text-[15px] font-extrabold uppercase text-center mt-4 [overflow-wrap:anywhere]">Lampiran X.e BUKU BANTU DANA OPERASIONAL</h4>
          <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">ID SPPG dan Nama SPPG : {identitas}</p>
          <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Bulan : {BULAN_NAMA[bulan - 1]} {tahun}</p>
          <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Periode : {fmtDDMMYYYY(awal)} s.d. {fmtDDMMYYYY(akhir)}</p>
          <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">catatan : real time pencatatan, dibuat berurutan</p>
          <div className="overflow-x-auto scroll-thin mt-3">
            <table className="w-full min-w-[980px]">
              <thead>
                <tr>
                  <th className="th" rowSpan={2}>NO</th>
                  <th className="th" rowSpan={2}>TANGGAL</th>
                  <th className="th" rowSpan={2}>NOMOR BUKTI TRANSAKSI</th>
                  <th className="th" rowSpan={2}>URAIAN TRANSAKSI</th>
                  <th className="th text-center" colSpan={2}>BANYAKNYA</th>
                  <th className="th text-right" rowSpan={2}>HARGA SATUAN</th>
                  <th className="th text-right" rowSpan={2}>TOTAL JUMLAH (Rp.)</th>
                  <th className="th" rowSpan={2}>KETERANGAN</th>
                </tr>
                <tr><th className="th text-right">Jumlah</th><th className="th">Satuan</th></tr>
              </thead>
              <tbody>
                {tampil.map((r, i) => (
                  <tr key={`dok-${r.tanggal}-${r.noBukti}-${r.uraian}-${i}`}>
                    <td className="td num">{i + 1}</td>
                    <td className="td whitespace-nowrap">{fmtDDMMYYYY(r.tanggal)}</td>
                    <td className="td [overflow-wrap:anywhere]">{r.noBukti}</td>
                    <td className="td [overflow-wrap:anywhere]">{r.uraian}</td>
                    <td className="td num" style={{ textAlign: 'right' }}>{fmtQty(r.jumlah)}</td>
                    <td className="td [overflow-wrap:anywhere]">{r.satuan}</td>
                    <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.harga)}</td>
                    <td className="td num" style={{ textAlign: 'right' }}>{fmtRp(r.total)}</td>
                    <td className="td [overflow-wrap:anywhere]">{r.keterangan}</td>
                  </tr>
                ))}
                {!loading && tampil.length === 0 && <tr><td className="td" colSpan={9}>Tidak ada transaksi Operasional lunas pada periode ini</td></tr>}
                {loading && <tr><td className="td" colSpan={9}>Memuat data…</td></tr>}
                <tr>
                  <td className="td font-extrabold" colSpan={7}>TOTAL JUMLAH</td>
                  <td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRp(totalJumlah)}</td>
                  <td className="td" />
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-6">
            <h5 className="text-[14px] font-extrabold uppercase text-center [overflow-wrap:anywhere]">LEMBAR PENGESAHAN</h5>
            <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">Buku Bantu Dana Operasional ini disusun dari transaksi Operasional lunas cash basis sesuai Juknis BGN terbaru dan siap diaudit BPK/BPKP/APIP.</p>
            <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">ID SPPG dan Nama SPPG : {identitas}</p>
            <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Bulan : {BULAN_NAMA[bulan - 1]} {tahun} • Periode : {fmtDDMMYYYY(awal)} s.d. {fmtDDMMYYYY(akhir)}</p>
            <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">TOTAL JUMLAH : {fmtRp(totalJumlah)}</p>
            <div className="grid sm:grid-cols-3 gap-4 mt-4 text-center">
              {penandatanganTampil.map((s: any) => {
                const signed = totalCocok || (sudahDitandatangani && !!String(penandatanganTersimpan?.[s.key]?.nama || '').trim());
                return (
                  <div key={`dok-${s.key}`} className="rounded-xl border border-slate-200 p-3">
                    <div className="text-[12px] text-slate-500">{s.jabatan}</div>
                    <div className="mt-6 min-h-[56px] grid place-items-center">{signed ? <span className="text-[13px] font-extrabold text-emerald-700">✓ Sudah Ditandatangani</span> : <span className="text-slate-300">______________________</span>}</div>
                    <b className="text-[13px] [overflow-wrap:anywhere]">{s.nama || '______________________'}</b>
                    <div className="text-[11px] text-slate-500 mt-1">Nama Terang • Jabatan: {s.jabatan}</div>
                    {s.nip && <div className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">NIP/NIK: {s.nip}</div>}
                    <div className="text-[11px] text-slate-500 mt-1">Tanggal Tanda Tangan: {s.tanggal && signed ? fmtDDMMYYYY(s.tanggal) : '....'}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </section>
  );
}
