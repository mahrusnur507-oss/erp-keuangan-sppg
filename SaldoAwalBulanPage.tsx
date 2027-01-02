import React, { useEffect, useState } from 'react';
import { Eye, ArrowRight } from 'lucide-react';
import { fmtRp, todayISO, AnyRec } from './format';

export const SALDO_AWAL_BULAN_COLLECTION = 'sppg_saldo_awal_bulan';
const SALDO_AWAL_BULAN_NAMES = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
export const saldoAwalBulanLabel = (ym:string)=>{ const m=/^(\d{4})-(\d{2})$/.exec(String(ym||'')); if(!m) return String(ym||'-'); return `${SALDO_AWAL_BULAN_NAMES[Number(m[2])-1]||0} ${m[1]}`; };

export function SaldoAwalDashboardSummary({fetchAll,onLihat}:{fetchAll:(c:string)=>Promise<AnyRec[]>;onLihat:()=>void}){
  const [rec,setRec]=useState<any|null>(null);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{ let aktif=true; (async()=>{ try{ const recs=await fetchAll(SALDO_AWAL_BULAN_COLLECTION).catch(()=>[] as AnyRec[]); const bulan=todayISO.slice(0,7); const found=(recs||[]).find((r:any)=>String(r.value?.bulan||'')===bulan)||null; if(aktif) setRec(found); }catch{} finally{ if(aktif) setLoading(false); } })(); return ()=>{ aktif=false; }; },[]);
  const v=rec?.value||{};
  const bulan=todayISO.slice(0,7);
  return <div className="card p-4 mt-4"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="font-extrabold text-[14px]">Saldo Awal {saldoAwalBulanLabel(bulan)}</h2><p className="text-[11px] text-slate-500">Ringkasan — bukan Dana Masuk, bukan pendapatan</p></div><button type="button" className="btn btn-w !py-2" onClick={onLihat}>Lihat Riwayat <ArrowRight size={14}/></button></div>{loading?<p className="text-[12px] text-slate-500 mt-3">Memuat…</p>: rec? <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-3 text-[12.5px]">{[['Saldo Awal Kas Bank (Saldo VA)',fmtRp(Number(v.saldoAwalKasBank)||0)],['Saldo Awal Kas Kecil',fmtRp(Number(v.saldoAwalKasKecil)||0)],['Total Saldo Awal Kas',fmtRp(Number(v.totalSaldoAwalKas)||0)],['Dana Awal / Ekuitas Awal',fmtRp(Number(v.danaAwal)||0)]].map(([k,val]:any)=><div key={k} className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">{k}</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{val}</div></div>)}</div> : <p className="text-[12px] text-slate-500 mt-3">Saldo Awal bulan ini belum diisi.</p>}</div>;
}

