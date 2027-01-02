import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { fmtRp } from './format';
import { unduhExcelBukuBantuBahanPangan, ensureRiwayatVersiBukuBantuBahanPanganLangkah2Excel } from './unduhExcelBukuBantuBahanPangan';
import { unduhPdfBukuBantuBahanPangan, ensureRiwayatVersiExtractPdfBukuBantuBahanPangan } from './extractPdfBukuBantuBahanPangan';

// Buku Bantu Bahan Pangan — Lampiran X.d, Langkah 1.
// BACA SAJA. Tanpa form input data baru, tanpa tombol simpan/cetak,
// tanpa jurnal baru, tanpa akun baru, tanpa data dummy.
// Langkah 2: tambah 1 tombol Unduh Excel di header halaman ini saja.
// Sumber: hanya Invoice Bahan Baku / Bahan Pangan yang sudah lunas.
// Invoice sendiri tidak punya items: rincian item diambil lewat join
// 1 Invoice -> 1 BAST (lewat refNo/refId), fallback 1 PO (lewat nomor PI
// dari invoice.no tanpa prefix INV-, atau poNo/poId dari BAST).
// 1 Invoice hanya dihitung 1 kali lewat 1 BAST / 1 PO.
// Operasional, Insentif, Gaji, dan Mutasi Bank tidak dibaca.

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
const isSurveyBiaya = (v: any) => {
  if (v?.isSurvey === true || v?.survey === true) return true;
  const teks = String(v?.jenis || v?.kategori || v?.tipe || v?.jenisInvoice || '').toLowerCase();
  return teks.includes('survey');
};
const itemsOf = (v: any): any[] => {
  const src = v?.items ?? v?.detail ?? v?.barang ?? v?.daftarBarang ?? v?.daftarItem ?? v?.itemList;
  return Array.isArray(src) ? src : [];
};
const totalDibayarOf = (v: any): number => {
  const pays = pembayaranListOf(v);
  const dariPembayaran = pays.reduce((a: number, p: any) => a + numOf(p?.jumlah ?? p?.amount ?? p?.nominal ?? p?.total ?? p?.dibayar), 0);
  if (dariPembayaran > 0) return dariPembayaran;
  return numOf(v?.totalDibayar ?? v?.dibayar ?? v?.jumlahDibayar ?? v?.totalBayar ?? v?.jumlahBayar);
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
  const totalNet = Math.max(0, (numOf(v?.total ?? v?.grandTotal ?? v?.nominal) || totalItem) - numOf(v?.diskon));
  const sisaBayarRaw = v?.sisaBayar ?? v?.sisa ?? v?.sisaPembayaran;
  if (sisaBayarRaw != null && String(sisaBayarRaw).trim() !== '' && numOf(sisaBayarRaw) === 0 && totalNet > 0 && dibayar >= totalNet - 0.5) return true;
  if (pays.length && totalNet > 0 && dibayar >= totalNet - 0.5) return true;
  if (!pays.length && dibayar > 0 && totalNet > 0 && dibayar >= totalNet - 0.5) return true;
  return false;
};
// Tanggal transaksi (cash basis / tanggal bayar): tanggalBayar ||
// tanggalLunas || tanggalPembayaran || pembayaran[0].tanggalBayar ||
// pembayaran[0].tanggal || tanggal.
const tanggalTransaksiOf = (v: any): string => {
  const pays = pembayaranListOf(v);
  const firstPay = pays.length ? pays[0] : null;
  return isoOf(v?.tanggalBayar || v?.tanggalLunas || v?.tanggalPembayaran || firstPay?.tanggalBayar || firstPay?.tanggalPembayaran || firstPay?.tanggal || v?.tanggal);
};

type Row = { tanggal: string; noBukti: string; noInvoice?: string; noPO?: string; uraian: string; jumlah: number; satuan: string; harga: number; total: number; keterangan: string };

