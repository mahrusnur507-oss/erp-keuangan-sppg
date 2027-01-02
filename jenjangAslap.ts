// Data Harian PM ASLAP — kolom Jenjang disembunyikan (31/12/2026).
// Tampilan saja: th/td Jenjang di tabel Data Harian PM disembunyikan khusus ASLAP.
// Data tersimpan tidak dihapus. Modul kecil agar App.tsx tidak membesar.
const apiL = async (action: string, args: any) => {
  const res = await fetch('actions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, args }) });
  const j: any = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(String(j.error || 'Gagal memuat data'));
  return j.data;
};
const fetchAllL = async (collection: string) => {
  const out: any[] = []; let cur: any = undefined;
  do { const d: any = await apiL('records.list', { collection, limit: 100, cursor: cur }); out.push(...(d?.records || [])); cur = d?.next_cursor; } while (cur);
  return out;
};
export const ensureRiwayatVersiJenjangAslap = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Data Harian PM ASLAP — kolom Jenjang disembunyikan';
    const targetPerubahan = 'Di tabel Data Harian PM peran ASLAP saja, kolom JENJANG / KATEGORI disembunyikan tampilnya. Data jenjang tersimpan tidak dihapus. Kolom lain tetap. PM Realisasi, PM Ditetapkan, SPS, Pagu, laporan lain tidak diubah.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAllL(coll).catch(() => [] as any[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31' || t.slice(0, 10) === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await apiL('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-jenjang-aslap-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await apiL('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-jenjang-aslap-2026-12-31' }); } catch {}
  } catch {}
};
export const pasangSembunyiJenjangAslap = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const sembunyikan = () => {
    try {
      document.querySelectorAll('[data-jenjang-hidden="1"]').forEach((el: any) => { try { el.style.display = ''; el.removeAttribute('data-jenjang-hidden'); } catch {} });
      const teksBody = String((document.body && document.body.textContent) || '');
      if (!/\bASLAP\b/.test(teksBody)) return;
      document.querySelectorAll('table').forEach((tbl: any) => {
        try {
          const headRow = tbl.querySelector('thead tr') || tbl.querySelector('tr');
          if (!headRow) return;
          const ths = Array.from(headRow.querySelectorAll('th,td'));
          const idx = ths.findIndex((c: any) => /jenjang/i.test(String(c.textContent || '')));
          if (idx < 0) return;
          if (!ths.some((c: any) => /sekolah/i.test(String(c.textContent || '')))) return;
          tbl.querySelectorAll('tr').forEach((tr: any) => {
            const cell = tr.querySelectorAll('th,td')[idx];
            if (cell) { cell.style.display = 'none'; cell.setAttribute('data-jenjang-hidden', '1'); }
          });
        } catch {}
      });
    } catch {}
  };
  sembunyikan();
  try { new MutationObserver(sembunyikan).observe(document.documentElement, { childList: true, subtree: true }); } catch {}
  try { setInterval(sembunyikan, 1200); } catch {}
};
export const ensureRiwayatVersiHapusAutoIsiRealisasi = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Hapus auto-isi Realisasi Data Harian PM ASLAP';
    const targetPerubahan = 'Data Harian PM ASLAP: Realisasi Kecil dan Realisasi Besar pada baris baru selalu kosong (""), tidak lagi menyalin PM Ditetapkan dari SPS/RAP dan tidak lagi memakai fallback ke PM Ditetapkan atau 0. Input Realisasi yang dikosongkan tetap tersimpan "" dan tetap "" saat reload. PM Ditetapkan tetap dari SPS/RAP. Jenjang tetap tersembunyi. Data lama tidak dihapus.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAllL(coll).catch(() => [] as any[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31' || t.slice(0, 10) === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await apiL('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-hapus-auto-isi-realisasi-data-harian-pm-aslap-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await apiL('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-hapus-auto-isi-realisasi-data-harian-pm-aslap-2026-12-31' }); } catch {}
  } catch {}
};
try { if (typeof window !== 'undefined') { setTimeout(() => { try { void ensureRiwayatVersiJenjangAslap(); } catch {} }, 38500); } } catch {}
try { if (typeof window !== 'undefined') { setTimeout(() => { try { void ensureRiwayatVersiHapusAutoIsiRealisasi(); } catch {} }, 39500); } } catch {}
try { pasangSembunyiJenjangAslap(); } catch {}