export default function SaldoAwalBulanPage({fetchAll,api}:{fetchAll:(c:string)=>Promise<AnyRec[]>;api:(a:string,args:any)=>Promise<any>}){
  const [bulan,setBulan]=useState(()=>todayISO.slice(0,7));
  const [records,setRecords]=useState<AnyRec[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [msg,setMsg]=useState('');
  const [kasBank,setKasBank]=useState('');
  const [kasKecil,setKasKecil]=useState('');
  const [persediaan,setPersediaan]=useState('');
  const [hutang,setHutang]=useState('');
  const [saldoKoran,setSaldoKoran]=useState('');
  const [keterangan,setKeterangan]=useState('');
  const [editId,setEditId]=useState<string|null>(null);
  const [formOpen,setFormOpen]=useState(false);
  const [saving,setSaving]=useState(false);
  const load=async()=>{ setLoading(true); setError(''); try{ const recs=await fetchAll(SALDO_AWAL_BULAN_COLLECTION).catch(()=>[] as AnyRec[]); setRecords(recs); }catch(e:any){ setError(e?.message||'Gagal memuat Saldo Awal'); } finally{ setLoading(false); } };
  useEffect(()=>{ load(); },[]);
  useEffect(()=>{ let aktif=true; (async()=>{ try{ const targetTanggal='28/12/2026'; const targetVersi='Saldo Awal jadi mode lihat + riwayat, form hanya buka via tombol'; const targetPerubahan='Saldo Awal Tiap Bulan jadi mode lihat + riwayat, form hanya buka via tombol Tambah/Ubah. Dashboard hanya kartu ringkasan + Lihat Riwayat. Tanpa ubah rumus, jurnal, laporan, dan data lama.'; const targetPeminta='Pengawas Keuangan'; const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi']; for(const coll of candidates){ try{ const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]); const dup=(existing||[]).some((r:any)=>{ const vv=r.value||{}; return String(vv.tanggal||vv.tanggalVersi||'').slice(0,10)==='2026-12-28' && String(vv.versi||vv.namaVersi||'')===targetVersi; }); if(dup) return; if(existing.length>0){ try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-saldo-awal-mode-lihat-2026-12-28'}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; } } }catch{} } try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-saldo-awal-mode-lihat-2026-12-28'}); }catch{} }catch{} })(); return ()=>{ aktif=false; }; },[]);
  const existing=records.find((r:any)=>String(r.value?.bulan||'')===bulan);
  useEffect(()=>{ if(existing){ setEditId(String(existing.id)); setKasBank(String(existing.value?.saldoAwalKasBank??'')); setKasKecil(String(existing.value?.saldoAwalKasKecil??'')); setPersediaan(existing.value?.saldoAwalPersediaan!=null?String(existing.value?.saldoAwalPersediaan):''); setHutang(existing.value?.hutangAwal!=null?String(existing.value?.hutangAwal):''); setSaldoKoran(existing.value?.saldoRekeningKoran!=null?String(existing.value?.saldoRekeningKoran):''); setKeterangan(String(existing.value?.keterangan||'')); } else { setEditId(null); setKasBank(''); setKasKecil(''); setPersediaan(''); setHutang(''); setSaldoKoran(''); setKeterangan(''); } setMsg(''); },[bulan, existing?.id]);
  const rpInput=(v:string)=> v===''?'':(Number(v)||0).toLocaleString('id-ID');
  const setDigits=(fn:(s:string)=>void)=>(e:any)=>fn(e.target.value.replace(/[^0-9]/g,''));
  const nKasBank=Number(kasBank)||0; const nKasKecil=Number(kasKecil)||0; const nPersediaan=Number(persediaan)||0; const nHutang=Number(hutang)||0;
  const totalKas=nKasBank+nKasKecil;
  const danaAwal=totalKas+nPersediaan-nHutang;
  const koranNum=saldoKoran==='' ? null : (Number(saldoKoran)||0);
  const selisihKoran=koranNum==null ? 0 : (totalKas-koranNum);
  const save=async()=>{
    if(saving) return;
    if(!/^\d{4}-\d{2}$/.test(bulan)){ setError('Pilih Bulan yang valid.'); return; }
    if(kasBank===''||kasKecil===''){ setError('Saldo Awal Kas Bank dan Saldo Awal Kas Kecil wajib diisi (isi 0 bila tidak ada).'); return; }
    if(selisihKoran!==0 && !keterangan.trim()){ setError('Keterangan wajib diisi karena ada selisih dengan rekening koran.'); return; }
    setError(''); setMsg(''); setSaving(true);
    try{
      const value={bulan,periode:saldoAwalBulanLabel(bulan),tanggal:`${bulan}-01`,saldoAwalKasBank:nKasBank,saldoAwalKasKecil:nKasKecil,totalSaldoAwalKas:totalKas,saldoAwalPersediaan:nPersediaan,hutangAwal:nHutang,danaAwal,saldoRekeningKoran:koranNum,selisihRekeningKoran:selisihKoran,keterangan:keterangan.trim(),jenis:'Saldo Awal Bulan',sumber:'Saldo pembuka Neraca',bukanDanaMasuk:true,bukanPendapatan:true,bukanTransaksi:true};
      if(editId) await api('records.replace',{collection:SALDO_AWAL_BULAN_COLLECTION,id:editId,value});
      else await api('records.create',{collection:SALDO_AWAL_BULAN_COLLECTION,value,idempotency_key:`saldo-awal-bulan-${bulan}`});
      await load();
      setFormOpen(false);
      setMsg(`Saldo Awal ${saldoAwalBulanLabel(bulan)} tersimpan. Saldo ini bukan Dana Masuk dan tidak menambah pendapatan.`);
    }catch(e:any){ setError(e?.message||'Gagal menyimpan Saldo Awal'); }
    finally{ setSaving(false); }
  };
  const sorted=[...records].sort((a:any,b:any)=>String(b.value?.bulan||'').localeCompare(String(a.value?.bulan||'')));
  const muatRiwayat=(r:any)=>{ const v=r.value||{}; setBulan(String(v.bulan||bulan)); setEditId(String(r.id)); setKasBank(String(v.saldoAwalKasBank??'')); setKasKecil(String(v.saldoAwalKasKecil??'')); setPersediaan(v.saldoAwalPersediaan!=null?String(v.saldoAwalPersediaan):''); setHutang(v.hutangAwal!=null?String(v.hutangAwal):''); setSaldoKoran(v.saldoRekeningKoran!=null?String(v.saldoRekeningKoran):''); setKeterangan(String(v.keterangan||'')); setFormOpen(true); };
  return <section>
    <h2 className="text-xl font-extrabold [overflow-wrap:anywhere]">Saldo Awal Tiap Bulan</h2>
    <p className="text-[12px] text-slate-500 mt-2 leading-relaxed">Saldo pembuka Neraca untuk awal bulan. Saldo Awal bukan Dana Masuk, bukan pendapatan, dan bukan transaksi — tidak membuat Jurnal Umum, tidak masuk Laporan 2 Mingguan sebagai penerimaan, dan tidak mengubah Total Penerimaan.</p>
    {error && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{error}</p>}
    {msg && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{msg}</p>}
    <div className="card p-4 mt-4"><div className="grid sm:grid-cols-2 gap-4 items-end"><div><label className="label">Pilih Bulan *</label><input type="month" className="input" value={bulan} onChange={e=>setBulan(e.target.value)} /></div><div className="flex flex-wrap gap-2"><button type="button" className="btn btn-p" onClick={()=>setFormOpen(true)}>{existing?'Ubah Saldo Awal':'Tambah Saldo Awal'}</button></div></div>
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-4 text-[12.5px]">{[['Saldo Awal Kas Bank (Saldo VA)',fmtRp(Number(existing?.value?.saldoAwalKasBank)||0)],['Saldo Awal Kas Kecil',fmtRp(Number(existing?.value?.saldoAwalKasKecil)||0)],['Total Saldo Awal Kas',fmtRp(Number(existing?.value?.totalSaldoAwalKas)||0)],['Saldo Awal Persediaan',fmtRp(Number(existing?.value?.saldoAwalPersediaan)||0)],['Hutang Awal',fmtRp(Number(existing?.value?.hutangAwal)||0)],['Dana Awal / Ekuitas Awal',fmtRp(Number(existing?.value?.danaAwal)||0)],['Saldo Kas menurut Rekening Koran',existing?.value?.saldoRekeningKoran!=null?fmtRp(Number(existing.value.saldoRekeningKoran)||0):'-'],['Selisih dengan Rekening Koran',fmtRp(Number(existing?.value?.selisihRekeningKoran)||0)]].map(([k,val]:any)=><div key={k} className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">{k}</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{val}</div></div>)}</div>
    {!existing && !loading && <p className="text-[12px] text-slate-500 mt-3">Saldo Awal {saldoAwalBulanLabel(bulan)} belum diisi.</p>}
    </div>
    {formOpen && <div className="card p-4 mt-4"><div className="grid sm:grid-cols-2 gap-4">
      <div><label className="label">Pilih Bulan *</label><input type="month" className="input" value={bulan} onChange={e=>setBulan(e.target.value)} /></div>
      <div><label className="label">Saldo Awal Kas Bank (Saldo VA) *</label><input className="input" inputMode="numeric" value={rpInput(kasBank)} onChange={setDigits(setKasBank)} placeholder="0" /></div>
      <div><label className="label">Saldo Awal Kas Kecil (Petty Cash) *</label><input className="input" inputMode="numeric" value={rpInput(kasKecil)} onChange={setDigits(setKasKecil)} placeholder="0" /></div>
      <div><label className="label">Total Saldo Awal Kas (otomatis)</label><input className="input" readOnly value={fmtRp(totalKas)} /><div className="text-[11px] text-slate-500 mt-1">Kas Bank + Kas Kecil</div></div>
      <div><label className="label">Saldo Awal Persediaan (opsional)</label><input className="input" inputMode="numeric" value={rpInput(persediaan)} onChange={setDigits(setPersediaan)} placeholder="0" /></div>
      <div><label className="label">Hutang Awal / Kewajiban Awal (opsional)</label><input className="input" inputMode="numeric" value={rpInput(hutang)} onChange={setDigits(setHutang)} placeholder="0" /></div>
      <div><label className="label">Dana Awal / Ekuitas Awal (otomatis)</label><input className="input" readOnly value={fmtRp(danaAwal)} /><div className="text-[11px] text-slate-500 mt-1">Total Saldo Awal Kas + Persediaan − Hutang Awal</div></div>
      <div><label className="label">Saldo Kas menurut Rekening Koran (opsional)</label><input className="input" inputMode="numeric" value={rpInput(saldoKoran)} onChange={setDigits(setSaldoKoran)} placeholder="0" /></div>
      <div><label className="label">Selisih dengan Rekening Koran (otomatis)</label><input className="input" readOnly value={fmtRp(selisihKoran)} /><div className="text-[11px] text-slate-500 mt-1">Total Saldo Awal Kas − Rekening Koran</div></div>
      <div className="sm:col-span-2"><label className="label">Keterangan {selisihKoran!==0?'*':''}</label><textarea className="input" value={keterangan} onChange={e=>setKeterangan(e.target.value)} placeholder={selisihKoran!==0?'Wajib diisi karena ada selisih dengan rekening koran.':'Keterangan'} /></div>
    </div>
    {selisihKoran!==0 && <p className="text-[12px] font-bold text-amber-800 mt-3 [overflow-wrap:anywhere]">Ada selisih dengan rekening koran — keterangan wajib diisi.</p>}
    <div className="flex flex-wrap gap-2 mt-4"><button type="button" className="btn btn-p" disabled={saving||loading} onClick={save}>{saving?'Menyimpan…':'Simpan Saldo Awal'}</button><button type="button" className="btn btn-w" onClick={()=>{ setFormOpen(false); setError(''); }}>Batal</button></div></div>}
    <div className="card mt-4 overflow-hidden"><div className="p-4"><h3 className="font-extrabold text-[14px]">Riwayat Saldo Awal per Bulan</h3></div><div className="overflow-x-auto scroll-thin"><table className="w-full min-w-[1080px]"><thead><tr><th className="th">Bulan</th><th className="th">Kas Bank (Saldo VA)</th><th className="th">Kas Kecil</th><th className="th">Total Saldo Awal Kas</th><th className="th">Persediaan</th><th className="th">Hutang Awal</th><th className="th">Dana Awal / Ekuitas Awal</th><th className="th">Saldo Koran</th><th className="th">Selisih Koran</th><th className="th">Keterangan</th><th className="th">Aksi</th></tr></thead><tbody>{sorted.map((r:any)=>{ const v=r.value||{}; return <tr key={r.id}><td className="td font-bold whitespace-nowrap">{saldoAwalBulanLabel(String(v.bulan||''))}</td><td className="td num">{fmtRp(Number(v.saldoAwalKasBank)||0)}</td><td className="td num">{fmtRp(Number(v.saldoAwalKasKecil)||0)}</td><td className="td num font-bold">{fmtRp(Number(v.totalSaldoAwalKas)||0)}</td><td className="td num">{fmtRp(Number(v.saldoAwalPersediaan)||0)}</td><td className="td num">{fmtRp(Number(v.hutangAwal)||0)}</td><td className="td num font-bold">{fmtRp(Number(v.danaAwal)||0)}</td><td className="td num">{v.saldoRekeningKoran!=null?fmtRp(Number(v.saldoRekeningKoran)||0):'-'}</td><td className="td num">{fmtRp(Number(v.selisihRekeningKoran)||0)}</td><td className="td [overflow-wrap:anywhere]">{String(v.keterangan||'-')}</td><td className="td whitespace-nowrap"><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={()=>muatRiwayat(r)}><Eye size={13}/> Muat</button></td></tr>; })}{!loading && sorted.length===0 && <tr><td className="td" colSpan={11}>Belum ada Saldo Awal yang tersimpan.</td></tr>}{loading && <tr><td className="td" colSpan={11}>Memuat data…</td></tr>}</tbody></table></div></div>
  </section>;
}
