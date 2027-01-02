import React from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';

// Refactor: daftar + ringkasan Gaji AK/AG dipindah dari GajiAkAgSection.tsx.
// Tampilan, rumus, dan perilaku identik. Hanya render via props.
export default function GajiAkAgList({ p }: { p: any }) {
  const {
    akagSummary, akagPeriodeLabel, akagBulan, setAkagBulan, akagBulanOptions,
    akagCari, setAkagCari, akagJabatanFilter, setAkagJabatanFilter, akagOpenForm,
    akagRows, akagJabatanLabel, akagTotalOf, fmtDate, fmtRp, StatusBadge,
    setAkagDoc, akagStartEdit, setConfirmDelete,
  } = p;
  return <>
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-4">
      <div className="card p-4"><div className="kpi-label">Total Gaji Bulan Ini</div><div className="text-[20px] font-extrabold mt-1 num">{fmtRp(akagSummary.total)}</div><div className="text-[12px] text-slate-500 mt-1">{akagPeriodeLabel(akagBulan)}</div></div>
      <div className="card p-4"><div className="kpi-label">Total AK</div><div className="text-[20px] font-extrabold mt-1 num">{fmtRp(akagSummary.totalAK)}</div><div className="text-[12px] text-slate-500 mt-1">AK - Pengawas Keuangan</div></div>
      <div className="card p-4"><div className="kpi-label">Total AG</div><div className="text-[20px] font-extrabold mt-1 num">{fmtRp(akagSummary.totalAG)}</div><div className="text-[12px] text-slate-500 mt-1">AG - Pengawas Gizi</div></div>
      <div className="card p-4"><div className="kpi-label">Jumlah Orang</div><div className="text-[20px] font-extrabold mt-1 num">{akagSummary.orang} orang</div><div className="text-[12px] text-slate-500 mt-1">Lunas {akagSummary.lunas} • Belum Lunas {akagSummary.belum}</div></div>
    </div>
    <div className="card p-4 mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
      <div><label className="label">Bulan</label><select className="input" value={akagBulan} onChange={e=>setAkagBulan(e.target.value)}>{akagBulanOptions.map((ym:string)=><option key={ym} value={ym}>{akagPeriodeLabel(ym)}</option>)}</select></div>
      <div><label className="label">Cari Nama</label><input className="input" placeholder="Cari nama penerima…" value={akagCari} onChange={e=>setAkagCari(e.target.value)}/></div>
      <div><label className="label">Jabatan</label><select className="input" value={akagJabatanFilter} onChange={e=>setAkagJabatanFilter(e.target.value)}><option value="Semua">Semua</option><option value="AK">AK</option><option value="AG">AG</option></select></div>
      <div><button className="btn btn-p w-full" onClick={akagOpenForm}><Plus size={16}/> Tambah Gaji</button></div>
    </div>
    <div className="card mt-4 overflow-hidden"><div className="overflow-x-auto scroll-thin"><table className="w-full min-w-[1180px]"><thead><tr><th className="th">No. Bukti</th><th className="th">Nama</th><th className="th">Jabatan</th><th className="th">Periode (Bulan)</th><th className="th">Tanggal Bayar</th><th className="th text-right">Nominal Gaji</th><th className="th text-right">Potongan</th><th className="th text-right">Biaya Admin</th><th className="th text-right">Total Diterima</th><th className="th">Status</th><th className="th">Dokumen</th><th className="th">Aksi</th></tr></thead><tbody>{akagRows.map((r:any)=>{ const v=r.value||{}; return <tr key={r.id}><td className="td font-bold whitespace-nowrap [overflow-wrap:anywhere]">{String(v.noBukti||'-')}</td><td className="td font-bold [overflow-wrap:anywhere]">{String(v.nama||'-')}</td><td className="td whitespace-nowrap">{akagJabatanLabel(v)}</td><td className="td whitespace-nowrap">{akagPeriodeLabel(String(v.periode||''))}</td><td className="td whitespace-nowrap">{v.tanggalBayar?fmtDate(v.tanggalBayar):'-'}</td><td className="td text-right num">{fmtRp(Number(v.nominal)||0)}</td><td className="td text-right num">{fmtRp(Number(v.potongan)||0)}</td><td className="td text-right num">{fmtRp(Number(v.biayaAdmin)||Number(v.biaya)||Number(v.biaya_admin)||0)}</td><td className="td text-right font-bold num">{fmtRp(akagTotalOf(v))}</td><td className="td"><StatusBadge s={String(v.status||'Belum Lunas')}/></td><td className="td"><div className="flex flex-wrap gap-1"><button className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={()=>setAkagDoc({id:r.id,kind:'BA'})}>BA</button><button className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={()=>setAkagDoc({id:r.id,kind:'SPTM'})}>SPTM</button><button className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={()=>setAkagDoc({id:r.id,kind:'Kwitansi'})}>Kwitansi</button></div></td><td className="td"><div className="flex flex-wrap gap-1"><button className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={()=>akagStartEdit(r)}><Pencil size={13}/> Edit</button><button className="btn btn-w !py-1.5 !px-2 !text-[11px] !text-red-600" onClick={()=>setConfirmDelete({coll:'sppg_gaji_ak_ag',id:r.id,label:'Gaji Pengawas AK dan AG — '+(String(v.nama||'-'))})}><Trash2 size={13}/> Hapus</button></div></td></tr>; })}{akagRows.length===0 && <tr><td className="td" colSpan={12}>Belum ada data gaji AK &amp; AG.</td></tr>}</tbody></table></div></div>
  </>;
}
