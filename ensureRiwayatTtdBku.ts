import type { AnyRec } from "./format";
type FetchAll = (collection: string) => Promise<AnyRec[]>;
type Api = (action: string, args: any) => Promise<any>;
async function ensureOne(fetchAll: FetchAll, api: Api, targetTanggal: string, targetVersi: string, targetPerubahan: string, targetPeminta: string, key: string) {
  try {
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === targetTanggal && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: key }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: key }); } catch {}
  } catch {}
}
export const ensureRiwayatVersiTtd3 = async (fetchAll: FetchAll, api: Api) => {
  await ensureOne(fetchAll, api, '27/12/2026', 'Dokumen Pengawas Keuangan resmi 3 tanda tangan pengesahan', 'Dokumen Pengawas Keuangan resmi 3 tanda tangan pengesahan (Pengawas Keuangan, Perwakilan Yayasan/Mitra, Kepala SPPG), dokumen lama tetap sah dan tidak dihapus.', 'Pengawas Keuangan', 'riwayat-versi-ttd-3-2026-12-27');
};
export const ensureRiwayatVersiBukuKasUmum = async (fetchAll: FetchAll, api: Api) => {
  await ensureOne(fetchAll, api, '27/12/2026', 'Tambah submenu Laporan > Buku Kas Umum resmi BPK/BPKP/APIP', 'Tambah submenu Laporan > Buku Kas Umum resmi BPK/BPKP/APIP (basis kas, hanya transaksi dibayar, 3 TTD pengesahan), data lama tidak dihapus.', 'Pengawas Keuangan', 'riwayat-versi-buku-kas-umum-2026-12-27');
};
