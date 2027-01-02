import React from 'react';

// Layar awal pilih peran (28/12/2026) — modul terpisah dari App.tsx.
// Hanya tampilan + pilihan peran; tidak mengubah fitur, menu, rumus, jurnal, laporan, dan data.
export const PERAN_LIST = ['Dashboard','ASLAP','ADMIN','Pengawas Keuangan','Pengawas Gizi','Kepala SPPG'];

export function RolePicker({ onPilih }: { onPilih: (peran: string) => void }) {
  return (
    <div style={{ boxSizing: 'border-box', minHeight: 'calc(100dvh - var(--safe-area-inset-top))', background: '#0A1F4E' }}>
      <div style={{ minHeight: 'calc(100dvh - var(--safe-area-inset-top))', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
        <h1 style={{ color: '#fff', fontSize: 'clamp(22px,5vw,34px)', fontWeight: 800, textAlign: 'center', margin: 0, overflowWrap: 'anywhere' }}>SPPG Sukodono Kebonagung 1</h1>
        <div style={{ background: '#fff', borderRadius: 16, padding: 20, marginTop: 20, width: '100%', maxWidth: 420, boxSizing: 'border-box' }}>
          <p style={{ fontSize: 13, fontWeight: 700, margin: '0 0 12px' }}>Pilih Peran</p>
          <div style={{ display: 'grid', gap: 8 }}>
            {PERAN_LIST.map((p) => (
              <button key={p} type="button" className="btn btn-p w-full" style={{ justifyContent: 'center' }} onClick={() => onPilih(p)}>{p}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Riwayat Versi 28/12/2026 (idempotent).
export const ensureRiwayatVersiPecahModulPeran = async (fetchAll: any, api: any) => {
  try {
    const targetTanggal = '28/12/2026';
    const targetVersi = 'Pecah modul + tambah layar awal pilih peran';
    const targetPerubahan = 'Pecah modul + tambah layar awal pilih peran. Perbaikan teknis saja, tanpa ubah fitur, tampilan, menu, rumus, jurnal, laporan, dan data.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as any[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; return String(v.tanggal || v.tanggalVersi || '').slice(0, 10) === '2026-12-28' && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-pecah-modul-tambah-layar-awal-pilih-peran-2026-12-28' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-pecah-modul-tambah-layar-awal-pilih-peran-2026-12-28' }); } catch {}
  } catch {}
};
