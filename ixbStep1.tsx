import React from 'react';
import { fmtRp, fmtDate } from './format';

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

export async function ensureRiwayatVersiStep1Ixb(){
  try{
    const targetTanggal='28/12/2026'; const targetVersi='Step 1 IX.b ubah tampilan sesuai Lampiran IX.b TA 2026';
    const targetPerubahan='Step 1 IX.b ubah tampilan sesuai Lampiran IX.b TA 2026 (header, identitas, Rincian Keuangan Bahan Baku + Operasional, Keterangan, blok tanda tangan). Hanya tampilan dan agregasi IX.b, tanpa ubah data, jurnal, kunci periode, atau tanda tangan online.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAllLocal(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await apiLocal('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step1-ixb-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await apiLocal('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step1-ixb-2026-12-28`}); }catch{}
  }catch{}
}

export async function ensureRiwayatVersiStep2Ixb(){
  try{
    const targetTanggal='28/12/2026'; const targetVersi='Step 2 IX.b Dana Pemasukan Total = Saldo Awal + Dana Masuk selama periode, dan Keterangan diubah jadi tabel';
    const targetPerubahan='Step 2 IX.b Dana Pemasukan Total = Saldo Awal + Dana Masuk selama periode, dan Keterangan diubah jadi tabel, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAllLocal(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await apiLocal('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step2-ixb-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await apiLocal('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step2-ixb-2026-12-28`}); }catch{}
  }catch{}
}

export async function ensureRiwayatVersiStep3Ixb(){
  try{
    const targetTanggal='28/12/2026'; const targetVersi='Step 3 IX.b tambah Realisasi Insentif di Rincian Keuangan dan di tabel Keterangan';
    const targetPerubahan='Step 3 IX.b tambah Realisasi Insentif di Rincian Keuangan dan di tabel Keterangan, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAllLocal(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await apiLocal('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step3-ixb-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await apiLocal('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step3-ixb-2026-12-28`}); }catch{}
  }catch{}
}

export async function ensureRiwayatVersiStep4Ixb(){
  try{
    const targetTanggal='28/12/2026'; const targetVersi='Step 4 IX.b tambah Gaji Pengawas Keuangan dan Gaji Pengawas Gizi di Rincian Keuangan dan di tabel Keterangan';
    const targetPerubahan='Step 4 IX.b tambah Gaji Pengawas Keuangan dan Gaji Pengawas Gizi di Rincian Keuangan dan di tabel Keterangan, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAllLocal(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await apiLocal('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step4-ixb-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await apiLocal('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step4-ixb-2026-12-28`}); }catch{}
  }catch{}
}

export async function ensureRiwayatVersiStep5Ixb(){
  try{
    const targetTanggal='28/12/2026'; const targetVersi='Step 5 IX.b Keterangan diubah jadi jumlah total saja per kategori, seluruh komponen pengeluaran dilaporkan per kategori';
    const targetPerubahan='Step 5 IX.b Keterangan diubah jadi jumlah total saja per kategori, seluruh komponen pengeluaran dilaporkan per kategori, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAllLocal(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await apiLocal('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step5-ixb-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await apiLocal('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step5-ixb-2026-12-28`}); }catch{}
  }catch{}
}

export function ixbExportRows(rowsOut:any[], detailBahan:any[], detailOps:any[], detailInsentif:any[], detailGajiKeuangan:any[], detailGajiGizi:any[], noRekening:string, sisa:number){
  const totalBahan=(detailBahan||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalOps=(detailOps||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalInsentif=(detailInsentif||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalGajiKeuangan=(detailGajiKeuangan||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalGajiGizi=(detailGajiGizi||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalPengeluaran=totalBahan+totalOps+totalInsentif+totalGajiKeuangan+totalGajiGizi;
  return [...rowsOut,['',''],['b. Keterangan','',''],['Dana yang telah digunakan sesuai dengan kebutuhan kegiatan yang telah direncanakan dengan rincian sebagai berikut:','',''],['No','Komponen / Kategori Pengeluaran','Jumlah (Rp)'],['1','Bahan Baku',fmtRp(totalBahan)],['2','Operasional',fmtRp(totalOps)],['3','Insentif',fmtRp(totalInsentif)],['4','Gaji Pengawas Keuangan',fmtRp(totalGajiKeuangan)],['5','Gaji Pengawas Gizi',fmtRp(totalGajiGizi)],['','Total Pengeluaran',fmtRp(totalPengeluaran)],[`No. Rekening / Virtual Account: ${String(noRekening||'').trim()||''}`,'',''],[`Sisa dana sebesar ${fmtRp(sisa)} akan dialihkan ke periode selanjutnya. Pengalihan sisa dana ini bertujuan untuk mendukung kegiatan yang telah direncanakan pada periode selanjutnya.`,'','']];
}

export function IxbHeader(props:{kop:any; docNo:string; awal:string; akhir:string; fmtDD:(s:string)=>string; nama:string; jabatan:string; sppg:string; idSppg:string; kecamatan:string; kabKota:string; provinsi:string}){
  const p=props;
  return <div className="card p-4 mt-4">{p.kop}<div className="text-center"><div className="text-[15px] font-extrabold uppercase [overflow-wrap:anywhere]">Lampiran IX. b Laporan 2 (Dua) Mingguan Penggunaan Dana Program MBG TA 2026</div><div className="text-[13px] mt-2 [overflow-wrap:anywhere]">Nomor: {p.docNo}</div><div className="text-[13px] mt-1 [overflow-wrap:anywhere]">Periode {p.awal?p.fmtDD(p.awal):'__/__/____'} s.d. {p.akhir?p.fmtDD(p.akhir):'__/__/____'}</div></div><div className="text-left mt-4 text-[13px] space-y-1 [overflow-wrap:anywhere]"><p className="font-bold">Yang bertandatangan di bawah :</p><p>Nama : {p.nama}</p><p>Jabatan : {p.jabatan}</p><p>pihak penerima Bantuan Pemerintah : {p.sppg}</p><p>SPPG : {p.sppg}</p><p>ID SPPG : {p.idSppg}</p><p>Kecamatan : {p.kecamatan}</p><p>Kab/Kota : {p.kabKota}</p><p>Provinsi : {p.provinsi}</p></div></div>;
}

export function IxbKeterangan(props:{detailBahan:any[]; detailOps:any[]; detailInsentif?:any[]; detailGajiKeuangan?:any[]; detailGajiGizi?:any[]; noRekening:string; sisa:number}){
  const p=props;
  const totalBahan=(p.detailBahan||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalOps=(p.detailOps||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalInsentif=(p.detailInsentif||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalGajiKeuangan=(p.detailGajiKeuangan||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalGajiGizi=(p.detailGajiGizi||[]).reduce((a:number,d:any)=>a+(Number(d[1])||0),0);
  const totalPengeluaran=totalBahan+totalOps+totalInsentif+totalGajiKeuangan+totalGajiGizi;
  return <div className="card p-4 mt-4"><h3 className="font-extrabold text-[14px]">b. Keterangan</h3><p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Dana yang telah digunakan sesuai dengan kebutuhan kegiatan yang telah direncanakan dengan rincian sebagai berikut:</p><div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[640px]"><thead><tr><th className="th">No</th><th className="th">Komponen / Kategori Pengeluaran</th><th className="th text-right">Jumlah (Rp)</th></tr></thead><tbody><tr><td className="td num">1</td><td className="td font-bold [overflow-wrap:anywhere]">Bahan Baku</td><td className="td num" style={{textAlign:'right'}}>{fmtRp(totalBahan)}</td></tr><tr><td className="td num">2</td><td className="td font-bold [overflow-wrap:anywhere]">Operasional</td><td className="td num" style={{textAlign:'right'}}>{fmtRp(totalOps)}</td></tr><tr><td className="td num">3</td><td className="td font-bold [overflow-wrap:anywhere]">Insentif</td><td className="td num" style={{textAlign:'right'}}>{fmtRp(totalInsentif)}</td></tr><tr><td className="td num">4</td><td className="td font-bold [overflow-wrap:anywhere]">Gaji Pengawas Keuangan</td><td className="td num" style={{textAlign:'right'}}>{fmtRp(totalGajiKeuangan)}</td></tr><tr><td className="td num">5</td><td className="td font-bold [overflow-wrap:anywhere]">Gaji Pengawas Gizi</td><td className="td num" style={{textAlign:'right'}}>{fmtRp(totalGajiGizi)}</td></tr><tr><td className="td num"></td><td className="td font-extrabold [overflow-wrap:anywhere]">Total Pengeluaran</td><td className="td num font-extrabold" style={{textAlign:'right'}}>{fmtRp(totalPengeluaran)}</td></tr></tbody></table></div><p className="text-[13px] mt-3 [overflow-wrap:anywhere]">No. Rekening / Virtual Account: {String(p.noRekening||'').trim()||''}</p><p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Sisa dana sebesar {fmtRp(p.sisa)} akan dialihkan ke periode selanjutnya. Pengalihan sisa dana ini bertujuan untuk mendukung kegiatan yang telah direncanakan pada periode selanjutnya.</p></div>;
}

export function IxbTandaTangan(props:{tempat:string; akhir:string; penerimaNama:string; pengawasNama:string; kepalaNama:string; sppg:string}){
  const p=props;
  return <div className="card p-4 mt-4"><p className="text-[13px] text-right [overflow-wrap:anywhere]">{String(p.tempat||'').trim()||'______________________'}, {p.akhir?fmtDate(p.akhir):'____ __________ 2026'}</p><div className="grid sm:grid-cols-2 gap-4 mt-4"><div><p className="text-[13px] [overflow-wrap:anywhere]">Pihak Pertama</p><p className="text-[13px] [overflow-wrap:anywhere]">(Nama pihak penerima Bantuan Pemerintah)</p><div className="mt-6 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div><p className="text-[13px] font-bold text-center [overflow-wrap:anywhere]">({String(p.penerimaNama||'').trim()||'Nama Lengkap'})</p><p className="text-[12px] text-slate-500 text-center mt-1">Ketua/Mewakili</p></div><div><p className="text-[13px] [overflow-wrap:anywhere]">Pihak Kedua</p><p className="text-[13px] [overflow-wrap:anywhere]">Pengawas Keuangan SPPG {p.sppg}</p><div className="mt-6 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div><p className="text-[13px] font-bold text-center [overflow-wrap:anywhere]">({p.pengawasNama||'Nama Lengkap'})</p><p className="text-[12px] text-slate-500 text-center mt-1">Pengawas Keuangan</p></div></div><div className="mt-6 text-center"><p className="text-[13px] [overflow-wrap:anywhere]">Mengetahui,</p><p className="text-[13px] [overflow-wrap:anywhere]">Kepala SPPG {p.sppg}</p><div className="mt-6 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div><p className="text-[13px] font-bold [overflow-wrap:anywhere]">({p.kepalaNama||'Nama Lengkap'})</p><p className="text-[12px] text-slate-500 mt-1">Kepala SPPG</p></div></div>;
}
