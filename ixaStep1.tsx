import { api as apiSupabase } from './core';
import React, { useEffect, useState } from 'react';
function expandBiayaAdminOpsIxa(recs:any[]):any[]{ const out:any[]=[]; (recs||[]).forEach((r:any)=>{ out.push(r); const v=r?.value||{}; const admRaw:any=v.biayaAdmin??v.biaya_admin??v.adminBank; const adm=typeof admRaw==='number'?admRaw:(Number(String(admRaw||'').replace(/[^0-9,-]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'))||0); if(adm>0 && !String(v.surveyInvoiceId||'')) out.push({...r,id:String(r.id||'')+'__biaya_admin',value:{...v,no:String(v.no||v.noBukti||'-')+' / ADM',noBukti:String(v.noBukti||v.no||'-')+' / ADM',nominal:adm,total:adm,biayaAdmin:0,subkategori:'Operasional',sub:'Operasional',item:'Biaya Admin Bank',uraian:'Biaya Admin Bank - '+String(v.item||v.uraian||'Operasional'),keterangan:'Pembayaran Biaya Operasional - Biaya Admin Bank'}}); }); return out; }


export async function ensureRiwayatVersiIxaStep1(fetchAll:any, api:any){
  try{
    const targetTanggal='27/12/2026';
    const targetVersi='Step 1 Lampiran IX.a ubah kop, judul, identitas, dan header tabel A. Peserta Didik sesuai Juknis 63551 Tahun 2026';
    const targetPerubahan='Step 1 Lampiran IX.a ubah kop, judul, identitas, dan header tabel A. Peserta Didik sesuai Juknis 63551 Tahun 2026, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    let done=false;
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='27/12/2026'||t==='2026-12-27') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup){ done=true; break; }
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-step1-lampiran-ixa-2026-12-27'}); done=true; break; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')){ done=true; break; } }
        }
      }catch{}
    }
    if(!done){ try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-step1-lampiran-ixa-2026-12-27'}); }catch{} }
  }catch{}
}