export default function BukuBantuBahanPangan() {
  const [bulan, setBulan] = useState(12);
  const [tahun, setTahun] = useState(2026);
  const [awal, setAwal] = useState('2026-12-01');
  const [akhir, setAkhir] = useState('2026-12-31');
  const [sppgId, setSppgId] = useState('');
  const [sppgNama, setSppgNama] = useState('');
  const [namaPengesahan, setNamaPengesahan] = useState({ pengawas: '', yayasan: '', kepala: '' });
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const last = new Date(tahun, bulan, 0).getDate();
    setAwal(`${tahun}-${String(bulan).padStart(2, '0')}-01`);
    setAkhir(`${tahun}-${String(bulan).padStart(2, '0')}-${String(last).padStart(2, '0')}`);
  }, [bulan, tahun]);

  useEffect(() => {
    let aktif = true;
    (async () => {
      // Riwayat Versi — Langkah 1 (idempotent, satu entri saja).
      try {
        const targetTanggal = '27/12/2026';
        const targetVersi = 'Tambah Buku Bantu Bahan Pangan - Langkah 1';
        const targetPerubahan = 'Tambah submenu Laporan > Buku Bantu Bahan Pangan sesuai Lampiran X.d, tampil baca saja dari transaksi Bahan Baku lunas, tanpa input baru.';
        const targetPeminta = 'Pengawas Keuangan';
        const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
        let done = false;
        for (const coll of candidates) {
          try {
            const existing = await fetchAllLocal(coll).catch(() => [] as any[]);
            const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(v.versi || v.namaVersi || '') === targetVersi; });
            if (dup) { done = true; break; }
            if (existing.length > 0) {
              try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-buku-bantu-bahan-pangan-langkah1-2026-12-27' }); done = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { done = true; break; } }
            }
          } catch {}
        }
        if (!done) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-buku-bantu-bahan-pangan-langkah1-2026-12-27' }); } catch {} }
        // Riwayat Versi — Langkah 2 (idempotent, satu entri saja).
        try { await ensureRiwayatVersiBukuBantuBahanPanganLangkah2Excel(fetchAllLocal, apiLocal); } catch {}
        // Riwayat Versi — Tambah Extract PDF (idempotent, satu entri saja).
        try { await ensureRiwayatVersiExtractPdfBukuBantuBahanPangan(fetchAllLocal, apiLocal); } catch {}
        // Riwayat Versi — Perbaiki Data Transaksi Buku Bantu Bahan Pangan (idempotent, satu entri saja).
        try {
          const targetTanggalJoin = '27/12/2026';
          const targetVersiJoin = 'Perbaiki Data Transaksi Buku Bantu Bahan Pangan - Join Invoice Lunas ke BAST / PO';
          const targetPerubahanJoin = 'Perbaiki sumber data Buku Bantu Bahan Pangan: Invoice lunas saja (tanggal bayar cash basis), rincian item di-join dari BAST lewat refNo/refId, fallback PO lewat nomor PI dari invoice.no tanpa prefix INV- atau poNo/poId BAST, expand 1 baris per item, 1 Invoice dihitung 1 kali, tanpa data contoh, tanpa duplikat.';
          const targetPemintaJoin = 'Pengawas Keuangan';
          const candidatesJoin = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
          let doneJoin = false;
          for (const coll of candidatesJoin) {
            try {
              const existingJoin = await fetchAllLocal(coll).catch(() => [] as any[]);
              const dupJoin = (existingJoin || []).some((r: any) => { const vv = r.value || {}; const t = String(vv.tanggal || vv.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(vv.versi || vv.namaVersi || '') === targetVersiJoin; });
              if (dupJoin) { doneJoin = true; break; }
              if (existingJoin.length > 0) {
                try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggalJoin, versi: targetVersiJoin, perubahan: targetPerubahanJoin, peminta: targetPemintaJoin }, idempotency_key: 'riwayat-versi-perbaiki-data-transaksi-buku-bantu-bahan-pangan-join-invoice-lunas-bast-po-2026-12-27' }); doneJoin = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { doneJoin = true; break; } }
              }
            } catch {}
          }
          if (!doneJoin) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggalJoin, versi: targetVersiJoin, perubahan: targetPerubahanJoin, peminta: targetPemintaJoin }, idempotency_key: 'riwayat-versi-perbaiki-data-transaksi-buku-bantu-bahan-pangan-join-invoice-lunas-bast-po-2026-12-27' }); } catch {} }
        } catch {}
        // Riwayat Versi — Tambah Lembar Pengesahan (idempotent, satu entri saja).
        try {
          const targetTanggalPengesahan = '27/12/2026';
          const targetVersiPengesahan = 'Tambah Lembar Pengesahan Buku Bantu Bahan Pangan';
          const targetPerubahanPengesahan = 'Tambah tampilan Lembar Pengesahan di bawah tabel Buku Bantu Bahan Pangan yang mengikuti filter Bulan / Tahun / rentang tanggal, menampilkan Bulan, ID SPPG dan Nama SPPG, Total TOTAL JUMLAH, dan 3 kolom tanda tangan (Pengawas Keuangan, Perwakilan Yayasan / Mitra, Kepala SPPG). Hanya tampilan, tanpa form input baru, tanpa jurnal baru, tanpa tombol cetak / PDF.';
          const targetPemintaPengesahan = 'Pengawas Keuangan';
          const candidatesPengesahan = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
          let donePengesahan = false;
          for (const coll of candidatesPengesahan) {
            try {
              const existingPengesahan = await fetchAllLocal(coll).catch(() => [] as any[]);
              const dupPengesahan = (existingPengesahan || []).some((r: any) => { const vv = r.value || {}; const t = String(vv.tanggal || vv.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(vv.versi || vv.namaVersi || '') === targetVersiPengesahan; });
              if (dupPengesahan) { donePengesahan = true; break; }
              if (existingPengesahan.length > 0) {
                try { await apiLocal('records.create', { collection: coll, value: { tanggal: targetTanggalPengesahan, versi: targetVersiPengesahan, perubahan: targetPerubahanPengesahan, peminta: targetPemintaPengesahan }, idempotency_key: 'riwayat-versi-tambah-lembar-pengesahan-buku-bantu-bahan-pangan-2026-12-27' }); donePengesahan = true; break; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) { donePengesahan = true; break; } }
              }
            } catch {}
          }
          if (!donePengesahan) { try { await apiLocal('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggalPengesahan, versi: targetVersiPengesahan, perubahan: targetPerubahanPengesahan, peminta: targetPemintaPengesahan }, idempotency_key: 'riwayat-versi-tambah-lembar-pengesahan-buku-bantu-bahan-pangan-2026-12-27' }); } catch {} }
        } catch {}
      } catch {}
    })();
    return () => { aktif = false; };
  }, []);

  useEffect(() => {
    let aktif = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const [st, inv, bast, po, ttd] = await Promise.all([
          fetchAllLocal('sppg_settings').catch(() => [] as any[]),
          fetchAllLocal('sppg_invoice').catch(() => [] as any[]),
          fetchAllLocal('sppg_bast').catch(() => [] as any[]),
          fetchAllLocal('sppg_po').catch(() => [] as any[]),
          fetchAllLocal('sppg_ttd_pengesahan').catch(() => [] as any[]),
        ]);
        if (!aktif) return;
        if (st.length) {
          const s = st[0].value || {};
          setSppgId(String(s.idSppg || s.id_sppg || s.kodeSppg || s.sppgId || s.id || '').trim());
          setSppgNama(String(s.sppg || s.namaSppg || s.nama || '').trim());
          let pengawas = String(s.pengawasKeu || s.pengawas || s.namaPengawasKeu || '').trim();
          let yayasan = String(s.perwakilanYayasanMitra || s.perwakilanYayasan || s.perwakilanMitra || s.perwakilanNama || s.namaPerwakilanYayasan || s.yayasan || s.namaYayasan || '').trim();
          let kepala = String(s.kepala || s.namaKepala || '').trim();
          if ((!pengawas || !yayasan || !kepala) && ttd.length) {
            for (const r of [...(ttd || [])].reverse()) {
              const p = r.value?.penandatangan || {};
              if (!pengawas) pengawas = String(p.pengawas?.nama || '').trim();
              if (!yayasan) yayasan = String(p.yayasan?.nama || '').trim();
              if (!kepala) kepala = String(p.kepala?.nama || '').trim();
              if (pengawas && yayasan && kepala) break;
            }
          }
          setNamaPengesahan({ pengawas, yayasan, kepala });
        } else if (ttd.length) {
          let pengawas = ''; let yayasan = ''; let kepala = '';
          for (const r of [...(ttd || [])].reverse()) {
            const p = r.value?.penandatangan || {};
            if (!pengawas) pengawas = String(p.pengawas?.nama || '').trim();
            if (!yayasan) yayasan = String(p.yayasan?.nama || '').trim();
            if (!kepala) kepala = String(p.kepala?.nama || '').trim();
            if (pengawas && yayasan && kepala) break;
          }
          setNamaPengesahan({ pengawas, yayasan, kepala });
        }
        const bastByNo = new Map<string, any>();
        const bastById = new Map<string, any>();
        const bastByInvoiceNo = new Map<string, any>();
        const bastByInvoiceId = new Map<string, any>();
        (bast || []).forEach((rec: any) => {
          const bv = rec.value || {};
          const no = String(bv.no || bv.noBukti || bv.nomorBukti || bv.noBAST || bv.noBast || '').trim().toLowerCase();
          if (no && !bastByNo.has(no)) bastByNo.set(no, bv);
          const ids = [rec.id, bv.id, bv.idBast, bv.bastId].map((x: any) => String(x || '').trim().toLowerCase()).filter(Boolean);
          ids.forEach((id: string) => { if (!bastById.has(id)) bastById.set(id, bv); });
          const invNo = String(bv.invoiceNo || bv.noInvoice || bv.refNo || bv.refInvoice || bv.noFaktur || '').trim().toLowerCase();
          if (invNo && !bastByInvoiceNo.has(invNo)) bastByInvoiceNo.set(invNo, bv);
          const invId = String(bv.invoiceId || bv.refId || bv.invoiceRefId || '').trim().toLowerCase();
          if (invId && !bastByInvoiceId.has(invId)) bastByInvoiceId.set(invId, bv);
        });
        const poByNo = new Map<string, any>();
        const poById = new Map<string, any>();
        (po || []).forEach((rec: any) => {
          const pv = rec.value || {};
          const no = String(pv.no || pv.noBukti || pv.noPO || pv.nomor || pv.nomorPO || pv.pi || '').trim().toLowerCase();
          if (no && !poByNo.has(no)) poByNo.set(no, pv);
          const ids = [rec.id, pv.id, pv.idPO, pv.poId].map((x: any) => String(x || '').trim().toLowerCase()).filter(Boolean);
          ids.forEach((id: string) => { if (!poById.has(id)) poById.set(id, pv); });
        });
        const out: Row[] = [];
        const seen = new Set<string>();
        (inv || []).forEach((rec: any) => {
          const v = rec.value || {};
          if (isSurveyBiaya(v)) return;
          if (!isLunas(v)) return;
          const tanggal = tanggalTransaksiOf(v);
          if (!tanggal) return;
          const noBukti = String(v.no || v.noBukti || v.nomorBukti || '-').trim() || '-';
          const supplier = String(v.supplier || v.namaSupplier || '').trim();
          // a. BAST lewat invoice.refNo -> bast.no ATAU invoice.refId -> bast id.
          const refNo = String(v.refNo ?? v.ref_no ?? v.noRef ?? v.bastNo ?? v.noBAST ?? v.noBast ?? v.refBAST ?? v.bastRefNo ?? '').trim().toLowerCase();
          const refId = String(v.refId ?? v.ref_id ?? v.bastId ?? v.idBAST ?? v.bast_id ?? v.bastRefId ?? '').trim().toLowerCase();
          let bastVal: any = null;
          const piDariInvoice = noBukti.replace(/^INV-/i, '').trim().toLowerCase();
          if (refNo && bastByNo.has(refNo)) bastVal = bastByNo.get(refNo);
          else if (refId && bastById.has(refId)) bastVal = bastById.get(refId);
          else if (refNo && bastByNo.has(`bast-${refNo}`)) bastVal = bastByNo.get(`bast-${refNo}`);
          else if (piDariInvoice && bastByNo.has(`bast-${piDariInvoice}`)) bastVal = bastByNo.get(`bast-${piDariInvoice}`);
          else if (bastByInvoiceNo.has(noBukti.toLowerCase())) bastVal = bastByInvoiceNo.get(noBukti.toLowerCase());
          else if (rec.id && bastByInvoiceId.has(String(rec.id).trim().toLowerCase())) bastVal = bastByInvoiceId.get(String(rec.id).trim().toLowerCase());
          let items = bastVal ? itemsOf(bastVal) : [];
          let sumberVal: any = bastVal;
          let poValForRow: any = null;
          // b. Fallback PO: poNo / poId dari BAST, lalu nomor PI dari invoice.no tanpa prefix INV-.
          if (!items.length) {
            let poVal: any = null;
            if (bastVal) {
              const bastPoNo = String(bastVal.poNo ?? bastVal.noPO ?? bastVal.noPo ?? bastVal.po_no ?? bastVal.poRefNo ?? '').trim().toLowerCase();
              const bastPoId = String(bastVal.poId ?? bastVal.idPO ?? bastVal.po_id ?? bastVal.poRefId ?? '').trim().toLowerCase();
              if (bastPoNo && poByNo.has(bastPoNo)) poVal = poByNo.get(bastPoNo);
              else if (bastPoId && poById.has(bastPoId)) poVal = poById.get(bastPoId);
            }
            if (!poVal) {
              const pi = noBukti.replace(/^INV-/i, '').trim().toLowerCase();
              if (pi && poByNo.has(pi)) poVal = poByNo.get(pi);
            }
            if (poVal) { items = itemsOf(poVal); sumberVal = poVal; poValForRow = poVal; }
          }
          // c. Tetap tidak ada items: lewati Invoice ini, jangan buat 1 baris total saja.
          if (!items.length) return;
          const supplierFinal = supplier || String(sumberVal?.supplier || sumberVal?.namaSupplier || '').trim();
          items.forEach((it: any) => {
            const uraian = String(it?.nama || it?.namaBarang || it?.namaBahan || it?.item || '').trim();
            if (!uraian) return;
            const jumlah = numOf(it?.diterima ?? it?.qtyDiterima ?? it?.jumlahDiterima ?? it?.qty ?? it?.jumlah ?? it?.banyaknya);
            const harga = numOf(it?.harga ?? it?.hargaSatuan);
            const total = jumlah * harga;
            if (!(jumlah > 0) && !(total > 0)) return;
            const keterangan = String(it?.keterangan ?? it?.catatan ?? '').trim() || supplierFinal || '-';
            const key = [tanggal, noBukti.toLowerCase(), uraian.toLowerCase(), jumlah, String(it?.satuan || '').toLowerCase(), harga, total].join('|');
            if (seen.has(key)) return; seen.add(key);
            const noPOForRow = poValForRow ? String(poValForRow.no || poValForRow.noBukti || poValForRow.noPO || poValForRow.nomorPO || '').trim() : (bastVal ? String(bastVal.poNo || bastVal.noPO || bastVal.noPo || bastVal.po_no || '').trim() : '');
            out.push({ tanggal, noBukti, noInvoice: noBukti, noPO: noPOForRow || piDariInvoice || '-', uraian, jumlah, satuan: String(it?.satuan || it?.unit || '-').trim() || '-', harga, total, keterangan });
          });
        });
        setRows(out);
      } catch (e: any) { if (aktif) setError(e?.message || 'Gagal memuat Buku Bantu Bahan Pangan'); }
      finally { if (aktif) setLoading(false); }
    })();
    return () => { aktif = false; };
  }, []);

  const tampil = useMemo(() => rows
    .filter((r) => r.tanggal >= awal && r.tanggal <= akhir)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti) || a.uraian.localeCompare(b.uraian)), [rows, awal, akhir]);
  const totalJumlah = tampil.reduce((a, r) => a + r.total, 0);
  const identitas = [sppgId, sppgNama].filter(Boolean).join(' - ') || '______________________';

  return (
    <section>
      <p className="text-[12px] text-slate-500 [overflow-wrap:anywhere]">Lampiran X.d Buku Bantu Bahan Pangan</p>
      <h2 className="text-xl font-extrabold mt-1 [overflow-wrap:anywhere]">BUKU BANTU BAHAN PANGAN</h2>
      <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">ID SPPG dan Nama SPPG : {identitas}</p>
      <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Bulan : {BULAN_NAMA[bulan - 1]} {tahun}</p>
      <p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">catatan : real time pencatatan, dibuat berurutan</p>
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className="btn btn-p" onClick={() => unduhExcelBukuBantuBahanPangan({ bulanNama: BULAN_NAMA[bulan - 1], tahun, identitas, rows: tampil })}><Download size={16} /> Unduh Excel</button>
        <button type="button" className="btn btn-w" onClick={() => unduhPdfBukuBantuBahanPangan({ awal, akhir, bulanNama: BULAN_NAMA[bulan - 1], tahun, identitas, rows: tampil, pengawas: namaPengesahan.pengawas, yayasan: namaPengesahan.yayasan, kepala: namaPengesahan.kepala })}><Download size={16} /> Extract PDF</button>
      </div>
      {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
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
              {!loading && tampil.length === 0 && <tr><td className="td" colSpan={9}>Tidak ada transaksi Bahan Pangan lunas pada periode ini</td></tr>}
              {loading && <tr><td className="td" colSpan={9}>Memuat data…</td></tr>}
              {tampil.length > 0 && (
                <tr>
                  <td className="td font-extrabold" colSpan={7}>Total TOTAL JUMLAH</td>
                  <td className="td num font-extrabold" style={{ textAlign: 'right' }}>{fmtRp(totalJumlah)}</td>
                  <td className="td" />
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <section className="card p-4 mt-4">
        <h3 className="text-[15px] font-extrabold uppercase text-center [overflow-wrap:anywhere]">LEMBAR PENGESAHAN</h3>
        <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">Buku Bantu Bahan Pangan ini telah diperiksa dan disahkan sesuai dengan transaksi Bahan Pangan lunas pada periode di atas.</p>
        <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Bulan : {BULAN_NAMA[bulan - 1]} {tahun}</p>
        <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">ID SPPG dan Nama SPPG : {identitas}</p>
        <p className="text-[13px] mt-1 [overflow-wrap:anywhere]">Total TOTAL JUMLAH (Rp.) : {fmtRp(totalJumlah)}</p>
        <div className="grid sm:grid-cols-3 gap-4 mt-4 text-center">
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-[12px] text-slate-500">Dibuat oleh,</div>
            <div className="text-[12px] font-bold mt-1">Pengawas Keuangan</div>
            <div className="mt-6 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div>
            <b className="text-[13px] [overflow-wrap:anywhere]">{namaPengesahan.pengawas || '______________________'}</b>
            <div className="text-[11px] text-slate-500 mt-1">Nama Terang</div>
            <div className="text-[11px] text-slate-500 mt-1">Sidoarjo, ____ {tahun}</div>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-[12px] text-slate-500">Mengetahui,</div>
            <div className="text-[12px] font-bold mt-1">Perwakilan Yayasan / Mitra</div>
            <div className="mt-6 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div>
            <b className="text-[13px] [overflow-wrap:anywhere]">{namaPengesahan.yayasan || '______________________'}</b>
            <div className="text-[11px] text-slate-500 mt-1">Nama Terang</div>
            <div className="text-[11px] text-slate-500 mt-1">Sidoarjo, ____ {tahun}</div>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-[12px] text-slate-500">Menyetujui,</div>
            <div className="text-[12px] font-bold mt-1">Kepala SPPG</div>
            <div className="mt-6 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div>
            <b className="text-[13px] [overflow-wrap:anywhere]">{namaPengesahan.kepala || '______________________'}</b>
            <div className="text-[11px] text-slate-500 mt-1">Nama Terang</div>
            <div className="text-[11px] text-slate-500 mt-1">Sidoarjo, ____ {tahun}</div>
          </div>
        </div>
      </section>
    </section>
  );
}
