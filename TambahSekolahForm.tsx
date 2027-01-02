import React from 'react';
import { Check } from 'lucide-react';

// Form "+ Tambah Sekolah" Data Harian PM — tersembunyi sampai tombol diklik.
// Simpan: tambah 1 baris ke bulkRows (Total = Kecil + Besar, ikut total).
// Batal: tutup tanpa menyimpan.
export default function TambahSekolahForm(props: { draft: any; error: string; jenjangOptions: string[]; onChange: (d: any) => void; onAddRow: (r: any) => void; onClose: () => void }) {
  const { draft, error, jenjangOptions, onChange, onAddRow, onClose } = props;
  const simpan = () => {
    const nama = String(draft.sekolah || '').trim();
    if (!nama) { onChange({ ...draft, sekolah: '' }); return; }
    // Realisasi kosong tetap kosong (''), bukan preset 0. Total dihitung dari
    // nilai terisi saja; Number('') = 0 di agregasi laporan, jadi total PM laporan tetap benar.
    const kecilKosong = draft.kecil === '' || draft.kecil == null;
    const besarKosong = draft.besar === '' || draft.besar == null;
    onAddRow({ key: 'tambah-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), recordId: null, sekolah: nama, jenjang: draft.jenjang, ditetapkanKecil: Math.max(0, Number(draft.ditetapkan) || 0), ditetapkanBesar: 0, kecil: kecilKosong ? '' : Math.max(0, Number(draft.kecil) || 0), besar: besarKosong ? '' : Math.max(0, Number(draft.besar) || 0), jenis: 'Reguler', menu: '', keterangan: '', ujiKpm: 0, ujiKpmKecil: 0, ujiKpmBesar: 0, kpmRecordId: null, isExtra: true });
    onChange({ sekolah: '', jenjang: 'SD Kelas 1-3', ditetapkan: 0, kecil: '', besar: '' });
    onClose();
  };
  return <div className="card p-3 mt-3"><div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 items-end"><div className="col-span-2"><label className="label">Nama Sekolah *</label><input className="input" placeholder="Nama Sekolah…" value={draft.sekolah} onChange={e => onChange({ ...draft, sekolah: e.target.value })}/></div><div><label className="label">Jenjang / Kategori</label><select className="input" value={draft.jenjang} onChange={e => onChange({ ...draft, jenjang: e.target.value })}>{jenjangOptions.map((j: string) => <option key={j}>{j}</option>)}</select></div><div><label className="label">PM Ditetapkan</label><input type="number" min={0} className="input" value={draft.ditetapkan} onChange={e => onChange({ ...draft, ditetapkan: Number(e.target.value) })}/></div><div><label className="label">PM Kecil Realisasi</label><input type="number" min={0} className="input" value={draft.kecil === 0 ? '' : draft.kecil} onChange={e => onChange({ ...draft, kecil: e.target.value === '' ? '' : Number(e.target.value) })}/></div><div><label className="label">PM Besar Realisasi</label><input type="number" min={0} className="input" value={draft.besar === 0 ? '' : draft.besar} onChange={e => onChange({ ...draft, besar: e.target.value === '' ? '' : Number(e.target.value) })}/></div></div>{error && <p className="text-[13px] font-bold text-red-600 mt-2 [overflow-wrap:anywhere]">{error}</p>}<div className="flex flex-wrap gap-2 mt-3"><button type="button" className="btn btn-p" onClick={simpan}><Check size={15}/> Simpan</button><button type="button" className="btn btn-w" onClick={() => { onChange({ sekolah: '', jenjang: 'SD Kelas 1-3', ditetapkan: 0, kecil: '', besar: '' }); onClose(); }}>Batal</button></div></div>;
}