// --- Step 5 IX.a (28/12/2026): perbaiki data PM sesuai data harian yang ada ---
// TAMBAHAN SAJA. Tidak mengubah data mentah sppg_daily, tidak mengubah
// A. Bahan Baku Pangan, B. Biaya Operasional, kop, identitas, tanda tangan.
// Agregasi tampilan saja: Reguler saja, dedup duplikat impor, kelompok dari
// Nama Sekolah (field jenjang TIDAK dipakai), jenis kelamin TIDAK dikarang,
// Uji di KPM / Uji Sampel di SPPG TIDAK masuk total PM.
const numPmStep5=(v:any)=>{ const n=Number(v); return isFinite(n)?n:0; };
const isoPmStep5=(raw:any)=>{ const s=String(raw||'').trim(); if(!s) return ''; const m=/^(\d{2})\/(\d{2})\/(\d{4})/.exec(s); if(m) return `${m[3]}-${m[2]}-${m[1]}`; if(/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0,10); return ''; };
const namaSekolahPmStep5=(v:any)=> String(v?.namaSekolah||v?.sekolah||v?.namaSekolahPenerima||v?.namaSekolahSasaran||v?.sekolahNama||v?.nama||'').trim().replace(/\s+/g,' ');
const jenisPmStep5=(v:any)=> String(v?.jenisPengisian||v?.jenis||v?.tipePengisian||v?.kategoriPengisian||v?.jenisData||v?.tipe||v?.kelompokPengisian||'').trim().toLowerCase();
const kelompokPmStep5=(v:any)=> String(v?.kelompok||v?.kategori||v?.kelompokPenerima||'').trim().toLowerCase();
const isUjiKpmJenisPmStep5=(v:any)=>{ const j=jenisPmStep5(v); const k=kelompokPmStep5(v); return (j.includes('uji')&&j.includes('kpm'))||(k.includes('uji')&&k.includes('kpm')); };
const isUjiSppgJenisPmStep5=(v:any)=>{ const j=jenisPmStep5(v); const k=kelompokPmStep5(v); return (j.includes('uji')&&(j.includes('sppg')||j.includes('sampel')))||(k.includes('uji')&&(k.includes('sppg')||k.includes('sampel'))); };
const isNonPesertaJenisPmStep5=(v:any)=>{ const j=jenisPmStep5(v); const k=kelompokPmStep5(v); return j.includes('non')||j.includes('3b')||j==='non-peserta didik'||j==='non peserta didik'||k.includes('non')||k==='3b'||k.includes('non-peserta'); };
const ujiKpmFieldPmStep5=(v:any)=> numPmStep5(v?.ujiKpm??v?.ujiDiKpm??v?.ujiDiKPM??v?.ujiKPM??v?.jumlahUjiKpm??v?.jumlahUjiDiKpm??v?.sampelKpm??v?.ujiSampelKpm);
const ujiSppgFieldPmStep5=(v:any)=> numPmStep5(v?.ujiSppg??v?.ujiDiSppg??v?.ujiDiSPPG??v?.ujiSampelDiSppg??v?.ujiSampelSppg??v?.jumlahUjiSppg??v?.jumlahUjiDiSppg??v?.sampelSppg);
const breakdownNonPesertaPmStep5=(v:any)=>{ const ambil=(...keys:string[])=>{ for(const k of keys){ const n=numPmStep5(v?.[k]); if(n) return n; } return 0; }; return { ibuHamil: ambil('ibuHamil','jumlahIbuHamil','totalIbuHamil','hamil'), ibuMenyusui: ambil('ibuMenyusui','jumlahIbuMenyusui','totalIbuMenyusui','menyusui'), balita: ambil('balita','jumlahBalita','totalBalita'), ats: ambil('ats','jumlahAts','totalAts','jumlahATS','atsTotal'), pendidik: ambil('pendidik','jumlahPendidik','totalPendidik'), tenaga: ambil('tenagaKependidikan','jumlahTenagaKependidikan','totalTenagaKependidikan','tenagaKependidikanJumlah') }; };
const totalGenerikNonPesertaPmStep5=(v:any)=>{ const keys=['totalNonPeserta','totalNonPesertaDidik','nonPesertaTotal','nonPesertaDidikTotal','jumlahNonPeserta','jumlahNonPesertaDidik','totalNonPesertaDidik','jumlahB','totalB']; for(const k of keys){ if(v?.[k]!=null&&String(v?.[k]).trim()!==''){ const raw=v?.[k]; if(raw!=null&&typeof raw==='object'){ if(raw.total!=null) return numPmStep5(raw.total); if(raw.jumlah!=null) return numPmStep5(raw.jumlah); return 0; } return numPmStep5(raw); } } return 0; };
function entriHarianPmStep5(recs:any[], tanggal:string){
  const out:any[]=[];
  (recs||[]).forEach((rec:any)=>{
    const v=rec.value||{};
    if(String(v.status||v.statusBayar||'').toLowerCase().includes('dibatalkan')) return;
    const tgl=isoPmStep5(v.tanggal||v.tanggalDistribusi||v.tanggalPengisian);
    if(tgl!==tanggal) return;
    // Rincian per sekolah di dalam satu record (kalau ada): pakai rincian, jangan hitung induknya juga.
    const listKeys=['daftarSekolah','sekolahList','rincian','rincianSekolah','detail','daftar','items','listSekolah'];
    let expanded=false;
    for(const lk of listKeys){
      const arr=v?.[lk];
      if(Array.isArray(arr)&&arr.length&&typeof arr[0]==='object'&&(arr[0]?.namaSekolah||arr[0]?.sekolah||arr[0]?.nama||arr[0]?.kecil!=null||arr[0]?.besar!=null)){ expanded=true; arr.forEach((it:any)=>{ out.push({...v,...it,tanggal:tgl,_induk:v}); }); break; }
    }
    if(expanded) return;
    out.push({...v,tanggal:tgl});
    // Daftar non-peserta didik terpisah di dalam record yang sama.
    const nonKeys=['nonPesertaDidikList','nonPesertaList','nonPeserta'];
    for(const nk of nonKeys){
      const arr=v?.[nk];
      if(Array.isArray(arr)&&arr.length){ arr.forEach((it:any)=>{ if(it&&typeof it==='object') out.push({tanggal:tgl,jenisPengisian:'Non-Peserta Didik',kelompok:'Non-Peserta Didik',_itemNonPeserta:it,_induk:v}); }); }
    }
  });
  return out;
}
function agregasiPmStep5(entri:any[]){
  const dedupReguler=new Set<string>(); const dedupUji=new Set<string>(); const dedupNon=new Set<string>();
  const sekolahMap=new Map<string,{nama:string;kecil:number;besar:number}>();
  let ujiKpm=0; let ujiSppg=0;
  let bIbuHamil=0; let bIbuMenyusui=0; let bBalita=0; let bAts=0; let bPendidik=0; let bTenaga=0; let bGenerik=0; let adaNon=false;
  entri.forEach((v:any)=>{
    const sekolah=namaSekolahPmStep5(v);
    const kecil=numPmStep5(v.kecil??v.pmKecil??v.porsiKecil??v.kecilRealisasi??v.realisasiKecil);
    const besar=numPmStep5(v.besar??v.pmBesar??v.porsiBesar??v.besarRealisasi??v.realisasiBesar);
    if(v._itemNonPeserta){
      const it=v._itemNonPeserta; const kat=String(it?.kategori||it?.kelompok||it?.nama||it?.jenis||'').toLowerCase(); const jml=numPmStep5(it?.jumlah??it?.total??it?.nilai??it?.jumlahPeserta);
      const kunciNon=`non-item|${kat}|${jml}`; if(dedupNon.has(kunciNon)) return; dedupNon.add(kunciNon); adaNon=true;
      if(kat.includes('tenaga')) bTenaga+=jml; else if(kat.includes('pendidik')) bPendidik+=jml; else if(kat.includes('ats')) bAts+=jml; else if(kat.includes('hamil')) bIbuHamil+=jml; else if(kat.includes('menyusui')) bIbuMenyusui+=jml; else if(kat.includes('balita')) bBalita+=jml; else bGenerik+=jml;
      return;
    }
    if(isUjiKpmJenisPmStep5(v)){ const k=`uji-kpm|${sekolah.toLowerCase()}|${kecil}|${besar}`; if(dedupUji.has(k)) return; dedupUji.add(k); ujiKpm+=kecil+besar; return; }
    if(isUjiSppgJenisPmStep5(v)){ const k=`uji-sppg|${sekolah.toLowerCase()}|${kecil}|${besar}`; if(dedupUji.has(k)) return; dedupUji.add(k); ujiSppg+=kecil+besar; return; }
    if(isNonPesertaJenisPmStep5(v)){
      const br=breakdownNonPesertaPmStep5(v); const brSum=br.ibuHamil+br.ibuMenyusui+br.balita+br.ats+br.pendidik+br.tenaga;
      const k=`non|${sekolah.toLowerCase()}|${brSum}|${totalGenerikNonPesertaPmStep5(v)}|${kecil}|${besar}`; if(dedupNon.has(k)) return; dedupNon.add(k); adaNon=true;
      bIbuHamil+=br.ibuHamil; bIbuMenyusui+=br.ibuMenyusui; bBalita+=br.balita; bAts+=br.ats; bPendidik+=br.pendidik; bTenaga+=br.tenaga;
      if(brSum===0) bGenerik+=totalGenerikNonPesertaPmStep5(v);
      return;
    }
    // Reguler: jenis kosong / Reguler / jenis lain yang bukan Uji dan bukan Non-Peserta.
    const k=`reguler|${sekolah.toLowerCase()}|${kecil}|${besar}`;
    if(dedupReguler.has(k)) return; dedupReguler.add(k);
    if(sekolah){ if(!sekolahMap.has(sekolah.toLowerCase())) sekolahMap.set(sekolah.toLowerCase(),{nama:sekolah,kecil:0,besar:0}); const s=sekolahMap.get(sekolah.toLowerCase())!; s.kecil+=kecil; s.besar+=besar; }
    // Uji yang tercatat sebagai field di baris Reguler: info saja, tidak masuk total.
    ujiKpm+=ujiKpmFieldPmStep5(v); ujiSppg+=ujiSppgFieldPmStep5(v);
    // Non-peserta (3B) yang tercatat sebagai field di baris Reguler yang sama:
    // hitung 1 kali per nilai rincian yang sama, jangan per sekolah.
    const brReg=breakdownNonPesertaPmStep5(v); const brRegSum=brReg.ibuHamil+brReg.ibuMenyusui+brReg.balita+brReg.ats+brReg.pendidik+brReg.tenaga; const genReg=totalGenerikNonPesertaPmStep5(v);
    if(brRegSum>0||genReg>0){ const kNonReg=`non-dari-reguler|${brReg.ibuHamil}|${brReg.ibuMenyusui}|${brReg.balita}|${brReg.ats}|${brReg.pendidik}|${brReg.tenaga}|${genReg}`; if(!dedupNon.has(kNonReg)){ dedupNon.add(kNonReg); adaNon=true; bIbuHamil+=brReg.ibuHamil; bIbuMenyusui+=brReg.ibuMenyusui; bBalita+=brReg.balita; bAts+=brReg.ats; bPendidik+=brReg.pendidik; bTenaga+=brReg.tenaga; if(brRegSum===0) bGenerik+=genReg; } }
  });
  type RowA={kelompok:string;namaSekolah:string;jumlah:number;order:number};
  const rowsA:RowA[]=[];
  [...sekolahMap.values()].forEach((s)=>{
    const atas=s.nama.toUpperCase();
    const isTK=/^TK(\s|-|$)/.test(atas); const isSD=/^SD(\s|-|$)/.test(atas); const isSMP=/^SMP(\s|-|$)/.test(atas); const isSMA=/^SMA(\s|-|$)/.test(atas);
    if(isTK) rowsA.push({kelompok:'PAUD/TK/RA/TKLB',namaSekolah:s.nama,jumlah:s.kecil+s.besar,order:1});
    else if(isSD){ rowsA.push({kelompok:'SD/MI/ SD SLB Kelas 1-3',namaSekolah:s.nama,jumlah:s.kecil,order:2}); rowsA.push({kelompok:'SD/MI/ SD SLB Kelas 4-6',namaSekolah:s.nama,jumlah:s.besar,order:3}); }
    else if(isSMP) rowsA.push({kelompok:'SMP/MTs/ SMP SLB/Pesantren Kelas 1-3',namaSekolah:s.nama,jumlah:s.kecil+s.besar,order:4});
    else if(isSMA) rowsA.push({kelompok:'SMA/MA/SMK/SMA SLB/Pesantren Kelas 4-6',namaSekolah:s.nama,jumlah:s.kecil+s.besar,order:5});
    else rowsA.push({kelompok:'Lainnya',namaSekolah:s.nama,jumlah:s.kecil+s.besar,order:5});
  });
  rowsA.sort((a,b)=>a.order-b.order||a.namaSekolah.localeCompare(b.namaSekolah)||a.kelompok.localeCompare(b.kelompok));
  const totalA=rowsA.reduce((a,r)=>a+r.jumlah,0);
  // ATS / Pendidik / Tenaga Kependidikan di A: 0 kalau tidak ada datanya (tidak diambil dari porsi TK).
  rowsA.push({kelompok:'ATS Usia < 9 tahun',namaSekolah:'',jumlah:0,order:6});
  rowsA.push({kelompok:'ATS Usia 9 - 18 Tahun',namaSekolah:'',jumlah:0,order:7});
  rowsA.push({kelompok:'Pendidik',namaSekolah:'',jumlah:0,order:8});
  rowsA.push({kelompok:'Tenaga Kependidikan',namaSekolah:'',jumlah:0,order:9});
  const totalKecil=[...sekolahMap.values()].reduce((a:number,s:any)=>a+s.kecil,0);
  const totalBesar=[...sekolahMap.values()].reduce((a:number,s:any)=>a+s.besar,0);
  const totalB=bIbuHamil+bIbuMenyusui+bBalita+bAts+bPendidik+bTenaga+bGenerik;
  const rowsB=[
    {kelompok:'Ibu Hamil',namaPosyandu:'',jumlah:bIbuHamil},
    {kelompok:'Ibu Menyusui',namaPosyandu:'',jumlah:bIbuMenyusui},
    {kelompok:'Balita',namaPosyandu:'',jumlah:bBalita},
    {kelompok:'ATS',namaPosyandu:'',jumlah:bAts},
    {kelompok:'Pendidik',namaPosyandu:'',jumlah:bPendidik},
    {kelompok:'Tenaga Kependidikan',namaPosyandu:'',jumlah:bTenaga},
  ];
  return {rowsA,totalA,totalKecil,totalBesar,rowsB,totalB,ujiKpm,ujiSppg,adaNon,adaReguler:sekolahMap.size>0};
}
export async function ensureRiwayatVersiIxaStep5(fetchAll:any, api:any){
  try{
    const targetTanggal='28/12/2026';
    const targetVersi='Step 5 IX.a perbaiki data PM sesuai data harian yang ada, jenjang tidak dipakai, jenis kelamin tidak dikarang, Uji tidak masuk total PM';
    const targetPerubahan='Step 5 IX.a perbaiki data PM sesuai data harian yang ada, jenjang tidak dipakai, jenis kelamin tidak dikarang, Uji tidak masuk total PM, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    let done=false;
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='28/12/2026'||t==='2026-12-28') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup){ done=true; break; }
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-ixa-step5-perbaiki-data-pm-2026-12-28'}); done=true; break; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')){ done=true; break; } }
        }
      }catch{}
    }
    if(!done){ try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-ixa-step5-perbaiki-data-pm-2026-12-28'}); }catch{} }
  }catch{}
}
export async function muatPmKecilBesarPeriode(fetchAll:any, awal:string, akhir:string): Promise<{kecil:number;besar:number;ada:boolean}>{
  try{
    const semua:any[]=[];
    for(const coll of ['sppg_daily','sppg_data_harian','sppg_harian']){
      try{ const recs=await fetchAll(coll).catch(()=>[] as any[]); semua.push(...(recs||[])); }catch{}
    }
    if(!semua.length) return {kecil:0,besar:0,ada:false};
    const tanggalSet=new Set<string>();
    semua.forEach((rec:any)=>{ const v=rec.value||{}; const t=isoPmStep5(v.tanggal||v.tanggalDistribusi||v.tanggalPengisian); if(t&&t>=awal&&t<=akhir) tanggalSet.add(t); });
    if(!tanggalSet.size) return {kecil:0,besar:0,ada:false};
    let kecil=0; let besar=0; let ada=false;
    [...tanggalSet].sort().forEach((tgl:string)=>{
      const entri=entriHarianPmStep5(semua,tgl);
      if(!entri.length) return;
      const agg=agregasiPmStep5(entri);
      if(agg.adaReguler||agg.totalA>0){ ada=true; kecil+=agg.totalKecil||0; besar+=agg.totalBesar||0; }
    });
    return {kecil, besar, ada};
  }catch{ return {kecil:0,besar:0,ada:false}; }
}
export async function muatPmTotalIxa(fetchAll:any, tanggal:string): Promise<number|null>{
  try{
    // Step 5: hanya Reguler, dedup tanggal + nama sekolah + kecil + besar, Uji tidak masuk total.
    const semua:any[]=[];
    for(const coll of ['sppg_daily','sppg_data_harian','sppg_harian']){
      try{ const recs=await fetchAll(coll).catch(()=>[] as any[]); semua.push(...(recs||[])); }catch{}
    }
    const entri=entriHarianPmStep5(semua,tanggal);
    if(!entri.length) return null;
    const agg=agregasiPmStep5(entri);
    if(!agg.adaReguler && agg.totalA===0) return null;
    return agg.totalA;
  }catch{ return null; }
}

const fmtDDMMYYYYIxa=(iso:string)=>{ const mm=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||'')); return mm?`${mm[3]}/${mm[2]}/${mm[1]}`:String(iso||''); };

export async function ensureRiwayatVersiIxaStep2(fetchAll:any, api:any){
  try{
    const targetTanggal='27/12/2026';
    const targetVersi='Hapus tulisan kop Lampiran IX Keputusan 63551 dari IX.a, dan Step 2 tambah B. Non-Peserta Didik sesuai Juknis';
    const targetPerubahan='Hapus tulisan kop Lampiran IX Keputusan 63551 dari IX.a, dan Step 2 tambah B. Non-Peserta Didik sesuai Juknis, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    let done=false;
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='27/12/2026'||t==='2026-12-27') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup){ done=true; break; }
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-ixa-hapus-kop-lampiran-ix-step2-non-peserta-didik-2026-12-27'}); done=true; break; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')){ done=true; break; } }
        }
      }catch{}
    }
    if(!done){ try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-ixa-hapus-kop-lampiran-ix-step2-non-peserta-didik-2026-12-27'}); }catch{} }
  }catch{}
}

export async function muatNonPesertaTotalIxa(fetchAll:any, tanggal:string): Promise<number|null>{
  try{
    // Step 5: hanya dari baris 3B / Non-Peserta Didik di data harian tanggal itu.
    // Tidak mengambil porsi besar baris TK. 0 kalau tidak ada baris 3B.
    const semua:any[]=[];
    for(const coll of ['sppg_daily','sppg_data_harian','sppg_harian']){
      try{ const recs=await fetchAll(coll).catch(()=>[] as any[]); semua.push(...(recs||[])); }catch{}
    }
    const entri=entriHarianPmStep5(semua,tanggal);
    if(!entri.length) return null;
    const agg=agregasiPmStep5(entri);
    if(!agg.adaNon) return 0;
    return agg.totalB;
  }catch{ return null; }
}

