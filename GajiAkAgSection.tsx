import React, { useEffect, useRef } from 'react';
import { X, Download } from 'lucide-react';
import GajiAkAgList from './GajiAkAgList';
import GajiAkAgForm from './GajiAkAgForm';

// Refactor: section Gaji Pengawas AK dan AG dipindah dari App.tsx ke modul ini.
// Tampilan, rumus, dan perilaku identik. Semua state/logika tetap di App.tsx,
// modul ini hanya merender JSX section yang sama via props.
// Split: daftar (ringkasan+filter+tabel) -> GajiAkAgList.tsx,
//        form Tambah/Ubah -> GajiAkAgForm.tsx. Dokumen tetap di sini.
export default function GajiAkAgSection({ p }: { p: any }) {
  const {
    fmtDate,
    setAkagFormOpen, setAkagEditId, setAkagError, akagDraft,
    akagFormOpen, akagEditId,
    akagTotalOf,
    akagDoc, gajiAkAg, akagDocInfo, settings, KopBgn,
    akagExportPdf, akagExportDocx, akagExportXlsx, setAkagDoc,
  } = p;
  const akagBiayaAdminDraft = Math.max(0, Number(akagDraft?.biayaAdmin) || 0);
  const akagDiterimaDraft = akagTotalOf(akagDraft);
  const akagTotalKeluarDraft = akagDiterimaDraft + akagBiayaAdminDraft;
  // Perbaikan Jabatan saat Ubah: Jabatan harus mengikuti data tersimpan,
  // bukan default ke opsi pertama. Nama dicek lebih dulu karena Nama
  // Penerima ("Pengawas Gizi" / "Pengawas Keuangan") adalah penentu orangnya;
  // bila Nama tidak menyebut keduanya, baru Jabatan tersimpan yang dipakai.
  const akagNorm = (s: any) => String(s || '').toLowerCase();
  const akagJabatanDariTeks = (teks: string) => {
    const t = akagNorm(teks);
    if (t.includes('gizi') || /(^|[^a-z])ag([^a-z]|$)/.test(t)) return 'AG - Pengawas Gizi';
    if (t.includes('keuangan') || /(^|[^a-z])ak([^a-z]|$)/.test(t)) return 'AK - Pengawas Keuangan';
    return null;
  };
  const akagJabatanTersimpan = (d: any) => akagJabatanDariTeks(String(d?.nama || '')) || akagJabatanDariTeks(String(d?.jabatan || ''));
  const akagDraftRef = useRef(akagDraft);
  akagDraftRef.current = akagDraft;
  const akagKoreksiEditIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!akagFormOpen || !akagEditId) return;
    if (akagKoreksiEditIdRef.current === String(akagEditId)) return;
    akagKoreksiEditIdRef.current = String(akagEditId);
    const d = akagDraftRef.current;
    const benar = akagJabatanTersimpan(d);
    if (benar && benar !== String(d?.jabatan || '')) {
      // Hanya Jabatan yang dikoreksi; Nama dan Keterangan tidak disentuh.
      p.setAkagDraft({ ...d, jabatan: benar });
    }
  }, [akagFormOpen, akagEditId]);
  useEffect(() => { if (!akagFormOpen) akagKoreksiEditIdRef.current = null; }, [akagFormOpen]);
  return <section>
    <div><div><h2 className="text-xl font-extrabold">Gaji Pengawas AK dan AG</h2><p className="text-[13px] text-slate-500 mt-1">Gaji bulanan tetap. Bukan insentif per PM. Sumber dana: Top-up VA Gaji Pengawas (Di Luar Pagu Operasional Rp 3.000/PM). Dasar: SE 26/2026.</p></div></div>
    <GajiAkAgList p={p} />
    <GajiAkAgForm p={{ ...p, akagBiayaAdminDraft, akagDiterimaDraft, akagTotalKeluarDraft }} />
    {akagDoc && (()=>{
      const rec=gajiAkAg.find((x:any)=>x.id===akagDoc.id); if(!rec) return null;
      const info=akagDocInfo(rec,akagDoc.kind); const v=rec.value||{};
      const nomor=info.nomor; const title=info.title;
      return <div className="fixed inset-0 z-[80] overflow-y-auto pt-[max(1rem,var(--safe-area-inset-top))] pb-6 bg-black/50"><div className="min-h-full flex items-center justify-center p-4"><div className="w-full max-w-[800px]"><div className="doc-paper rounded-2xl"><KopBgn sppg={settings.sppg}/><div style={{textAlign:'center'}}><div style={{fontSize:16,fontWeight:800}}>{title}</div><div style={{fontSize:13,marginTop:4}}>Nomor: {nomor}</div><div style={{fontSize:13}}>No. Bukti: {String(v.noBukti||'-')}</div></div>
      <>{info.paras.map((para:string,i:number)=><p key={i} style={{textAlign:'justify',fontSize:13,marginTop:i===0?14:0}}>{para}</p>)}<table style={{width:'100%',borderCollapse:'collapse',marginTop:12}}><tbody>{info.rows.map((r:any)=><tr key={r.label}><td style={{border:'1px solid #000',padding:'6px 8px',fontWeight:700,width:170}}>{r.label}</td><td style={{border:'1px solid #000',padding:'6px 8px'}}>{r.value}</td></tr>)}</tbody></table></>
      {String(v.keterangan||'').trim() && <p style={{fontSize:13}}>Keterangan: <span style={{overflowWrap:'anywhere'}}>{String(v.keterangan)}</span></p>}
      <p style={{textAlign:'right',fontSize:13,marginTop:14}}>Dibuat di Sidoarjo, {fmtDate(String(v.tanggalBayar||''))}</p>
      <div style={{display:'flex',justifyContent:'space-between',marginTop:18,gap:16}}>{info.sigs.map((s:any)=><div key={s.role} style={{textAlign:'center',flex:1}}>{s.role}{s.role==='Penerima' && <div style={{border:'1px dashed #000',display:'inline-block',padding:'10px 14px',margin:'8px 0',fontSize:11}}>Materai<br/>Rp 10.000</div>}<br/><br/>_________________<br/><b>{s.name}</b><br/>{s.sub}</div>)}</div>
      <div className="flex flex-wrap gap-2 mt-5"><button className="btn btn-p" onClick={()=>akagExportPdf(rec,akagDoc.kind)}><Download size={15}/> Unduh PDF</button><button className="btn btn-w" onClick={()=>akagExportDocx(rec,akagDoc.kind)}><Download size={15}/> Unduh Word (.docx)</button><button className="btn btn-w" onClick={()=>akagExportXlsx(rec,akagDoc.kind)}><Download size={15}/> Unduh Excel (.xlsx)</button><button className="btn btn-w" onClick={()=>setAkagDoc(null)}><X size={16}/> Tutup</button></div></div></div></div></div>;
    })()}
  </section>;
}
