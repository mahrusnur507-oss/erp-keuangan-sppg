import React, { useState } from 'react';

// Koneksi Supabase — menu sederhana khusus Kepala SPPG (29/12/2026).
// Hanya tampilan + simpan/tes koneksi. Tidak mengubah menu, rumus,
// layout, warna, font, atau data lain. Nilai tersimpan dibaca dari
// settings yang sama dengan Pengaturan, jadi tidak dihapus.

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

export const ensureRiwayatVersiKoneksiSupabase = async (fetchAll: any = fetchAllLocal, api: any = apiLocal) => {
  try {
    const targetTanggal = '29/12/2026';
    const targetVersi = 'Memperbaiki tampilan menu Koneksi Supabase agar kelihatan di sidebar';
    const targetPerubahan = 'Memperbaiki tampilan menu Koneksi Supabase agar kelihatan di sidebar';
    const targetPeminta = 'Kepala SPPG';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as any[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '29/12/2026' || t === '2026-12-29' || t.slice(0, 10) === '2026-12-29') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-perbaiki-koneksi-supabase-sidebar-2026-12-29' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-perbaiki-koneksi-supabase-sidebar-2026-12-29' }); } catch {}
  } catch {}
  // Riwayat Versi 29/12/2026: perbaiki klik menu Koneksi Supabase agar
  // menampilkan halamannya sendiri (idempotent, data lama tidak dihapus).
  try {
    const targetTanggal2 = '29/12/2026';
    const targetVersi2 = 'Memperbaiki klik menu Koneksi Supabase agar menampilkan halamannya sendiri';
    const targetPerubahan2 = 'Memperbaiki klik menu Koneksi Supabase agar menampilkan halamannya sendiri';
    const targetPeminta2 = 'Kepala SPPG';
    const candidates2 = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates2) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as any[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '29/12/2026' || t === '2026-12-29' || t.slice(0, 10) === '2026-12-29') && String(v.versi || v.namaVersi || '') === targetVersi2; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal2, versi: targetVersi2, perubahan: targetPerubahan2, peminta: targetPeminta2 }, idempotency_key: 'riwayat-versi-perbaiki-klik-koneksi-supabase-2026-12-29' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal2, versi: targetVersi2, perubahan: targetPerubahan2, peminta: targetPeminta2 }, idempotency_key: 'riwayat-versi-perbaiki-klik-koneksi-supabase-2026-12-29' }); } catch {}
  } catch {}
};

export default function KoneksiSupabasePage({ settings, setSettings, onSave, onTest, supabaseStatus, supabaseTesting, supabaseMsg }: any) {
  const [lihatKey, setLihatKey] = useState(false);
  const statusRaw = String(supabaseStatus || '');
  const statusTampil = statusRaw.includes('Terhubung') ? 'Terhubung' : (statusRaw === 'Gagal' || statusRaw.includes('Gagal') || statusRaw.includes('Tidak terhubung') ? 'Tidak terhubung' : 'Belum dicek');
  return (
    <section>
      <h2 className="text-xl font-extrabold [overflow-wrap:anywhere]">Koneksi Supabase</h2>
      <div className="card p-4 mt-4">
        <div className="flex flex-wrap justify-between gap-2 items-center">
          <h3 className="font-extrabold text-[14px]">Koneksi Supabase</h3>
          <span className="badge" style={{ background: statusTampil === 'Terhubung' ? '#e6f4ec' : statusTampil === 'Tidak terhubung' ? '#fdecec' : '#fef3c7', color: statusTampil === 'Terhubung' ? '#0f6a4a' : statusTampil === 'Tidak terhubung' ? '#dc2626' : '#b45309' }}>Status: {statusTampil}</span>
        </div>
        <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Nilai yang sudah tersimpan tetap tampil di field di bawah dan tidak dihapus.</p>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="label" htmlFor="koneksi-supabase-url">Supabase Project URL</label>
            <input id="koneksi-supabase-url" className="input" placeholder="https://xxxx.supabase.co" value={settings?.supabaseUrl || ''} onChange={(e) => setSettings({ ...settings, supabaseUrl: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="koneksi-supabase-key">Anon / Publishable Key</label>
            <div className="flex gap-2">
              <input id="koneksi-supabase-key" type={lihatKey ? 'text' : 'password'} className="input" placeholder="Anon / Publishable Key" value={settings?.supabaseKey || ''} onChange={(e) => setSettings({ ...settings, supabaseKey: e.target.value })} />
              <button type="button" className="btn btn-w shrink-0" onClick={() => setLihatKey((v) => !v)}>{lihatKey ? 'Sembunyikan' : 'Lihat'}</button>
            </div>
          </div>
        </div>
        {supabaseMsg && <p className="text-[13px] text-slate-600 mt-3 [overflow-wrap:anywhere]">{String(supabaseMsg)}</p>}
        <div className="flex flex-wrap gap-2 mt-4">
          <button type="button" className="btn btn-p" onClick={onSave}>Simpan Koneksi</button>
          <button type="button" className="btn btn-w" disabled={!!supabaseTesting} onClick={onTest}>{supabaseTesting ? 'Mengetes…' : 'Tes Koneksi'}</button>
        </div>
      </div>
    </section>
  );
}