export function IxaStep1Header(props:{sppgNama:string; docNo:string; kecamatan:string; kabKota:string; provinsi:string; tanggal:string; kop:React.ReactNode}){
  return <div className="card p-4 mt-4">{props.kop}<div className="text-center mt-3"><div className="text-[15px] font-extrabold uppercase [overflow-wrap:anywhere]">Lampiran IX.a Laporan Harian Penggunaan Dana Program MBG TA 2026</div></div><div className="mt-4 text-[13px]"><div className="[overflow-wrap:anywhere]">Nomor : {props.docNo}</div><div className="[overflow-wrap:anywhere]">Nama SPPG : {props.sppgNama}</div><div className="[overflow-wrap:anywhere]">Kecamatan : {props.kecamatan||'—'}</div><div className="[overflow-wrap:anywhere]">Kab/Kota : {props.kabKota||'—'}</div><div className="[overflow-wrap:anywhere]">Provinsi : {props.provinsi||'—'}</div><div className="[overflow-wrap:anywhere]">Tanggal : {fmtDDMMYYYYIxa(props.tanggal)}</div></div></div>;
}

export function IxaPesertaDidikTable(props:{pmTotal:number|null; nonPesertaTotal?:number|null}){
  const rows=['PAUD/TK/RA/TKLB','SD/MI/ SD SLB Kelas 1-3','SD/MI/ SD SLB Kelas 4-6','SMP/MTs/ SMP SLB/Pesantren Kelas 1-3','SMA/MA/SMK/SMA SLB/Pesantren Kelas 4-6','ATS Usia < 9 tahun','ATS Usia 9 - 18 Tahun','Pendidik','Tenaga Kependidikan','Total'];
  const rowsB=['Ibu Hamil','Ibu Menyusui','Balita','Total'];
  const totalB=props.nonPesertaTotal!=null ? props.nonPesertaTotal : 0;
  return <><div className="card p-4 mt-4"><h3 className="font-extrabold text-[15px] [overflow-wrap:anywhere]">Sasaran Penerima Manfaat</h3><h4 className="font-extrabold text-[14px] mt-3 [overflow-wrap:anywhere]">A. Peserta Didik</h4><div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[760px]"><thead><tr><th className="th" rowSpan={2}>Kelompok Penerima Manfaat</th><th className="th" rowSpan={2}>Nama Sekolah</th><th className="th text-center" colSpan={2}>Jenis Kelamin</th><th className="th text-right" rowSpan={2}>Jumlah</th></tr><tr><th className="th text-right">Jml Laki-laki</th><th className="th text-right">Jml Perempuan</th></tr></thead><tbody>{rows.map((label:string)=>{ const isTotal=label==='Total'; return <tr key={label}><td className="td [overflow-wrap:anywhere]" style={{fontWeight:isTotal?'700':'400'}}>{label}</td><td className="td"></td><td className="td num" style={{textAlign:'right'}}></td><td className="td num" style={{textAlign:'right'}}></td><td className="td num" style={{textAlign:'right',fontWeight:isTotal?'700':'400'}}>{isTotal && props.pmTotal!=null ? String(props.pmTotal) : ''}</td></tr>; })}</tbody></table></div><p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Kolom Jml Laki-laki dan Jml Perempuan kosong karena data lama belum punya pemisah Laki-laki / Perempuan. Jumlah per kelompok kosong karena data lama belum punya rincian per kelompok; Total memakai total PM harian dari data lama pada tanggal yang dipilih.</p></div><div className="card p-4 mt-4"><h4 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">B. Non-Peserta Didik</h4><div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[760px]"><thead><tr><th className="th" rowSpan={2}>Kelompok Penerima Manfaat</th><th className="th" rowSpan={2}>Nama Posyandu</th><th className="th text-center" colSpan={2}>Jenis Kelamin</th><th className="th text-right" rowSpan={2}>Jumlah</th></tr><tr><th className="th text-right">Jml Laki-laki</th><th className="th text-right">Jml Perempuan</th></tr></thead><tbody>{rowsB.map((label:string)=>{ const isTotal=label==='Total'; return <tr key={label}><td className="td [overflow-wrap:anywhere]" style={{fontWeight:isTotal?'700':'400'}}>{label}</td><td className="td"></td><td className="td num" style={{textAlign:'right'}}></td><td className="td num" style={{textAlign:'right'}}></td><td className="td num" style={{textAlign:'right',fontWeight:isTotal?'700':'400'}}>{isTotal ? String(totalB) : ''}</td></tr>; })}</tbody></table></div><p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Kolom Nama Posyandu, Jml Laki-laki, dan Jml Perempuan kosong karena data lama belum punya Nama Posyandu per baris dan belum punya pemisah Laki-laki / Perempuan. Jumlah per kelompok kosong karena data lama belum punya rincian per kelompok; Total memakai total non-peserta didik dari data lama pada tanggal yang dipilih, kalau belum ada tampil 0.</p></div></>;
}

export function IxaPesertaDidikTableStep5(props:{tanggal:string; pmTotal:number|null; nonPesertaTotal?:number|null}){
  const [data,setData]=useState<ReturnType<typeof agregasiPmStep5>|null>(null);
  useEffect(()=>{
    let aktif=true;
    (async()=>{
      try{
        if(!props.tanggal){ if(aktif) setData(null); return; }
        const semua:any[]=[];
        for(const coll of ['sppg_daily','sppg_data_harian','sppg_harian']){ try{ const recs=await fetchAllLocalIxaStep3(coll).catch(()=>[] as any[]); semua.push(...(recs||[])); }catch{} }
        if(!aktif) return;
        setData(agregasiPmStep5(entriHarianPmStep5(semua,props.tanggal)));
      }catch{ if(aktif) setData(null); }
    })();
    return ()=>{ aktif=false; };
  },[props.tanggal]);
  const totalA=data?data.totalA:(props.pmTotal!=null?props.pmTotal:0);
  const totalB=data?data.totalB:(props.nonPesertaTotal!=null?props.nonPesertaTotal:0);
  const rowsA=data?data.rowsA:[];
  const rowsB=data?data.rowsB:[{kelompok:'Ibu Hamil',namaPosyandu:'',jumlah:0},{kelompok:'Ibu Menyusui',namaPosyandu:'',jumlah:0},{kelompok:'Balita',namaPosyandu:'',jumlah:0},{kelompok:'ATS',namaPosyandu:'',jumlah:0},{kelompok:'Pendidik',namaPosyandu:'',jumlah:0},{kelompok:'Tenaga Kependidikan',namaPosyandu:'',jumlah:0}];
  const ujiKpm=data?data.ujiKpm:0; const ujiSppg=data?data.ujiSppg:0;
  return <><div className="card p-4 mt-4"><h3 className="font-extrabold text-[15px] [overflow-wrap:anywhere]">Sasaran Penerima Manfaat</h3><h4 className="font-extrabold text-[14px] mt-3 [overflow-wrap:anywhere]">A. Peserta Didik</h4><div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[760px]"><thead><tr><th className="th" rowSpan={2}>Kelompok Penerima Manfaat</th><th className="th" rowSpan={2}>Nama Sekolah</th><th className="th text-center" colSpan={2}>Jenis Kelamin</th><th className="th text-right" rowSpan={2}>Jumlah</th></tr><tr><th className="th text-right">Jml Laki-laki</th><th className="th text-right">Jml Perempuan</th></tr></thead><tbody>{rowsA.map((r:any,i:number)=><tr key={`${r.kelompok}-${r.namaSekolah}-${i}`}><td className="td [overflow-wrap:anywhere]">{r.kelompok}</td><td className="td [overflow-wrap:anywhere]">{r.namaSekolah||''}</td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>{r.jumlah}</td></tr>)}{!data&&<tr><td className="td" colSpan={5}>Memuat data…</td></tr>}<tr><td className="td [overflow-wrap:anywhere]" style={{fontWeight:'700'}}>Total</td><td className="td"></td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right',fontWeight:'700'}}>{totalA}</td></tr><tr><td className="td [overflow-wrap:anywhere]">Info — Uji di KPM (tidak masuk total)</td><td className="td"></td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>{ujiKpm}</td></tr><tr><td className="td [overflow-wrap:anywhere]">Info — Uji Sampel di SPPG (tidak masuk total)</td><td className="td"></td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>{ujiSppg}</td></tr></tbody></table></div><p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Jenis kelamin tidak ada di data harian, tidak dibagi rata-rata.</p><p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Kelompok diturunkan dari Nama Sekolah, field jenjang tidak dipakai. Hanya data harian Reguler pada tanggal dipilih yang masuk total; Uji di KPM dan Uji Sampel di SPPG adalah sampel, tidak masuk total PM. Baris Reguler duplikat (tanggal + nama sekolah + kecil + besar sama) dihitung 1 kali saja. SD dipecah jadi Kelas 1-3 = kecil dan Kelas 4-6 = besar. Sekolah Reguler 0 + 0 tetap tampil dengan Jumlah 0.</p></div><div className="card p-4 mt-4"><h4 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">B. Non-Peserta Didik</h4><div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[760px]"><thead><tr><th className="th" rowSpan={2}>Kelompok Penerima Manfaat</th><th className="th" rowSpan={2}>Nama Posyandu</th><th className="th text-center" colSpan={2}>Jenis Kelamin</th><th className="th text-right" rowSpan={2}>Jumlah</th></tr><tr><th className="th text-right">Jml Laki-laki</th><th className="th text-right">Jml Perempuan</th></tr></thead><tbody>{rowsB.map((r:any)=><tr key={r.kelompok}><td className="td [overflow-wrap:anywhere]">{r.kelompok}</td><td className="td"></td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>{r.jumlah}</td></tr>)}<tr><td className="td [overflow-wrap:anywhere]" style={{fontWeight:'700'}}>Total</td><td className="td"></td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right'}}>-</td><td className="td num" style={{textAlign:'right',fontWeight:'700'}}>{totalB}</td></tr></tbody></table></div><p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Jenis kelamin tidak ada di data harian, tidak dibagi rata-rata.</p><p className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Baris ATS, Pendidik, dan Tenaga Kependidikan tampil 0 kalau tidak ada baris 3B di data harian tanggal itu. Tidak mengambil porsi besar baris TK untuk mengisi kelompok non-peserta didik. Total B. Non-Peserta Didik = 0 kalau tidak ada baris 3B di data harian tanggal itu.</p></div></>;
}

