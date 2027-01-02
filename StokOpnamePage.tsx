import React, { useEffect, useState } from 'react';
import { fmtRp, todayISO } from './format';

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

const MUTASI_COLLECTION = 'sppg_persediaan_mutasi_baru';
const OPNAME_COLLECTION = 'sppg_stok_opname';
const KUNCI_COLLECTIONS = ['sppg_kunci_periode', 'sppg_kunci', 'sppg_periode_terkunci', 'sppg_tutup_periode', 'sppg_tutup_buku'];
const numOf = (v: any) => { const n = Number(v); return isFinite(n) ? n : 0; };
const fmtQty = (n: number) => (Math.round(n * 100) / 100).toLocaleString('id-ID');
const fmtDDMMYYYY = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '-'); };
const slug = (s: string) => String(s || '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'barang';
// Sama persis dengan PersediaanPage: Keluar hanya dihitung dari entri Keluar Manual.
const keluarManualOf = (v: any) => {
  if (!v) return 0;
  if (String(v?.jenisKeluar || '').toLowerCase() === 'manual' || v?.keluarManual === true || v?.penguranganManual === true) return numOf(v.keluar);
  const jenis = String(v?.jenis || '').trim(); const sumber = String(v?.sumber || '').trim();
  if (jenis === 'Keluar Manual' || jenis === 'Kurang Stok Manual' || sumber === 'Keluar Manual' || sumber === 'Kurang Stok Manual') return numOf(v.keluar);
  return 0;
};

export default function StokOpnamePage() {
  const [sppgNama, setSppgNama] = useState('SPPG SUKODONO KEBONAGUNG 1');
  const [mutasi, setMutasi] = useState<any[]>([]);
  const [opname, setOpname] = useState<any[]>([]);
  const [lockedMonths, setLockedMonths] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [approveId, setApproveId] = useState<string | null>(null);
  const [draft, setDraft] = useState<any>({ tanggalOpname: todayISO, noBA: '', barang: '', stokFisik: '', hargaSatuan: '', keterangan: '', status: 'Draft' });
  const setField = (k: string, v: any) => setDraft((p: any) => ({ ...p, [k]: v }));

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [mut, opn, st] = await Promise.all([
        fetchAllLocal(MUTASI_COLLECTION).catch(() => [] as any[]),
        fetchAllLocal(OPNAME_COLLECTION).catch(() => [] as any[]),
        fetchAllLocal('sppg_settings').catch(() => [] as any[]),
      ]);
      setMutasi(mut || []); setOpname(opn || []);
      if (st.length && String(st[0].value?.sppg || '').trim()) setSppgNama(String(st[0].value.sppg));
      const locked: string[] = [];
      for (const coll of KUNCI_COLLECTIONS) {
        try {
          const rows = await fetchAllLocal(coll).catch(() => [] as any[]);
          rows.forEach((r: any) => {
            const v = r.value || {}; const bulan = String(v.bulan || v.periode || v.tanggal || '').slice(0, 7);
            if (!/^\d{4}-\d{2}$/.test(bulan)) return;
            const status = String(v.status || v.statusPeriode || '').trim().toLowerCase();
            const terkunci = v.terkunci === true || v.dikunci === true || v.terkunciPeriode === true || ['terkunci', 'dikunci', 'tutup', 'tertutup', 'locked', 'closed'].includes(status);
            if (terkunci && !locked.includes(bulan)) locked.push(bulan);
          });
        } catch {}
      }
      setLockedMonths(locked);
    } catch (e: any) { setError(e?.message || 'Gagal memuat Stok Opname'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const isLocked = (bulan: string) => lockedMonths.includes(String(bulan || '').slice(0, 7));

  // Stok Sistem / Stok Buku per barang, dari Persediaan (mutasi aktif saja).
  const stokRows = (() => {
    const byKey = new Map<string, any>();
    mutasi.filter((r: any) => String((r.value || {}).status || 'Aktif') !== 'Dibatalkan').forEach((r: any) => {
      const v = r.value || {}; const nama = String(v.nama || v.namaBarang || '').trim(); if (!nama) return;
      const key = nama.toLowerCase();
      if (!byKey.has(key)) byKey.set(key, { nama, kode: String(v.kode || v.kodeBarang || '').trim(), satuan: String(v.satuan || ''), stok: 0, harga: 0, hargaTanggal: '' });
      const row = byKey.get(key);
      if (!row.kode && String(v.kode || v.kodeBarang || '').trim()) row.kode = String(v.kode || v.kodeBarang || '').trim();
      if (!row.satuan && v.satuan) row.satuan = String(v.satuan);
      row.stok += numOf(v.masuk) - keluarManualOf(v);
      const harga = numOf(v.hargaSatuan ?? v.harga); const t = String(v.tanggal || '').slice(0, 10);
      if (harga > 0 && (!row.hargaTanggal || t >= row.hargaTanggal)) { row.harga = harga; row.hargaTanggal = t; }
    });
    return [...byKey.values()].sort((a: any, b: any) => a.nama.localeCompare(b.nama));
  })();
  const barangTerpilih = stokRows.find((r: any) => String(r.nama || '').toLowerCase() === String(draft.barang || '').trim().toLowerCase());
  const stokSistem = barangTerpilih ? numOf(barangTerpilih.stok) : 0;
  const stokFisik = numOf(draft.stokFisik);
  const hargaSatuan = numOf(draft.hargaSatuan);
  const selisih = barangTerpilih ? stokFisik - stokSistem : 0;
  const nilaiSelisih = selisih * hargaSatuan;
  const pilihBarang = (nama: string) => {
    const row = stokRows.find((r: any) => String(r.nama || '') === nama);
    setDraft((p: any) => ({ ...p, barang: nama, hargaSatuan: row ? String(row.harga || '') : p.hargaSatuan }));
  };

  // Buat record mutasi penyesuaian di Persediaan. Dipakai saat opname Disetujui.
  // Selisih > 0 -> Masuk; selisih < 0 -> Keluar Manual (sumber Stok Opname, jejak audit jelas).
  // Selisih 0 -> tidak ada mutasi. Data lama tidak diubah / dihapus.
  const buatMutasiPenyesuaian = async (o: { tanggalOpname: string; noBA: string; barang: string; kode: string; satuan: string; stokSistem: number; stokFisik: number; selisih: number; hargaSatuan: number; keterangan: string; opnameId?: string }) => {
    if (o.selisih === 0) return true;
    const value = {
      tanggal: o.tanggalOpname, tanggalTransaksi: o.tanggalOpname, tanggalInput: todayISO, tanggalInputOtomatis: todayISO,
      noBukti: o.noBA, no: '', kode: o.kode, kodeBarang: o.kode, namaBarang: o.barang, nama: o.barang, satuan: o.satuan,
      jenis: o.selisih > 0 ? 'Penyesuaian Stok Opname' : 'Keluar Manual',
      masuk: o.selisih > 0 ? o.selisih : 0, keluar: o.selisih < 0 ? -o.selisih : 0,
      keluarManual: o.selisih < 0, jenisKeluar: o.selisih < 0 ? 'Manual' : '',
      jumlahMasuk: o.selisih > 0 ? o.selisih : 0, jumlahKeluar: o.selisih < 0 ? -o.selisih : 0,
      hargaSatuan: o.hargaSatuan, harga: o.hargaSatuan,
      keterangan: `Penyesuaian Stok Opname ${o.noBA} — Stok Sistem ${fmtQty(o.stokSistem)} ${o.satuan} → Stok Fisik ${fmtQty(o.stokFisik)} ${o.satuan} • Selisih ${fmtQty(o.selisih)} ${o.satuan}${o.keterangan ? ` • ${o.keterangan}` : ''}`,
      pembuat: '', penyetuju: '', stokAwal: o.stokSistem, stokAkhir: o.stokFisik, nilai: o.stokFisik * o.hargaSatuan,
      status: 'Aktif', sumber: 'Stok Opname', penyesuaianOpname: true, opnameNoBA: o.noBA, opnameId: o.opnameId || '',
    };
    await apiLocal('records.create', { collection: MUTASI_COLLECTION, value, idempotency_key: `persediaan-penyesuaian-opname-${slug(o.noBA)}-${slug(o.barang)}` });
    return true;
  };

  const simpan = async () => {
    if (saving) return;
    setFormError(''); setMsg(''); setError('');
    const tanggalOpname = String(draft.tanggalOpname || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalOpname)) { setFormError('Tanggal Opname wajib diisi.'); return; }
    if (isLocked(tanggalOpname.slice(0, 7))) { setFormError(`Periode ${tanggalOpname.slice(0, 7)} terkunci — tidak bisa tambah Stok Opname.`); return; }
    const noBA = String(draft.noBA || '').trim();
    if (!noBA) { setFormError('No Berita Acara wajib diisi.'); return; }
    if (!barangTerpilih) { setFormError('Barang wajib dipilih dari daftar Persediaan.'); return; }
    if (String(draft.stokFisik || '').trim() === '' || !(stokFisik >= 0)) { setFormError('Stok Fisik wajib diisi angka 0 atau lebih.'); return; }
    if (!(hargaSatuan > 0)) { setFormError('Harga Satuan harus lebih dari 0.'); return; }
    if (!['Draft', 'Disetujui'].includes(String(draft.status || ''))) { setFormError('Status wajib Draft atau Disetujui.'); return; }
    const duplikat = opname.some((r: any) => String(r.value?.noBA || '').trim().toLowerCase() === noBA.toLowerCase() && String(r.value?.barang || '').trim().toLowerCase() === String(barangTerpilih.nama || '').trim().toLowerCase());
    if (duplikat) { setFormError('No Berita Acara untuk barang ini sudah ada. Pakai No Berita Acara lain.'); return; }
    const keterangan = String(draft.keterangan || '').trim();
    setSaving(true);
    try {
      const value: any = {
        tanggalOpname, tanggal: tanggalOpname, noBA, noBeritaAcara: noBA,
        barang: String(barangTerpilih.nama || ''), kode: String(barangTerpilih.kode || ''), satuan: String(barangTerpilih.satuan || ''),
        stokSistem, stokBuku: stokSistem, stokFisik, selisih, hargaSatuan, harga: hargaSatuan, nilaiSelisih, nilai: nilaiSelisih,
        keterangan, status: String(draft.status), sumber: 'Stok Opname', penyesuaianDiterapkan: false, penyesuaianTanggal: '',
      };
      const disetujui = String(draft.status) === 'Disetujui';
      let penyesuaianOk = !disetujui;
      if (disetujui) {
        try { await buatMutasiPenyesuaian({ tanggalOpname, noBA, barang: value.barang, kode: value.kode, satuan: value.satuan, stokSistem, stokFisik, selisih, hargaSatuan, keterangan }); penyesuaianOk = true; }
        catch (e: any) { if (!String(e?.message || '').includes('idempotency key reused')) throw e; penyesuaianOk = true; }
        value.penyesuaianDiterapkan = penyesuaianOk; value.penyesuaianTanggal = penyesuaianOk ? todayISO : '';
      }
      await apiLocal('records.create', { collection: OPNAME_COLLECTION, value, idempotency_key: `stok-opname-${tanggalOpname}-${slug(noBA)}-${slug(value.barang)}` });
      await load();
      setDraft({ tanggalOpname: todayISO, noBA: '', barang: '', stokFisik: '', hargaSatuan: '', keterangan: '', status: 'Draft' });
      setMsg(disetujui ? (penyesuaianOk ? 'Stok Opname Disetujui tersimpan. Penyesuaian stok sudah dicatat di Persediaan (Mutasi Persediaan, sumber Stok Opname). Saldo Akhir Persediaan barang ini menjadi Stok Fisik.' : 'Stok Opname tersimpan, tetapi penyesuaian belum diterapkan. Pakai tombol Terapkan Penyesuaian di tabel.') : 'Stok Opname Draft tersimpan. Penyesuaian belum diterapkan ke Persediaan.');
    } catch (e: any) { setFormError(e?.message || 'Gagal menyimpan Stok Opname'); } finally { setSaving(false); }
  };

  const terapkan = async (rec: any) => {
    if (saving) return;
    const v = rec.value || {};
    if (v.penyesuaianDiterapkan) return;
    if (isLocked(String(v.tanggalOpname || '').slice(0, 7))) { setError(`Periode ${String(v.tanggalOpname || '').slice(0, 7)} terkunci — penyesuaian tidak bisa diterapkan.`); return; }
    // Stok Sistem dihitung ulang dari Persediaan saat ini (sudah termasuk penyesuaian opname sebelumnya).
    const row = stokRows.find((r: any) => String(r.nama || '').toLowerCase() === String(v.barang || '').trim().toLowerCase());
    const stokSistemNow = row ? numOf(row.stok) : numOf(v.stokSistem);
    const fisikNow = numOf(v.stokFisik); const selisihNow = fisikNow - stokSistemNow; const hargaNow = numOf(v.hargaSatuan);
    setSaving(true); setError(''); setMsg(''); setApproveId(String(rec.id));
    try {
      await buatMutasiPenyesuaian({ tanggalOpname: String(v.tanggalOpname || todayISO), noBA: String(v.noBA || ''), barang: String(v.barang || ''), kode: String(v.kode || ''), satuan: String(v.satuan || ''), stokSistem: stokSistemNow, stokFisik: fisikNow, selisih: selisihNow, hargaSatuan: hargaNow, keterangan: String(v.keterangan || ''), opnameId: String(rec.id) });
      await apiLocal('records.replace', { collection: OPNAME_COLLECTION, id: rec.id, value: { ...v, status: 'Disetujui', stokSistem: stokSistemNow, stokBuku: stokSistemNow, selisih: selisihNow, nilaiSelisih: selisihNow * hargaNow, nilai: selisihNow * hargaNow, penyesuaianDiterapkan: true, penyesuaianTanggal: todayISO } });
      await load();
      setMsg('Penyesuaian Stok Opname diterapkan. Saldo Akhir Persediaan barang ini menjadi Stok Fisik.');
    } catch (e: any) {
      if (String(e?.message || '').includes('idempotency key reused')) {
        try { await apiLocal('records.replace', { collection: OPNAME_COLLECTION, id: rec.id, value: { ...v, status: 'Disetujui', penyesuaianDiterapkan: true, penyesuaianTanggal: todayISO } }); await load(); setMsg('Penyesuaian sudah pernah diterapkan. Status opname diperbarui menjadi Disetujui.'); }
        catch (e2: any) { setError(e2?.message || 'Gagal memperbarui status opname'); }
      } else setError(e?.message || 'Gagal menerapkan penyesuaian');
    } finally { setSaving(false); setApproveId(null); }
  };

  const opnameTampil = [...opname].sort((a: any, b: any) => String(b.value?.tanggalOpname || '').localeCompare(String(a.value?.tanggalOpname || '')) || String(b.created_at || '').localeCompare(String(a.created_at || '')));
  return <section>
    <h2 className="text-xl font-extrabold [overflow-wrap:anywhere]">Stok Opname</h2>
    <div className="card p-4 mt-4"><div className="text-center"><div className="text-[15px] font-extrabold uppercase [overflow-wrap:anywhere]">Stok Opname — Persediaan</div><div className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">{sppgNama}</div></div></div>
    {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
    {msg && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{msg}</p>}
    <p className="text-[13px] text-slate-600 mt-3 [overflow-wrap:anywhere]">Stok Sistem / Stok Buku tampil otomatis dari Persediaan dan tidak bisa diedit. Opname Draft belum mengubah Persediaan. Opname Disetujui dicatat sebagai penyesuaian (record mutasi baru di Persediaan, sumber Stok Opname) sehingga Saldo Akhir Persediaan menjadi Stok Fisik. Data lama tidak diubah dan tidak dihapus.</p>
    <div className="card p-4 mt-4"><h3 className="font-extrabold text-[14px]">Form Stok Opname</h3>
      <div className="grid sm:grid-cols-2 gap-4 mt-4">
        <div><label className="label">Tanggal Opname *</label><input type="date" className="input" value={draft.tanggalOpname} onChange={e => setField('tanggalOpname', e.target.value)} /></div>
        <div><label className="label">No Berita Acara *</label><input className="input" value={draft.noBA} onChange={e => setField('noBA', e.target.value)} placeholder="No Berita Acara" /></div>
        <div><label className="label">Barang *</label><select className="input" value={draft.barang} onChange={e => pilihBarang(e.target.value)}><option value="">— Pilih Barang dari Persediaan —</option>{stokRows.map((r: any) => <option key={String(r.nama || '').toLowerCase()} value={String(r.nama || '')}>{String(r.kode || '-') !== '-' ? `${String(r.kode)} — ` : ''}{String(r.nama || '')} ({String(r.satuan || '')})</option>)}</select></div>
        <div><label className="label">Stok Sistem / Stok Buku (otomatis, read-only)</label><input className="input bg-slate-50" readOnly value={barangTerpilih ? `${fmtQty(stokSistem)} ${String(barangTerpilih.satuan || '')}` : ''} placeholder="Pilih barang dulu" /></div>
        <div><label className="label">Stok Fisik (input manual) *</label><input className="input" inputMode="decimal" value={draft.stokFisik} onChange={e => setField('stokFisik', e.target.value.replace(/[^0-9.]/g, ''))} placeholder="0" /></div>
        <div><label className="label">Selisih = Stok Fisik − Stok Sistem (otomatis)</label><input className="input bg-slate-50" readOnly value={barangTerpilih ? `${fmtQty(selisih)} ${String(barangTerpilih.satuan || '')}` : ''} placeholder="Pilih barang dulu" /></div>
        <div><label className="label">Harga Satuan (Rp) *</label><input className="input" inputMode="numeric" value={draft.hargaSatuan} onChange={e => setField('hargaSatuan', e.target.value.replace(/[^0-9]/g, ''))} placeholder="0" /></div>
        <div><label className="label">Nilai Selisih = Selisih × Harga Satuan (otomatis)</label><input className="input bg-slate-50" readOnly value={barangTerpilih ? fmtRp(nilaiSelisih) : ''} placeholder="Pilih barang dulu" /></div>
        <div><label className="label">Keterangan</label><input className="input" value={draft.keterangan} onChange={e => setField('keterangan', e.target.value)} placeholder="Keterangan opname" /></div>
        <div><label className="label">Status *</label><select className="input" value={draft.status} onChange={e => setField('status', e.target.value)}><option value="Draft">Draft</option><option value="Disetujui">Disetujui</option></select></div>
      </div>
      {barangTerpilih && <p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Stok Sistem: {fmtQty(stokSistem)} {String(barangTerpilih.satuan || '')} • Stok Fisik: {fmtQty(stokFisik)} {String(barangTerpilih.satuan || '')} • Selisih: {fmtQty(selisih)} {String(barangTerpilih.satuan || '')} • Nilai Selisih: {fmtRp(nilaiSelisih)}</p>}
      {draft.tanggalOpname && isLocked(String(draft.tanggalOpname).slice(0, 7)) && <p className="text-[12px] font-bold text-amber-800 mt-3 [overflow-wrap:anywhere]">Periode {String(draft.tanggalOpname).slice(0, 7)} terkunci — tidak bisa tambah Stok Opname.</p>}
      {formError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{formError}</p>}
      <div className="flex flex-wrap gap-2 mt-4"><button type="button" className="btn btn-p" disabled={saving} onClick={simpan}>{saving ? 'Menyimpan…' : 'Simpan'}</button><button type="button" className="btn btn-w" onClick={() => { setDraft({ tanggalOpname: todayISO, noBA: '', barang: '', stokFisik: '', hargaSatuan: '', keterangan: '', status: 'Draft' }); setFormError(''); }}>Batal</button></div>
    </div>
    <div className="card mt-4 overflow-hidden"><div className="p-4"><h3 className="font-extrabold text-[15px]">Hasil Stok Opname</h3><p className="text-[12px] text-slate-500 mt-1">Penyesuaian dari opname Disetujui tercatat di Mutasi Persediaan (sumber Stok Opname). Opname Draft belum mengubah Persediaan.</p></div><div className="overflow-x-auto scroll-thin"><table className="w-full min-w-[1080px]"><thead><tr><th className="th">Tanggal Opname</th><th className="th">No Berita Acara</th><th className="th">Barang</th><th className="th text-right">Stok Sistem</th><th className="th text-right">Stok Fisik</th><th className="th text-right">Selisih</th><th className="th text-right">Harga Satuan</th><th className="th text-right">Nilai Selisih</th><th className="th">Keterangan</th><th className="th">Status</th><th className="th">Penyesuaian</th><th className="th">Aksi</th></tr></thead><tbody>{opnameTampil.map((r: any) => { const v = r.value || {}; const perluTerapkan = !v.penyesuaianDiterapkan && (String(v.status || '') === 'Draft' || String(v.status || '') === 'Disetujui'); return <tr key={r.id}><td className="td whitespace-nowrap">{fmtDDMMYYYY(String(v.tanggalOpname || v.tanggal || ''))}</td><td className="td [overflow-wrap:anywhere]">{String(v.noBA || v.noBeritaAcara || '-')}</td><td className="td [overflow-wrap:anywhere]">{String(v.barang || '-')}{v.kode ? ` • ${String(v.kode)}` : ''}<div className="text-[11px] text-slate-500">Satuan: {String(v.satuan || '-')}</div></td><td className="td num" style={{ textAlign: 'right' }}>{fmtQty(numOf(v.stokSistem ?? v.stokBuku))}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtQty(numOf(v.stokFisik))}</td><td className="td num font-bold" style={{ textAlign: 'right' }}>{fmtQty(numOf(v.selisih))}</td><td className="td num" style={{ textAlign: 'right' }}>{fmtRp(numOf(v.hargaSatuan ?? v.harga))}</td><td className="td num font-bold" style={{ textAlign: 'right' }}>{fmtRp(numOf(v.nilaiSelisih ?? v.nilai))}</td><td className="td [overflow-wrap:anywhere]">{String(v.keterangan || '-')}</td><td className="td"><span className="badge" style={{ background: String(v.status || '') === 'Disetujui' ? '#e6f4ec' : '#fef3c7', color: String(v.status || '') === 'Disetujui' ? '#0f6a4a' : '#b45309' }}>{String(v.status || 'Draft')}</span></td><td className="td">{v.penyesuaianDiterapkan ? 'Sudah diterapkan' : 'Belum diterapkan'}</td><td className="td whitespace-nowrap">{perluTerapkan ? <button type="button" className="btn btn-p !py-1.5 !px-2 !text-[11px]" disabled={saving} onClick={() => terapkan(r)}>{saving && approveId === String(r.id) ? 'Menerapkan…' : String(v.status || '') === 'Draft' ? 'Setujui & Sesuaikan Stok' : 'Terapkan Penyesuaian'}</button> : <span className="text-[11px] text-slate-500">—</span>}</td></tr>; })}{!loading && opnameTampil.length === 0 && <tr><td className="td" colSpan={12}>Belum ada Stok Opname.</td></tr>}{loading && <tr><td className="td" colSpan={12}>Memuat data…</td></tr>}</tbody></table></div></div>
  </section>;
}
