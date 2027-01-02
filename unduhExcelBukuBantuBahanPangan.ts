// Unduh Excel Buku Bantu Bahan Pangan — Lampiran X.d, Langkah 2.
// Hanya untuk header halaman Laporan > Buku Bantu Bahan Pangan.
// Isi file sama persis dengan tabel yang tampil di layar.
// Mengunduh lewat Blob + a.click saja. Tanpa window.print, tanpa cetak,
// tanpa jurnal baru, tanpa data contoh.

export type BukuBantuBahanPanganExcelRow = {
  tanggal: string;
  noBukti: string;
  uraian: string;
  jumlah: number;
  satuan: string;
  harga: number;
  total: number;
  keterangan: string;
};

const escapeHtml = (s: any) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const fmtTanggalId = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
};

const fmtRpId = (n: any) => {
  const num = Number(n);
  return 'Rp ' + Math.round(isFinite(num) ? num : 0).toLocaleString('id-ID');
};

const fmtQtyId = (n: any) => {
  const num = Number(n);
  return (Math.round((isFinite(num) ? num : 0) * 100) / 100).toLocaleString('id-ID');
};

export function unduhExcelBukuBantuBahanPangan(args: {
  bulanNama: string;
  tahun: number;
  identitas: string;
  rows: BukuBantuBahanPanganExcelRow[];
}) {
  const { bulanNama, tahun, identitas } = args;
  const list = (Array.isArray(args.rows) ? [...args.rows] : [])
    .sort((a: any, b: any) => String(a?.tanggal || '').localeCompare(String(b?.tanggal || '')) || String(a?.noBukti || '').localeCompare(String(b?.noBukti || '')) || String(a?.uraian || '').localeCompare(String(b?.uraian || '')));
  const totalJumlah = list.reduce((a: number, r: any) => a + (Number(r?.total) || 0), 0);
  const baris = list
    .map(
      (r: any, i: number) =>
        `<tr><td>${i + 1}</td><td>${escapeHtml(fmtTanggalId(r?.tanggal))}</td><td>${escapeHtml(r?.noBukti ?? '')}</td><td>${escapeHtml(r?.uraian ?? '')}</td><td>${escapeHtml(fmtQtyId(r?.jumlah))}</td><td>${escapeHtml(r?.satuan ?? '')}</td><td>${escapeHtml(fmtRpId(r?.harga))}</td><td>${escapeHtml(fmtRpId(r?.total))}</td><td>${escapeHtml(r?.keterangan ?? '')}</td></tr>`
    )
    .join('');
  const html =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><title>BUKU BANTU BAHAN PANGAN</title></head><body>` +
    `<table><tr><td colspan="9">Lampiran X.d Buku Bantu Bahan Pangan</td></tr>` +
    `<tr><td colspan="9"><b>BUKU BANTU BAHAN PANGAN</b></td></tr>` +
    `<tr><td colspan="9">ID SPPG dan Nama SPPG : ${escapeHtml(identitas)}</td></tr>` +
    `<tr><td colspan="9">Bulan : ${escapeHtml(bulanNama)} ${escapeHtml(tahun)}</td></tr>` +
    `<tr><td colspan="9">catatan : real time pencatatan, dibuat berurutan</td></tr></table>` +
    `<table border="1"><thead><tr><th rowspan="2">NO</th><th rowspan="2">TANGGAL</th><th rowspan="2">NOMOR BUKTI TRANSAKSI</th><th rowspan="2">URAIAN TRANSAKSI</th><th colspan="2">BANYAKNYA</th><th rowspan="2">HARGA SATUAN</th><th rowspan="2">TOTAL JUMLAH (Rp.)</th><th rowspan="2">KETERANGAN</th></tr><tr><th>Jumlah</th><th>Satuan</th></tr></thead><tbody>` +
    (list.length
      ? baris
      : `<tr><td colspan="9">Tidak ada transaksi Bahan Pangan lunas pada periode ini</td></tr>`) +
    `<tr><td colspan="7"><b>Total TOTAL JUMLAH</b></td><td><b>${escapeHtml(fmtRpId(totalJumlah))}</b></td><td></td></tr>` +
    `</tbody></table></body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Buku_Bantu_Bahan_Pangan_${String(bulanNama || '').trim()}_${String(tahun || '')}.xls`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
}

// Riwayat Versi 27/12/2026 — Langkah 2, idempotent, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiBukuBantuBahanPanganLangkah2Excel(fetchAll: any, api: any) {
  try {
    const tg = '27/12/2026';
    const vs = 'Tambah Unduh Excel Buku Bantu Bahan Pangan - Langkah 2';
    const pb = 'Buku Bantu Bahan Pangan ada Unduh Excel, isi file sama dengan tabel di layar.';
    const pm = 'Pengawas Keuangan';
    for (const coll of ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi']) {
      try {
        const ex = await fetchAll(coll).catch(() => [] as any[]);
        if (ex.some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(v.versi || v.namaVersi || '') === vs; })) return;
        if (ex.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-buku-bantu-bahan-pangan-langkah2-excel-2026-12-27' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-buku-bantu-bahan-pangan-langkah2-excel-2026-12-27' }); } catch {}
  } catch {}
}