// --- Step 3 IX.a (27/12/2026): Rincian Pembelanjaan > A. Bahan Baku Pangan ---
// TAMBAHAN SAJA di bawah tabel B. Non-Peserta Didik, sebelum B. Biaya
// Operasional. Tidak mengubah kop, identitas, tabel A/B, tanda tangan,
// rumus total lama, atau total keseluruhan laporan.
// Baris item: data asli invoice / pembelian bahan baku harian pada tanggal
// yang dipilih, 1 baris per item, urut seperti data lama. Tanpa data contoh.
// Baris terakhir memakai total bahan baku harian dari data lama.
const apiLocalIxaStep3 = apiSupabase;
const fetchAllLocalIxaStep3 = async (collection:string)=>{
  const out:any[]=[]; let cur:any=undefined;
  do{ const d:any=await apiLocalIxaStep3('records.list',{collection,limit:100,cursor:cur}); out.push(...(d?.records||[])); cur=d?.next_cursor; }while(cur);
  return out;
};
const numOfIxaStep3=(v:any)=>{ const n=Number(v); return isFinite(n)?n:0; };
const isoOfIxaStep3=(raw:any)=>{ const s=String(raw||'').trim(); if(!s) return ''; const m=/^(\d{2})\/(\d{2})\/(\d{4})/.exec(s); if(m) return `${m[3]}-${m[2]}-${m[1]}`; if(/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0,10); return ''; };
const fmtRpIxaStep3=(n:number)=> 'Rp ' + Math.round(n||0).toLocaleString('id-ID');
const fmtQtyIxaStep3=(n:number)=> (Math.round(n*100)/100).toLocaleString('id-ID');
const pembayaranListOfIxaStep3=(v:any)=>{ const src=v?.pembayaran ?? v?.pembayaranList ?? v?.daftarPembayaran ?? v?.payments ?? v?.riwayatPembayaran; return Array.isArray(src)?src:[]; };
const itemsOfIxaStep3=(v:any)=>{ const src=v?.items ?? v?.detail ?? v?.barang ?? v?.daftarBarang ?? v?.daftarItem ?? v?.itemList; return Array.isArray(src)?src:[]; };
const isDibatalkanIxaStep3=(v:any)=> String(v?.status||v?.statusBayar||'').toLowerCase().includes('dibatalkan') || !!String(v?.noJurnalPembalik||v?.jurnalPembalik||'');
const isSurveyBiayaIxaStep3=(v:any)=>{ if(v?.isSurvey===true||v?.survey===true) return true; const teks=String(v?.jenis||v?.kategori||v?.tipe||v?.jenisInvoice||'').toLowerCase(); return teks.includes('survey'); };
const isLunasIxaStep3=(v:any)=>{ if(isDibatalkanIxaStep3(v)) return false; const statusFields=[v?.statusBayar,v?.status,v?.statusPembayaran].map((s:any)=>String(s||'').trim().toLowerCase()); if(statusFields.some((s:string)=>['lunas','sudah dibayar','dibayar','sudah lunas','terbayar','sudah terbayar','paid','selesai'].includes(s))) return true; if(v?.sudahLunas===true||String(v?.sudahLunas||'').trim().toLowerCase()==='true') return true; const pays=pembayaranListOfIxaStep3(v); const dibayar=pays.reduce((a:number,p:any)=>a+numOfIxaStep3(p?.jumlah??p?.amount??p?.nominal??p?.total??p?.dibayar),0) || numOfIxaStep3(v?.totalDibayar??v?.dibayar??v?.jumlahDibayar??v?.totalBayar??v?.jumlahBayar); const items=itemsOfIxaStep3(v); const totalItem=items.length?items.reduce((a:number,it:any)=>a+(numOfIxaStep3(it?.subtotal??it?.total)||numOfIxaStep3(it?.qty??it?.jumlah)*numOfIxaStep3(it?.harga??it?.hargaSatuan)),0):0; const totalNet=Math.max(0,(numOfIxaStep3(v?.total??v?.grandTotal??v?.nominal)||totalItem)-numOfIxaStep3(v?.diskon)); const sisaBayarRaw=v?.sisaBayar??v?.sisa??v?.sisaPembayaran; if(sisaBayarRaw!=null&&String(sisaBayarRaw).trim()!==''&&numOfIxaStep3(sisaBayarRaw)===0&&totalNet>0&&dibayar>=totalNet-0.5) return true; if(pays.length&&totalNet>0&&dibayar>=totalNet-0.5) return true; if(!pays.length&&dibayar>0&&totalNet>0&&dibayar>=totalNet-0.5) return true; return false; };
const tanggalTransaksiInvoiceIxaStep3=(v:any)=>{ const pays=pembayaranListOfIxaStep3(v); const firstPay=pays.length?pays[0]:null; return isoOfIxaStep3(v?.tanggalBayar||v?.tanggalLunas||v?.tanggalPembayaran||firstPay?.tanggalBayar||firstPay?.tanggalPembayaran||firstPay?.tanggal||v?.tanggal); };
const tanggalUmumIxaStep3=(v:any)=> isoOfIxaStep3(v?.tanggal||v?.tanggalTerima||v?.tanggalBayar||v?.tanggalPembayaran);
const isUnpaidIxaStep3=(v:any)=> ['Belum Lunas','Belum Dibayar','Belum Diterima','Belum Masuk','Menunggu','Menunggu Pembayaran','Hutang','Belum Terbayar','Belum','Draft','Belum Disahkan','Belum Lengkap'].includes(String(v?.statusBayar||v?.status||'').trim());
export async function ensureRiwayatVersiIxaStep3(fetchAll:any, api:any){
  try{
    const targetTanggal='27/12/2026';
    const targetVersi='Step 3 IX.a tambah Rincian Pembelanjaan A. Bahan Baku Pangan sesuai Juknis';
    const targetPerubahan='Step 3 IX.a tambah Rincian Pembelanjaan A. Bahan Baku Pangan sesuai Juknis, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    let done=false;
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='27/12/2026'||t==='2026-12-27') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup){ done=true; break; }
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-ixa-step3-rincian-pembelanjaan-bahan-baku-pangan-2026-12-27'}); done=true; break; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')){ done=true; break; } }
        }
      }catch{}
    }
    if(!done){ try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-ixa-step3-rincian-pembelanjaan-bahan-baku-pangan-2026-12-27'}); }catch{} }
  }catch{}
}
export function IxaRincianBahanBaku(props:{tanggal:string; totalBahan:number}){
  const [rows,setRows]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let aktif=true;
    (async()=>{
      setLoading(true);
      try{
        const [inv,bhp,bast,po,reimb,langsung1,langsung2,langsung3]=await Promise.all([
          fetchAllLocalIxaStep3('sppg_invoice').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_bhp').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_bast').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_po').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_reimb').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_pembelian_langsung').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_langsung').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_pembelian_bahan_langsung').catch(()=>[] as any[]),
        ]);
        if(!aktif) return;
        const bastByNo=new Map<string,any>(); const bastById=new Map<string,any>(); const bastByInvoiceNo=new Map<string,any>(); const bastByInvoiceId=new Map<string,any>();
        (bast||[]).forEach((rec:any)=>{ const bv=rec.value||{}; const no=String(bv.no||bv.noBukti||bv.nomorBukti||bv.noBAST||bv.noBast||'').trim().toLowerCase(); if(no&&!bastByNo.has(no)) bastByNo.set(no,bv); const ids=[rec.id,bv.id,bv.idBast,bv.bastId].map((x:any)=>String(x||'').trim().toLowerCase()).filter(Boolean); ids.forEach((id:string)=>{ if(!bastById.has(id)) bastById.set(id,bv); }); const invNo=String(bv.invoiceNo||bv.noInvoice||bv.refNo||bv.refInvoice||bv.noFaktur||'').trim().toLowerCase(); if(invNo&&!bastByInvoiceNo.has(invNo)) bastByInvoiceNo.set(invNo,bv); const invId=String(bv.invoiceId||bv.refId||bv.invoiceRefId||'').trim().toLowerCase(); if(invId&&!bastByInvoiceId.has(invId)) bastByInvoiceId.set(invId,bv); });
        const poByNo=new Map<string,any>(); const poById=new Map<string,any>();
        (po||[]).forEach((rec:any)=>{ const pv=rec.value||{}; const no=String(pv.no||pv.noBukti||pv.noPO||pv.nomor||pv.nomorPO||pv.pi||'').trim().toLowerCase(); if(no&&!poByNo.has(no)) poByNo.set(no,pv); const ids=[rec.id,pv.id,pv.idPO,pv.poId].map((x:any)=>String(x||'').trim().toLowerCase()).filter(Boolean); ids.forEach((id:string)=>{ if(!poById.has(id)) poById.set(id,pv); }); });
        const out:any[]=[]; const seen=new Set<string>();
        const pushItem=(nama:string,jumlah:number,satuan:string,harga:number,total:number,noBukti:string)=>{ const namaBersih=String(nama||'').trim(); if(!namaBersih) return; if(!(jumlah>0)&&!(total>0)) return; const key=[props.tanggal,String(noBukti||'').toLowerCase(),namaBersih.toLowerCase(),jumlah,String(satuan||'').toLowerCase(),harga,total].join('|'); if(seen.has(key)) return; seen.add(key); out.push({nama:namaBersih,jumlah,satuan:String(satuan||'-').trim()||'-',harga,total}); };
        [...(inv||[]),...(bhp||[])].forEach((rec:any)=>{
          const v=rec.value||{};
          if(isSurveyBiayaIxaStep3(v)) return;
          if(!isLunasIxaStep3(v)) return;
          if(tanggalTransaksiInvoiceIxaStep3(v)!==props.tanggal) return;
          const noBukti=String(v.no||v.noBukti||v.nomorBukti||'-').trim()||'-';
          const refNo=String(v.refNo ?? v.ref_no ?? v.noRef ?? v.bastNo ?? v.noBAST ?? v.noBast ?? v.refBAST ?? v.bastRefNo ?? '').trim().toLowerCase();
          const refId=String(v.refId ?? v.ref_id ?? v.bastId ?? v.idBAST ?? v.bast_id ?? v.bastRefId ?? '').trim().toLowerCase();
          let bastVal:any=null; const piDariInvoice=noBukti.replace(/^INV-/i,'').trim().toLowerCase();
          if(refNo&&bastByNo.has(refNo)) bastVal=bastByNo.get(refNo);
          else if(refId&&bastById.has(refId)) bastVal=bastById.get(refId);
          else if(refNo&&bastByNo.has(`bast-${refNo}`)) bastVal=bastByNo.get(`bast-${refNo}`);
          else if(piDariInvoice&&bastByNo.has(`bast-${piDariInvoice}`)) bastVal=bastByNo.get(`bast-${piDariInvoice}`);
          else if(bastByInvoiceNo.has(noBukti.toLowerCase())) bastVal=bastByInvoiceNo.get(noBukti.toLowerCase());
          else if(rec.id&&bastByInvoiceId.has(String(rec.id).trim().toLowerCase())) bastVal=bastByInvoiceId.get(String(rec.id).trim().toLowerCase());
          let items=bastVal?itemsOfIxaStep3(bastVal):[];
          if(!items.length){
            let poVal:any=null;
            if(bastVal){ const bastPoNo=String(bastVal.poNo ?? bastVal.noPO ?? bastVal.noPo ?? bastVal.po_no ?? bastVal.poRefNo ?? '').trim().toLowerCase(); const bastPoId=String(bastVal.poId ?? bastVal.idPO ?? bastVal.po_id ?? bastVal.poRefId ?? '').trim().toLowerCase(); if(bastPoNo&&poByNo.has(bastPoNo)) poVal=poByNo.get(bastPoNo); else if(bastPoId&&poById.has(bastPoId)) poVal=poById.get(bastPoId); }
            if(!poVal){ const pi=noBukti.replace(/^INV-/i,'').trim().toLowerCase(); if(pi&&poByNo.has(pi)) poVal=poByNo.get(pi); }
            if(poVal) items=itemsOfIxaStep3(poVal);
          }
          if(!items.length) return;
          items.forEach((it:any)=>{ const nama=String(it?.nama||it?.namaBarang||it?.namaBahan||it?.item||'').trim(); const jumlah=numOfIxaStep3(it?.diterima ?? it?.qtyDiterima ?? it?.jumlahDiterima ?? it?.qty ?? it?.jumlah ?? it?.banyaknya); const harga=numOfIxaStep3(it?.harga ?? it?.hargaSatuan); const total=numOfIxaStep3(it?.subtotal ?? it?.total) || jumlah*harga; pushItem(nama,jumlah,String(it?.satuan||it?.unit||'-').trim()||'-',harga,total,noBukti); });
        });
        (reimb||[]).forEach((rec:any)=>{
          const v=rec.value||{};
          if(isDibatalkanIxaStep3(v)) return;
          if(isUnpaidIxaStep3(v)) return;
          if(String(v.kategori||'').trim()!=='Bahan Baku') return;
          if(tanggalUmumIxaStep3(v)!==props.tanggal) return;
          const noBukti=String(v.no||v.noBukti||'-').trim()||'-';
          const items=itemsOfIxaStep3(v);
          if(items.length){ items.forEach((it:any)=>{ const nama=String(it?.nama||it?.namaBarang||it?.namaBahan||it?.item||v.itemManual||v.item||'').trim(); const jumlah=numOfIxaStep3(it?.qty ?? it?.jumlah ?? it?.banyaknya ?? it?.diterima); const harga=numOfIxaStep3(it?.harga ?? it?.hargaSatuan); const total=numOfIxaStep3(it?.subtotal ?? it?.total) || jumlah*harga; pushItem(nama,jumlah,String(it?.satuan||it?.unit||'-').trim()||'-',harga,total,noBukti); }); }
          else{ const nama=String(v.itemManual||v.item||'').trim(); const jumlah=numOfIxaStep3(v.qty ?? v.jumlah ?? v.banyaknya) || 1; const harga=numOfIxaStep3(v.harga ?? v.hargaSatuan); const total=numOfIxaStep3(v.total) || jumlah*harga; pushItem(nama,jumlah,String(v.satuan||v.unit||'-').trim()||'-',harga,total,noBukti); }
        });
        [...(langsung1||[]),...(langsung2||[]),...(langsung3||[])].forEach((rec:any)=>{
          const v=rec.value||{};
          if(isDibatalkanIxaStep3(v)) return;
          if(isUnpaidIxaStep3(v)) return;
          if(tanggalUmumIxaStep3(v)!==props.tanggal) return;
          const noBukti=String(v.no||v.noBukti||'-').trim()||'-';
          const items=itemsOfIxaStep3(v);
          if(items.length){ items.forEach((it:any)=>{ const nama=String(it?.nama||it?.namaBarang||it?.namaBahan||it?.item||v.namaBahan||v.nama||v.item||'').trim(); const jumlah=numOfIxaStep3(it?.qty ?? it?.jumlah ?? it?.banyaknya ?? it?.diterima); const harga=numOfIxaStep3(it?.harga ?? it?.hargaSatuan); const total=numOfIxaStep3(it?.subtotal ?? it?.total) || jumlah*harga; pushItem(nama,jumlah,String(it?.satuan||it?.unit||'-').trim()||'-',harga,total,noBukti); }); }
          else{ const nama=String(v.namaBahan||v.nama||v.item||'').trim(); const jumlah=numOfIxaStep3(v.jumlah ?? v.qty ?? v.banyaknya); const harga=numOfIxaStep3(v.hargaSatuan ?? v.harga); const total=numOfIxaStep3(v.total) || jumlah*harga; pushItem(nama,jumlah,String(v.satuan||v.unit||'-').trim()||'-',harga,total,noBukti); }
        });
        setRows(out);
      }catch{}
      finally{ if(aktif) setLoading(false); }
    })();
    return ()=>{ aktif=false; };
  },[props.tanggal]);
  return <div className="card p-4 mt-4"><h3 className="font-extrabold text-[15px] [overflow-wrap:anywhere]">Rincian Pembelanjaan</h3><h4 className="font-extrabold text-[14px] mt-3 [overflow-wrap:anywhere]">A. Bahan Baku Pangan</h4><div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[760px]"><thead><tr><th className="th">Nama Bahan Baku</th><th className="th text-right">Jumlah</th><th className="th">Unit Satuan</th><th className="th text-right">Harga Satuan</th><th className="th text-right">Total</th></tr></thead><tbody>{rows.map((r:any,i:number)=><tr key={`${r.nama}-${i}`}><td className="td [overflow-wrap:anywhere]">{r.nama}</td><td className="td num" style={{textAlign:'right'}}>{fmtQtyIxaStep3(r.jumlah)}</td><td className="td [overflow-wrap:anywhere]">{r.satuan}</td><td className="td num" style={{textAlign:'right'}}>{fmtRpIxaStep3(r.harga)}</td><td className="td num" style={{textAlign:'right'}}>{fmtRpIxaStep3(r.total)}</td></tr>)}{!loading&&rows.length===0&&<tr><td className="td" colSpan={5}>Belum ada data bahan baku pada tanggal ini</td></tr>}{loading&&<tr><td className="td" colSpan={5}>Memuat data…</td></tr>}<tr><td className="td [overflow-wrap:anywhere]" colSpan={4} style={{fontWeight:'700'}}>Total Belanja Bahan Baku Pangan</td><td className="td num" style={{textAlign:'right',fontWeight:'700'}}>{fmtRpIxaStep3(props.totalBahan||0)}</td></tr></tbody></table></div><p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Total memakai total bahan baku harian dari data lama pada tanggal yang dipilih.</p></div>;
}

