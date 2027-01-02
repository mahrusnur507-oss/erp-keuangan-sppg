import type { AnyRec } from "./format";
type FetchAll = (collection: string) => Promise<AnyRec[]>;
type Api = (action: string, args: any) => Promise<any>;

// Riwayat Versi 29/12/2026 — Pecah file aplikasi jadi modul kecil agar bisa di-build, tanpa ubah fitur.
// Idempotent: entri ditambah sekali saja, data lama tidak dihapus/diubah.
// Perbaikan teknis saja: helper/util dan komponen besar yang sudah ada dipindah ke modul terpisah,
// file utama hanya pengatur routing/peran/layout. Menu, teks, urutan menu, perilaku, rumus, dan data tetap sama persis.
export const ensureRiwayatVersiPecah29 = async (fetchAll: FetchAll, api: Api) => {
  try {
    const targetTanggal = '29/12/2026';
    const targetVersi = 'Pecah file aplikasi jadi modul kecil agar bisa di-build, tanpa ubah fitur';
    const targetPerubahan = 'Pecah file aplikasi jadi modul kecil agar bisa di-build, tanpa ubah fitur. Helper/util dan komponen besar dipindah ke modul terpisah, file utama hanya pengatur routing/peran/layout. Menu, teks, urutan menu, perilaku, rumus, dan data tetap sama persis.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === '2026-12-29' && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-pecah-file-modul-kecil-2026-12-29' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-pecah-file-modul-kecil-2026-12-29' }); } catch {}
  } catch {}
};
