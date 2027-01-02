// Unduh Excel BKU — hanya untuk header BUKU BANTU NERACA BESAR / Buku Kas Umum.
// Mengunduh baris BKU yang sedang tampil di layar (agregasi BKU yang sudah ada),
// lewat Blob + a.click saja. Tidak ada agregasi baru, tidak ada data dummy.
export type BkuExcelRow = {
  t: string;
  nb: string;
  ur: string;
  d: number;
  k: number;
  saldo: number;
  ket: string;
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

export function unduhExcelBku(args: {
  awal: string;
  akhir: string;
  rows: BkuExcelRow[];
  saldoAwal: number;
  saldoAkhir: number;
}) {
  const { awal, akhir, rows, saldoAwal, saldoAkhir } = args;
  const list = Array.isArray(rows) ? rows : [];
  const totalDebet = list.reduce((a: number, r: any) => a + (Number(r?.d) || 0), 0);
  const totalKredit = list.reduce((a: number, r: any) => a + (Number(r?.k) || 0), 0);
  const baris = list
    .map(
      (r: any, i: number) =>
        `<tr><td>${i + 1}</td><td>${escapeHtml(fmtTanggalId(r?.t))}</td><td>${escapeHtml(r?.nb ?? '')}</td><td>${escapeHtml(r?.ur ?? '')}</td><td>${escapeHtml(fmtRpId(r?.d))}</td><td>${escapeHtml(fmtRpId(r?.k))}</td><td>${escapeHtml(fmtRpId(r?.saldo))}</td><td>${escapeHtml(r?.ket ?? '')}</td></tr>`
    )
    .join('');
  const html =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><title>BUKU KAS UMUM</title></head><body>` +
    `<table><tr><td colspan="8"><b>BUKU KAS UMUM</b></td></tr>` +
    `<tr><td colspan="8">SPPG SUKODONO KEBONAGUNG 1</td></tr>` +
    `<tr><td colspan="8">Periode: ${escapeHtml(fmtTanggalId(awal))} s.d. ${escapeHtml(fmtTanggalId(akhir))}</td></tr></table>` +
    `<table border="1"><thead><tr><th>No</th><th>Tanggal</th><th>No. Bukti</th><th>Uraian</th><th>Debet</th><th>Kredit</th><th>Saldo</th><th>Keterangan</th></tr></thead><tbody>` +
    (list.length
      ? baris
      : `<tr><td colspan="8">tidak ada transaksi lunas pada periode ini</td></tr>`) +
    `</tbody></table>` +
    `<table><tr><td><b>Saldo Awal</b></td><td>${escapeHtml(fmtRpId(saldoAwal))}</td></tr>` +
    `<tr><td><b>Total Debet</b></td><td>${escapeHtml(fmtRpId(totalDebet))}</td></tr>` +
    `<tr><td><b>Total Kredit</b></td><td>${escapeHtml(fmtRpId(totalKredit))}</td></tr>` +
    `<tr><td><b>Saldo Akhir</b></td><td>${escapeHtml(fmtRpId(saldoAkhir))}</td></tr></table>` +
    `</body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BKU_${String(awal || '').slice(0, 10)}_sampai_${String(akhir || '').slice(0, 10)}.xls`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
}

// Riwayat Versi 27/12/2026 — idempotent, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiUnduhExcelBku(fetchAll: any, api: any) {
  try {
    const tg = '27/12/2026';
    const vs = 'Tambah Unduh Excel BKU';
    const pb = 'BKU bisa diunduh Excel, isi sama dengan baris BKU di layar.';
    const pm = 'Pengawas Keuangan';
    for (const coll of ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi']) {
      try {
        const ex = await fetchAll(coll).catch(() => [] as any[]);
        if (ex.some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(v.versi || v.namaVersi || '') === vs; })) return;
        if (ex.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-unduh-excel-bku-2026-12-27' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-unduh-excel-bku-2026-12-27' }); } catch {}
  } catch {}
}