// --- Step 4 IX.a (27/12/2026): Rincian Pembelanjaan > B. Biaya Operasional ---
// TAMBAHAN SAJA di bawah A. Bahan Baku Pangan. Tidak mengubah kop,
// identitas, tabel A. Peserta Didik, tabel B. Non-Peserta Didik,
// A. Bahan Baku Pangan, tanda tangan, rumus total lama, atau total
// keseluruhan laporan. Baris Kebutuhan sesuai Juknis, tanpa ubah data
// isi lama. Isi Biaya per Hari dari data operasional asli yang sudah
// lunas pada tanggal yang dipilih, dipetakan ke baris yang sesuai.
// Kalau tanggal itu belum ada data untuk baris tersebut, tampil 0 dan
// keterangan kosong — tanpa angka contoh, tanpa karangan keterangan.
// Keterangan hanya dari keterangan / catatan asli, kalau tidak ada dikosongkan.
// Baris Total Biaya Operasional memakai total operasional harian dari
// data lama (prop totalOperasional), bukan jumlah ulang baris ini.
// Data operasional yang tidak cocok ke baris 1–15 dipetakan ke Lain-lain
// (tetap data asli, bukan karangan) supaya tidak ada transaksi lunas
// yang hilang dari rincian.
export async function ensureRiwayatVersiIxaStep4(fetchAll:any, api:any){
  try{
    const targetTanggal='27/12/2026';
    const targetVersi='Step 4 IX.a lengkapi B. Biaya Operasional sesuai Juknis';
    const targetPerubahan='Step 4 IX.a lengkapi B. Biaya Operasional sesuai Juknis, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    let done=false;
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='27/12/2026'||t==='2026-12-27') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup){ done=true; break; }
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-ixa-step4-b-biaya-operasional-2026-12-27'}); done=true; break; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')){ done=true; break; } }
        }
      }catch{}
    }
    if(!done){ try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-ixa-step4-b-biaya-operasional-2026-12-27'}); }catch{} }
  }catch{}
}
const IXA_STEP4_KEBUTUHAN=['Insentif Relawan','Insentif Harian Penanggung Jawab Satuan Pendidikan','Insentif Kader','BPJS Ketenagakerjaan','Listrik','Air Kemasan Galon','Air PDAM','Air Minum','Gas','BBM','Pulsa','Internet','ATK','Alat Kebersihan','APD','Lain-lain'];
const kataIxaStep4=(teks:string,kata:string)=> new RegExp(`(^|[^a-z])${kata}([^a-z]|$)`).test(teks);
const teksGabungIxaStep4=(v:any)=> [v?.item,v?.itemManual,v?.nama,v?.penerima,v?.label,v?.kategori,v?.jenisInsentif,v?.jenis,v?.jabatan,v?.uraian,v?.keterangan,v?.catatan].map((x:any)=>String(x||'')).join(' ').toLowerCase();
const klasifikasiIxaStep4=(sumber:string,sub:string,teks:string)=>{
  if(sumber==='gajiRelawan') return 'Insentif Relawan';
  if(sumber==='pic'||sub==='PIC Sekolah') return 'Insentif Harian Penanggung Jawab Satuan Pendidikan';
  if(sumber==='kader'||sub==='Kader') return 'Insentif Kader';
  if(teks.includes('bpjs')||teks.includes('ketenagakerjaan')) return 'BPJS Ketenagakerjaan';
  if(teks.includes('listrik')||teks.includes('pln')||teks.includes('token listrik')) return 'Listrik';
  if(teks.includes('galon')||teks.includes('air kemasan')||teks.includes('air galon')) return 'Air Kemasan Galon';
  if(teks.includes('pdam')) return 'Air PDAM';
  if(teks.includes('air minum')||teks.includes('air mineral')||teks.includes('air bersih')||kataIxaStep4(teks,'air')) return 'Air Minum';
  if(kataIxaStep4(teks,'gas')||teks.includes('lpg')||teks.includes('elpiji')) return 'Gas';
  if(kataIxaStep4(teks,'bbm')||teks.includes('bensin')||teks.includes('solar')||teks.includes('pertalite')||teks.includes('pertamax')||teks.includes('bahan bakar')) return 'BBM';
  if(teks.includes('pulsa')) return 'Pulsa';
  if(teks.includes('internet')||teks.includes('wifi')||teks.includes('wi-fi')||teks.includes('kuota')||teks.includes('paket data')||teks.includes('indihome')) return 'Internet';
  if(kataIxaStep4(teks,'atk')||teks.includes('alat tulis')||teks.includes('kertas')||teks.includes('pulpen')||teks.includes('spidol')||teks.includes('tinta')||teks.includes('amplop')||teks.includes('stabilo')||teks.includes('pensil')||teks.includes('penggaris')||teks.includes('fotokopi')||teks.includes('fotocopy')||teks.includes('binder')||teks.includes('lakban')||teks.includes('steples')||teks.includes('staples')) return 'ATK';
  if(teks.includes('kebersihan')||teks.includes('sapu')||teks.includes('deterjen')||teks.includes('sabun')||teks.includes('pembersih')||teks.includes('disinfektan')||teks.includes('karbol')||teks.includes('pewangi')||teks.includes('sikat')||teks.includes('pel lantai')||teks.includes('cairan pel')||teks.includes('keset')||teks.includes('ember')) return 'Alat Kebersihan';
  if(kataIxaStep4(teks,'apd')||teks.includes('alat pelindung')||teks.includes('masker')||teks.includes('sarung tangan')||teks.includes('face shield')||teks.includes('pelindung diri')||teks.includes('sepatu boot')) return 'APD';
  return 'Lain-lain';
};
const isPaidIxaStep4=(v:any)=> ['Lunas','Sudah Dibayar','Dibayar','Sudah Lunas','Terbayar','Sudah Diterima','Diterima','Masuk','Sudah Masuk'].includes(String(v?.statusBayar||v?.status||'').trim());
const subkelompokIxaStep4=(v:any,coll:string)=>{
  if(coll==='sppg_pic_sekolah') return 'PIC Sekolah';
  if(coll==='sppg_insentif_kader') return 'Kader';
  const teks=String(v?.kategori||v?.jabatan||v?.jenisInsentif||v?.jenis||'').toLowerCase();
  if(teks.includes('pic sekolah')) return 'PIC Sekolah';
  if(/(^|[^a-z])kader([^a-z]|$)/.test(teks)) return 'Kader';
  if(String(v?.nama||v?.penerima||v?.label||'').toLowerCase().includes('pic sekolah')) return 'PIC Sekolah';
  return '';
};
const isOperasionalInsentifIxaStep4=(v:any,coll:string)=>{
  const eksplisit=String(v?.kategoriHitung||v?.kategoriSAP||v?.kategoriSap||'').trim().toLowerCase();
  if(eksplisit==='operasional') return true;
  if(eksplisit==='insentif') return false;
  if(coll==='sppg_pic_sekolah'||coll==='sppg_insentif_kader') return true;
  const teks=String(v?.kategori||v?.jabatan||v?.jenisInsentif||v?.jenis||'').toLowerCase();
  if(teks.includes('pic sekolah')||/(^|[^a-z])kader([^a-z]|$)/.test(teks)) return true;
  if(String(v?.nama||v?.penerima||v?.label||'').toLowerCase().includes('pic sekolah')) return true;
  return false;
};
const isGajiPengawasIxaStep4=(v:any,coll:string)=>{
  const norm=(s:any)=>String(s||'').trim().toLowerCase();
  if(coll==='sppg_gaji_ak_ag') return true;
  const eksplisit=norm(v?.kategoriHitung||v?.kategoriSAP||v?.kategoriSap||v?.kategori);
  if(eksplisit.includes('gaji pengawas')) return true;
  return false;
};
export function IxaBiayaOperasional(props:{tanggal:string; totalOperasional:number}){
  const [rows,setRows]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let aktif=true;
    (async()=>{
      setLoading(true);
      try{
        const [ops,reimb,gaji,pic,kader,ins401,ins63551,insMitra,insUmum,bhpIxa,gajiPengawasIxa]=await Promise.all([
          fetchAllLocalIxaStep3('sppg_ops').then((r:any)=>expandBiayaAdminOpsIxa(r||[])).catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_reimb').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_gaji_relawan').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_pic_sekolah').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_insentif_kader').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_insentif_401').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_insentif_63551').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_insentif_mitra').catch(()=>[] as any[]),
          fetchAllLocalIxaStep3('sppg_insentif').catch(()=>[] as any[]), fetchAllLocalIxaStep3('sppg_bhp').catch(()=>[] as any[]), fetchAllLocalIxaStep3('sppg_gaji_ak_ag').catch(()=>[] as any[]),
        ]);
        if(!aktif) return;
        const agg=new Map<string,{total:number;ket:Set<string>}>();
        const tambah=(label:string,amount:number,keterangan:string)=>{
          if(!(amount>0)) return;
          if(!agg.has(label)) agg.set(label,{total:0,ket:new Set<string>()});
          const row=agg.get(label)!; row.total+=amount;
          const ket=String(keterangan||'').trim();
          if(ket) row.ket.add(ket);
        };
        const ketOf=(v:any,pay?:any)=> String(pay?.keterangan||pay?.catatan||v?.keterangan||v?.catatan||'').trim();
        (ops||[]).forEach((rec:any)=>{
          const v=rec.value||{};
          if(String(v.surveyInvoiceId||'')) return;
          if(!isPaidIxaStep4(v)) return;
          if(isoOfIxaStep3(v?.tanggal||v?.tanggalTerima||v?.tanggalBayar||v?.tanggalPembayaran)!==props.tanggal) return;
          tambah(klasifikasiIxaStep4('ops','',teksGabungIxaStep4(v)),numOfIxaStep3(v?.nominal??v?.total??v?.jumlah),ketOf(v));
        });
        (bhpIxa||[]).forEach((rec:any)=>{
          const v=rec.value||{};
          if(!isPaidIxaStep4(v)) return;
          if(isoOfIxaStep3(v?.tanggal||v?.tanggalTerima||v?.tanggalBayar||v?.tanggalPembayaran)!==props.tanggal) return;
          const itemsBhp=Array.isArray(v.items)?v.items:[];
          if(itemsBhp.length){ itemsBhp.forEach((it:any)=>{ const tot=numOfIxaStep3(it?.subtotal??it?.total)||(numOfIxaStep3(it?.qty??it?.jumlah)*numOfIxaStep3(it?.harga??it?.hargaSatuan)); tambah(klasifikasiIxaStep4('ops','',[it?.kategori,it?.nama,it?.namaBarang,it?.item,it?.uraian].map((s:any)=>String(s||'')).join(' ').toLowerCase()+' bhp'),tot,ketOf(v)); }); }
          else tambah(klasifikasiIxaStep4('ops','',teksGabungIxaStep4(v)+' bhp'),numOfIxaStep3(v?.total??v?.nominal??v?.jumlah),ketOf(v));
          const admBhp=numOfIxaStep3(v?.biayaAdmin??v?.biaya_admin??v?.adminBank); if(admBhp>0) tambah('Biaya Admin Bank',admBhp,ketOf(v));
        });
        (gajiPengawasIxa||[]).forEach((rec:any)=>{ const v=rec.value||{}; if(String(v.status||'')!=='Lunas') return; if(isoOfIxaStep3(v?.tanggalBayar||v?.tanggalPembayaran||v?.tanggal)!==props.tanggal) return; const adm=numOfIxaStep3(v?.biayaAdmin??v?.biaya_admin??v?.adminBank); if(adm>0) tambah('Biaya Admin Bank',adm,'Gaji Pengawas '+String(v.nama||'-')); });
        (reimb||[]).forEach((rec:any)=>{
          const v=rec.value||{};
          if(isUnpaidIxaStep3(v)) return;
          if(String(v.kategori||'')==='Bahan Baku') return;
          if(isoOfIxaStep3(v?.tanggal||v?.tanggalTerima||v?.tanggalBayar||v?.tanggalPembayaran)!==props.tanggal) return;
          const total=numOfIxaStep3(v?.total)||(numOfIxaStep3(v?.harga)*numOfIxaStep3(v?.qty));
          tambah(klasifikasiIxaStep4('ops','',teksGabungIxaStep4(v)),total,ketOf(v));
        });
        (gaji||[]).forEach((rec:any)=>{
          const v=rec.value||{};
          if(String(v.status||'')!=='Lunas') return;
          if(isoOfIxaStep3(v?.tanggalBayar||v?.tanggalPembayaran)!==props.tanggal) return;
          const total=numOfIxaStep3(v?.jumlahDiterima??v?.totalDiterima)||(numOfIxaStep3(v?.hariKerja??v?.hariHadir)*numOfIxaStep3(v?.besaranHarian??v?.nominal));
          tambah('Insentif Relawan',total,ketOf(v));
        });
        const insColls:[string,any[]][]=[['sppg_pic_sekolah',pic||[]],['sppg_insentif_kader',kader||[]],['sppg_insentif_401',ins401||[]],['sppg_insentif_63551',ins63551||[]],['sppg_insentif_mitra',insMitra||[]],['sppg_insentif',insUmum||[]]];
        insColls.forEach(([coll,recs])=>{
          (recs||[]).forEach((rec:any)=>{
            const v=rec.value||{};
            if(String(v.status||v.statusBayar||'').trim()==='Dibatalkan') return;
            if(isGajiPengawasIxaStep4(v,coll)) return;
            if(!isOperasionalInsentifIxaStep4(v,coll)) return;
            const sub=subkelompokIxaStep4(v,coll);
            const sumber=coll==='sppg_pic_sekolah'?'pic':coll==='sppg_insentif_kader'?'kader':'ins';
            const teks=teksGabungIxaStep4(v);
            const pays=pembayaranListOfIxaStep3(v);
            if(pays.length){
              pays.forEach((p:any)=>{
                if(isoOfIxaStep3(p?.tanggalBayar||p?.tanggal||'')!==props.tanggal) return;
                tambah(klasifikasiIxaStep4(sumber,sub,teks),numOfIxaStep3(p?.jumlah??p?.amount),ketOf(v,p));
              });
            } else if(isPaidIxaStep4(v)){
              if(isoOfIxaStep3(v?.tanggalBayar||v?.tanggalPembayaran||v?.tanggal)!==props.tanggal) return;
              tambah(klasifikasiIxaStep4(sumber,sub,teks),numOfIxaStep3(v?.totalInsentif??v?.total??v?.jumlahDiterima??v?.nominal??v?.amount),ketOf(v));
            }
          });
        });
        setRows(IXA_STEP4_KEBUTUHAN.map((label:string)=>{ const a=agg.get(label); return {label,total:a?a.total:0,keterangan:a?[...a.ket].join('; '):''}; }));
      }catch{}
      finally{ if(aktif) setLoading(false); }
    })();
    return ()=>{ aktif=false; };
  },[props.tanggal]);
  return <div className="card p-4 mt-4"><h3 className="font-extrabold text-[15px] [overflow-wrap:anywhere]">Rincian Pembelanjaan</h3><h4 className="font-extrabold text-[14px] mt-3 [overflow-wrap:anywhere]">B. Biaya Operasional</h4><div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[760px]"><thead><tr><th className="th">Kebutuhan</th><th className="th text-right">Biaya per Hari (Rp)</th><th className="th">Keterangan</th></tr></thead><tbody>{rows.map((r:any)=><tr key={r.label}><td className="td [overflow-wrap:anywhere]">{r.label}</td><td className="td num" style={{textAlign:'right'}}>{fmtRpIxaStep3(r.total)}</td><td className="td [overflow-wrap:anywhere]">{r.keterangan||''}</td></tr>)}{loading&&<tr><td className="td" colSpan={3}>Memuat data…</td></tr>}<tr><td className="td [overflow-wrap:anywhere]" style={{fontWeight:'700'}}>Total Biaya Operasional</td><td className="td num" style={{textAlign:'right',fontWeight:'700'}}>{fmtRpIxaStep3(props.totalOperasional||0)}</td><td className="td"></td></tr></tbody></table></div><p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Total memakai total operasional harian dari data lama pada tanggal yang dipilih. Baris tanpa data tampil 0 dengan keterangan kosong.</p></div>;
}

// --- Unduhan IX.a lengkap (28/12/2026): TAMBAHAN SAJA ---
// Pemuat rincian untuk file unduhan. Memakai sumber, filter tanggal,
// dedup, dan klasifikasi yang SAMA dengan komponen layar di atas,
// supaya isi file sama dengan layar. Tidak mengubah tampilan layar.
export async function muatRincianPmIxa(fetchAll:any, tanggal:string){
  try{
    const semua:any[]=[];
    for(const coll of ['sppg_daily','sppg_data_harian','sppg_harian']){ try{ const recs=await (fetchAll||fetchAllLocalIxaStep3)(coll).catch(()=>[] as any[]); semua.push(...(recs||[])); }catch{} }
    return agregasiPmStep5(entriHarianPmStep5(semua,tanggal));
  }catch{ return agregasiPmStep5([]); }
}
export async function muatRincianBahanBakuIxa(fetchAll:any, tanggal:string){
  const ambil=fetchAll||fetchAllLocalIxaStep3;
  const [inv,bhp,bast,po,reimb,langsung1,langsung2,langsung3]=await Promise.all([
    ambil('sppg_invoice').catch(()=>[] as any[]),
    ambil('sppg_bhp').catch(()=>[] as any[]),
    ambil('sppg_bast').catch(()=>[] as any[]),
    ambil('sppg_po').catch(()=>[] as any[]),
    ambil('sppg_reimb').catch(()=>[] as any[]),
    ambil('sppg_pembelian_langsung').catch(()=>[] as any[]),
    ambil('sppg_langsung').catch(()=>[] as any[]),
    ambil('sppg_pembelian_bahan_langsung').catch(()=>[] as any[]),
  ]);
  const bastByNo=new Map<string,any>(); const bastById=new Map<string,any>(); const bastByInvoiceNo=new Map<string,any>(); const bastByInvoiceId=new Map<string,any>();
  (bast||[]).forEach((rec:any)=>{ const bv=rec.value||{}; const no=String(bv.no||bv.noBukti||bv.nomorBukti||bv.noBAST||bv.noBast||'').trim().toLowerCase(); if(no&&!bastByNo.has(no)) bastByNo.set(no,bv); const ids=[rec.id,bv.id,bv.idBast,bv.bastId].map((x:any)=>String(x||'').trim().toLowerCase()).filter(Boolean); ids.forEach((id:string)=>{ if(!bastById.has(id)) bastById.set(id,bv); }); const invNo=String(bv.invoiceNo||bv.noInvoice||bv.refNo||bv.refInvoice||bv.noFaktur||'').trim().toLowerCase(); if(invNo&&!bastByInvoiceNo.has(invNo)) bastByInvoiceNo.set(invNo,bv); const invId=String(bv.invoiceId||bv.refId||bv.invoiceRefId||'').trim().toLowerCase(); if(invId&&!bastByInvoiceId.has(invId)) bastByInvoiceId.set(invId,bv); });
  const poByNo=new Map<string,any>(); const poById=new Map<string,any>();
  (po||[]).forEach((rec:any)=>{ const pv=rec.value||{}; const no=String(pv.no||pv.noBukti||pv.noPO||pv.nomor||pv.nomorPO||pv.pi||'').trim().toLowerCase(); if(no&&!poByNo.has(no)) poByNo.set(no,pv); const ids=[rec.id,pv.id,pv.idPO,pv.poId].map((x:any)=>String(x||'').trim().toLowerCase()).filter(Boolean); ids.forEach((id:string)=>{ if(!poById.has(id)) poById.set(id,pv); }); });
  const out:any[]=[]; const seen=new Set<string>();
  const pushItem=(tanggalTx:string,noFaktur:string,noPO:string,supplier:string,nama:string,jumlah:number,satuan:string,harga:number,total:number)=>{
    const namaBersih=String(nama||'').trim(); if(!namaBersih) return; if(!(jumlah>0)&&!(total>0)) return;
    const key=[tanggalTx,String(noFaktur||'').toLowerCase(),String(noPO||'').toLowerCase(),String(supplier||'').toLowerCase(),namaBersih.toLowerCase(),jumlah,String(satuan||'').toLowerCase(),harga,total].join('|');
    if(seen.has(key)) return; seen.add(key);
    out.push({tanggal:tanggalTx,noFaktur:String(noFaktur||'-'),noPO:String(noPO||'-'),supplier:String(supplier||'-'),nama:namaBersih,jumlah,satuan:String(satuan||'-').trim()||'-',harga,total});
  };
  [...(inv||[]),...(bhp||[])].forEach((rec:any)=>{
    const v=rec.value||{};
    if(isSurveyBiayaIxaStep3(v)) return;
    if(!isLunasIxaStep3(v)) return;
    const tglTx=tanggalTransaksiInvoiceIxaStep3(v); if(tglTx!==tanggal) return;
    const noBukti=String(v.no||v.noBukti||v.nomorBukti||'-').trim()||'-';
    const supplier=String(v.supplier||v.namaSupplier||'').trim();
    const refNo=String(v.refNo ?? v.ref_no ?? v.noRef ?? v.bastNo ?? v.noBAST ?? v.noBast ?? v.refBAST ?? v.bastRefNo ?? '').trim().toLowerCase();
    const refId=String(v.refId ?? v.ref_id ?? v.bastId ?? v.idBAST ?? v.bast_id ?? v.bastRefId ?? '').trim().toLowerCase();
    let bastVal:any=null; const piDariInvoice=noBukti.replace(/^INV-/i,'').trim().toLowerCase();
    if(refNo&&bastByNo.has(refNo)) bastVal=bastByNo.get(refNo);
    else if(refId&&bastById.has(refId)) bastVal=bastById.get(refId);
    else if(refNo&&bastByNo.has(`bast-${refNo}`)) bastVal=bastByNo.get(`bast-${refNo}`);
    else if(piDariInvoice&&bastByNo.has(`bast-${piDariInvoice}`)) bastVal=bastByNo.get(`bast-${piDariInvoice}`);
    else if(bastByInvoiceNo.has(noBukti.toLowerCase())) bastVal=bastByInvoiceNo.get(noBukti.toLowerCase());
    else if(rec.id&&bastByInvoiceId.has(String(rec.id).trim().toLowerCase())) bastVal=bastByInvoiceId.get(String(rec.id).trim().toLowerCase());
    let items=bastVal?itemsOfIxaStep3(bastVal):[];
    let poVal:any=null;
    if(!items.length){
      if(bastVal){ const bastPoNo=String(bastVal.poNo ?? bastVal.noPO ?? bastVal.noPo ?? bastVal.po_no ?? bastVal.poRefNo ?? '').trim().toLowerCase(); const bastPoId=String(bastVal.poId ?? bastVal.idPO ?? bastVal.po_id ?? bastVal.poRefId ?? '').trim().toLowerCase(); if(bastPoNo&&poByNo.has(bastPoNo)) poVal=poByNo.get(bastPoNo); else if(bastPoId&&poById.has(bastPoId)) poVal=poById.get(bastPoId); }
      if(!poVal){ const pi=noBukti.replace(/^INV-/i,'').trim().toLowerCase(); if(pi&&poByNo.has(pi)) poVal=poByNo.get(pi); }
      if(poVal) items=itemsOfIxaStep3(poVal);
    }
    if(!items.length) return;
    const supplierFinal=supplier||String(bastVal?.supplier||bastVal?.namaSupplier||poVal?.supplier||poVal?.namaSupplier||'').trim();
    const noPO=poVal?String(poVal.no||poVal.noBukti||poVal.noPO||poVal.nomorPO||'').trim():(bastVal?String(bastVal.poNo||bastVal.noPO||bastVal.noPo||bastVal.po_no||'').trim():'');
    items.forEach((it:any)=>{ const nama=String(it?.nama||it?.namaBarang||it?.namaBahan||it?.item||'').trim(); const jumlah=numOfIxaStep3(it?.diterima ?? it?.qtyDiterima ?? it?.jumlahDiterima ?? it?.qty ?? it?.jumlah ?? it?.banyaknya); const harga=numOfIxaStep3(it?.harga ?? it?.hargaSatuan); const total=numOfIxaStep3(it?.subtotal ?? it?.total) || jumlah*harga; pushItem(tglTx,noBukti,noPO||'-',supplierFinal,nama,jumlah,String(it?.satuan||it?.unit||'-').trim()||'-',harga,total); });
  });
  (reimb||[]).forEach((rec:any)=>{
    const v=rec.value||{};
    if(isDibatalkanIxaStep3(v)) return;
    if(isUnpaidIxaStep3(v)) return;
    if(String(v.kategori||'').trim()!=='Bahan Baku') return;
    if(tanggalUmumIxaStep3(v)!==tanggal) return;
    const noBukti=String(v.no||v.noBukti||'-').trim()||'-';
    const supplier=String(v.supplier||v.namaSupplier||'').trim();
    const items=itemsOfIxaStep3(v);
    if(items.length){ items.forEach((it:any)=>{ const nama=String(it?.nama||it?.namaBarang||it?.namaBahan||it?.item||v.itemManual||v.item||'').trim(); const jumlah=numOfIxaStep3(it?.qty ?? it?.jumlah ?? it?.banyaknya ?? it?.diterima); const harga=numOfIxaStep3(it?.harga ?? it?.hargaSatuan); const total=numOfIxaStep3(it?.subtotal ?? it?.total) || jumlah*harga; pushItem(tanggalUmumIxaStep3(v),noBukti,'-',supplier,nama,jumlah,String(it?.satuan||it?.unit||'-').trim()||'-',harga,total); }); }
    else{ const nama=String(v.itemManual||v.item||'').trim(); const jumlah=numOfIxaStep3(v.qty ?? v.jumlah ?? v.banyaknya) || 1; const harga=numOfIxaStep3(v.harga ?? v.hargaSatuan); const total=numOfIxaStep3(v.total) || jumlah*harga; pushItem(tanggalUmumIxaStep3(v),noBukti,'-',supplier,nama,jumlah,String(v.satuan||v.unit||'-').trim()||'-',harga,total); }
  });
  [...(langsung1||[]),...(langsung2||[]),...(langsung3||[])].forEach((rec:any)=>{
    const v=rec.value||{};
    if(isDibatalkanIxaStep3(v)) return;
    if(isUnpaidIxaStep3(v)) return;
    if(tanggalUmumIxaStep3(v)!==tanggal) return;
    const noBukti=String(v.no||v.noBukti||'-').trim()||'-';
    const supplier=String(v.supplier||v.namaSupplier||'').trim();
    const items=itemsOfIxaStep3(v);
    if(items.length){ items.forEach((it:any)=>{ const nama=String(it?.nama||it?.namaBarang||it?.namaBahan||it?.item||v.namaBahan||v.nama||v.item||'').trim(); const jumlah=numOfIxaStep3(it?.qty ?? it?.jumlah ?? it?.banyaknya ?? it?.diterima); const harga=numOfIxaStep3(it?.harga ?? it?.hargaSatuan); const total=numOfIxaStep3(it?.subtotal ?? it?.total) || jumlah*harga; pushItem(tanggalUmumIxaStep3(v),noBukti,'-',supplier,nama,jumlah,String(it?.satuan||it?.unit||'-').trim()||'-',harga,total); }); }
    else{ const nama=String(v.namaBahan||v.nama||v.item||'').trim(); const jumlah=numOfIxaStep3(v.jumlah ?? v.qty ?? v.banyaknya); const harga=numOfIxaStep3(v.hargaSatuan ?? v.harga); const total=numOfIxaStep3(v.total) || jumlah*harga; pushItem(tanggalUmumIxaStep3(v),noBukti,'-',supplier,nama,jumlah,String(v.satuan||v.unit||'-').trim()||'-',harga,total); }
  });
  return out;
}
export async function muatRincianOperasionalIxa(fetchAll:any, tanggal:string){
  const ambil=fetchAll||fetchAllLocalIxaStep3;
  const [ops,reimb,gaji,pic,kader,ins401,ins63551,insMitra,insUmum,bhpIxa,gajiPengawasIxa]=await Promise.all([
    ambil('sppg_ops').then((r:any)=>expandBiayaAdminOpsIxa(r||[])).catch(()=>[] as any[]),
    ambil('sppg_reimb').catch(()=>[] as any[]),
    ambil('sppg_gaji_relawan').catch(()=>[] as any[]),
    ambil('sppg_pic_sekolah').catch(()=>[] as any[]),
    ambil('sppg_insentif_kader').catch(()=>[] as any[]),
    ambil('sppg_insentif_401').catch(()=>[] as any[]),
    ambil('sppg_insentif_63551').catch(()=>[] as any[]),
    ambil('sppg_insentif_mitra').catch(()=>[] as any[]),
    ambil('sppg_insentif').catch(()=>[] as any[]), ambil('sppg_bhp').catch(()=>[] as any[]), ambil('sppg_gaji_ak_ag').catch(()=>[] as any[]),
  ]);
  const out:any[]=[];
  const pushTx=(tanggalTx:string,noBukti:string,uraian:string,kategori:string,jumlah:number,keterangan:string)=>{
    if(!tanggalTx||tanggalTx!==tanggal) return; if(!(jumlah>0)) return;
    out.push({tanggal:tanggalTx,noBukti:String(noBukti||'-'),uraian:String(uraian||'-'),kategori:String(kategori||'Lain-lain'),jumlah,keterangan:String(keterangan||'')});
  };
  const ketOf=(v:any,pay?:any)=> String(pay?.keterangan||pay?.catatan||v?.keterangan||v?.catatan||'').trim();
  (ops||[]).forEach((rec:any)=>{
    const v=rec.value||{};
    if(String(v.surveyInvoiceId||'')) return;
    if(!isPaidIxaStep4(v)) return;
    const tgl=isoOfIxaStep3(v?.tanggal||v?.tanggalTerima||v?.tanggalBayar||v?.tanggalPembayaran);
    pushTx(tgl,String(v.noBukti||v.no||'-'),String(v.item||v.kategori||'Operasional'),klasifikasiIxaStep4('ops','',teksGabungIxaStep4(v)),numOfIxaStep3(v?.nominal??v?.total??v?.jumlah),ketOf(v));
  });
  (bhpIxa||[]).forEach((rec:any)=>{
    const v=rec.value||{};
    if(!isPaidIxaStep4(v)) return;
    const tgl=isoOfIxaStep3(v?.tanggal||v?.tanggalTerima||v?.tanggalBayar||v?.tanggalPembayaran);
    const itemsBhp=Array.isArray(v.items)?v.items:[];
    if(itemsBhp.length){ itemsBhp.forEach((it:any)=>{ pushTx(tgl,String(v.noBukti||v.no||'-'),String(it?.nama||it?.item||'BHP'),klasifikasiIxaStep4('ops','',teksGabungIxaStep4(v)+' bhp '+String(it?.nama||'')),numOfIxaStep3(it?.subtotal??it?.total)||(numOfIxaStep3(it?.qty??it?.jumlah)*numOfIxaStep3(it?.harga??it?.hargaSatuan)),ketOf(v)); }); }
    else pushTx(tgl,String(v.noBukti||v.no||'-'),String(v.item||v.uraian||'BHP'),klasifikasiIxaStep4('ops','',teksGabungIxaStep4(v)+' bhp'),numOfIxaStep3(v?.total??v?.nominal??v?.jumlah),ketOf(v));
  });
  (gajiPengawasIxa||[]).forEach((rec:any)=>{ const v=rec.value||{}; if(String(v.status||'')!=='Lunas') return; const adm=numOfIxaStep3(v?.biayaAdmin??v?.biaya_admin??v?.adminBank); if(adm>0) pushTx(isoOfIxaStep3(v?.tanggalBayar||v?.tanggalPembayaran||v?.tanggal),String(v.noBukti||v.no||'-')+' / ADM','Biaya Admin Bank — Gaji Pengawas '+String(v.nama||'-'),'Biaya Admin Bank',adm,ketOf(v)); });
  (reimb||[]).forEach((rec:any)=>{
    const v=rec.value||{};
    if(isUnpaidIxaStep3(v)) return;
    if(String(v.kategori||'')==='Bahan Baku') return;
    const tgl=isoOfIxaStep3(v?.tanggal||v?.tanggalTerima||v?.tanggalBayar||v?.tanggalPembayaran);
    const total=numOfIxaStep3(v?.total)||(numOfIxaStep3(v?.harga)*numOfIxaStep3(v?.qty));
    pushTx(tgl,String(v.no||v.noBukti||'-'),String(v.itemManual||v.item||'Reimbursement'),klasifikasiIxaStep4('ops','',teksGabungIxaStep4(v)),total,ketOf(v));
  });
  (gaji||[]).forEach((rec:any)=>{
    const v=rec.value||{};
    if(String(v.status||'')!=='Lunas') return;
    const tgl=isoOfIxaStep3(v?.tanggalBayar||v?.tanggalPembayaran);
    const total=numOfIxaStep3(v?.jumlahDiterima??v?.totalDiterima)||(numOfIxaStep3(v?.hariKerja??v?.hariHadir)*numOfIxaStep3(v?.besaranHarian??v?.nominal));
    pushTx(tgl,String(v.no||v.noBukti||'-'),`Insentif Relawan — ${String(v.nama||'-')}`,'Insentif Relawan',total,ketOf(v));
  });
  const insColls:[string,any[]][]=[['sppg_pic_sekolah',pic||[]],['sppg_insentif_kader',kader||[]],['sppg_insentif_401',ins401||[]],['sppg_insentif_63551',ins63551||[]],['sppg_insentif_mitra',insMitra||[]],['sppg_insentif',insUmum||[]]];
  insColls.forEach(([coll,recs])=>{
    (recs||[]).forEach((rec:any)=>{
      const v=rec.value||{};
      if(String(v.status||v.statusBayar||'').trim()==='Dibatalkan') return;
      if(isGajiPengawasIxaStep4(v,coll)) return;
      if(!isOperasionalInsentifIxaStep4(v,coll)) return;
      const sub=subkelompokIxaStep4(v,coll);
      const sumber=coll==='sppg_pic_sekolah'?'pic':coll==='sppg_insentif_kader'?'kader':'ins';
      const teks=teksGabungIxaStep4(v);
      const nama=String(v.nama||v.penerima||v.label||'-');
      const uraian=v.jenisInsentif?`${nama} (${String(v.jenisInsentif)})`:nama;
      const pays=pembayaranListOfIxaStep3(v);
      if(pays.length){
        pays.forEach((p:any)=>{
          const tgl=isoOfIxaStep3(p?.tanggalBayar||p?.tanggal||'');
          pushTx(tgl,String(v.no||v.noBukti||'-'),uraian,klasifikasiIxaStep4(sumber,sub,teks),numOfIxaStep3(p?.jumlah??p?.amount),ketOf(v,p));
        });
      } else if(isPaidIxaStep4(v)){
        const tgl=isoOfIxaStep3(v?.tanggalBayar||v?.tanggalPembayaran||v?.tanggal);
        pushTx(tgl,String(v.no||v.noBukti||'-'),uraian,klasifikasiIxaStep4(sumber,sub,teks),numOfIxaStep3(v?.totalInsentif??v?.total??v?.jumlahDiterima??v?.nominal??v?.amount),ketOf(v));
      }
    });
  });
  return out;
}
