import React, { useEffect, useState } from 'react';
import type { AnyRec } from './format';
import { fmtRp } from './format';
import { unduhPdfSptjm, ensureRiwayatVersiStep19Sptjm } from './extractPdfSptjm';

const BULAN_NAMA = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function SuratPernyataanTanggungJawabStep1({fetchAll, api}:{fetchAll:(collection:string)=>Promise<AnyRec[]>; api:(action:string,args:any)=>Promise<any>}){
  const [periode, setPeriode] = useState('');
  const [kota, setKota] = useState('SIDOARJO');
  const [tanggalSurat, setTanggalSurat] = useState('');
  const [nomorSurat, setNomorSurat] = useState('');
  const [namaPerwakilan, setNamaPerwakilan] = useState('');
  const [penerimaan, setPenerimaan] = useState('');
  const [pengeluaran, setPengeluaran] = useState('');
  const [saving, setSaving] = useState(false);
  const [pesan, setPesan] = useState('');
  const [pesanError, setPesanError] = useState('');
  const [drafList, setDrafList] = useState<AnyRec[]>([]);
  const [drafLoading, setDrafLoading] = useState(true);
  const [drafError, setDrafError] = useState('');
  const [tandaTanganSaving, setTandaTanganSaving] = useState('');
  const [batalId, setBatalId] = useState('');
  const [batalAlasan, setBatalAlasan] = useState('');
  const [batalError, setBatalError] = useState('');
  const [batalSaving, setBatalSaving] = useState(false);
  const [isiIxcPesan, setIsiIxcPesan] = useState('');
  const [isiIxcSumber, setIsiIxcSumber] = useState('');
  const [isiIxcLoading, setIsiIxcLoading] = useState(false);
  const [cekMap, setCekMap] = useState<Record<string, any>>({});
  const [aktivitasList, setAktivitasList] = useState<AnyRec[]>([]);
  const [aktivitasLoading, setAktivitasLoading] = useState(true);
  const [aktivitasError, setAktivitasError] = useState('');
  const [loadedDrafId, setLoadedDrafId] = useState('');
  const [sppgNama, setSppgNama] = useState('');
  const [pratinjau, setPratinjau] = useState<any|null>(null);
  const [pratinjauPesan, setPratinjauPesan] = useState('');
  const [pratinjauDrafId, setPratinjauDrafId] = useState('');
  const [filterCari, setFilterCari] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [pdfSaving, setPdfSaving] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [otomatisPesan, setOtomatisPesan] = useState('');
  const [otomatisLoading, setOtomatisLoading] = useState(false);
  const [loadedDrafPeriode, setLoadedDrafPeriode] = useState('');
  const periodeLabelDariNilaiAktivitas=(v:any)=>{ const label=String(v?.periodeLabel||'').trim(); if(label) return label; const m=/^(\d{4})-(\d{2})$/.exec(String(v?.periode||'')); if(m) return `${BULAN_NAMA[Number(m[2])-1]||''} ${m[1]}`; return '—'; };
  const muatAktivitas=async()=>{
    setAktivitasLoading(true); setAktivitasError('');
    try{
      const recs=await fetchAll('sppg_sptjm_aktivitas').catch(()=>[] as AnyRec[]);
      const urut=[...(recs||[])].sort((a:any,b:any)=>String(b.created_at||'').localeCompare(String(a.created_at||'')));
      setAktivitasList(urut);
    }catch(e:any){ setAktivitasError(e?.message||'Gagal memuat catatan aktivitas SPTJM'); }
    finally{ setAktivitasLoading(false); }
  };
  const catatAktivitas=async(aksi:string, sumber:any)=>{
    try{
      const now=new Date();
      const waktu=`${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
      const angkaLocal=(v:any)=>{ if(v==null||String(v).trim()==='') return null; const n=Number(v); return isFinite(n)?n:null; };
      const pen=angkaLocal(sumber?.penerimaan??sumber?.jumlahPenerimaan);
      const peng=angkaLocal(sumber?.pengeluaran??sumber?.jumlahPengeluaran);
      const sisaRaw=angkaLocal(sumber?.sisaDana??sumber?.sisa);
      const sisaVal=sisaRaw!=null?sisaRaw:(pen!=null&&peng!=null?pen-peng:null);
      const nama=String(sumber?.namaPerwakilan||sumber?.nama||'').trim()||'—';
      const keterangan=`Nama Perwakilan: ${nama} • Penerimaan: ${pen==null?'—':fmtRp(pen)} • Pengeluaran: ${peng==null?'—':fmtRp(peng)} • Sisa: ${sisaVal==null?'—':fmtRp(sisaVal)}${aksi==='Diisi dari IX.c'?' • sumber IX.c':''}${aksi==='Dibatalkan'&&String(sumber?.alasanPembatalan||'').trim()?` • Alasan Pembatalan: ${String(sumber.alasanPembatalan).trim()}`:''}`;
      const value={waktu, aksi, periode:periodeLabelDariNilaiAktivitas(sumber), periodeNilai:String(sumber?.periode||''), keterangan};
      const kunci=`sptjm-aktivitas-${Date.now()}-${Math.random().toString(36).slice(2,10)}`;
      await api('records.create',{collection:'sppg_sptjm_aktivitas',value,idempotency_key:kunci});
      await muatAktivitas();
    }catch{}
  };

  useEffect(()=>{ (async()=>{
    try{
      const ex=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup=(ex||[]).some((r:any)=>String(r.value?.versi||'')==='Step 1 tambah submenu SURAT PERNYATAAN TANGGUNG JAWAB di bawah Lampiran IX.c');
      if(!dup) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 1 tambah submenu SURAT PERNYATAAN TANGGUNG JAWAB di bawah Lampiran IX.c',perubahan:'Step 1 tambah submenu SURAT PERNYATAAN TANGGUNG JAWAB di bawah Lampiran IX.c, nama submenu saja.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step1-sptj-2026-12-28'});
    }catch{}
    try{
      const ex2=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup2=(ex2||[]).some((r:any)=>String(r.value?.versi||'')==='Step 2 SPTJM isi badan surat statis sesuai Lampiran X.f tanpa angka');
      if(!dup2) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 2 SPTJM isi badan surat statis sesuai Lampiran X.f tanpa angka',perubahan:'Step 2 SPTJM isi badan surat statis sesuai Lampiran X.f tanpa angka, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step2-sptj-2026-12-28'});
    }catch{}
    try{
      const ex3=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup3=(ex3||[]).some((r:any)=>String(r.value?.versi||'')==='Step 3 SPTJM tambah blok tanggal/kota dan tanda tangan placeholder tanpa isi');
      if(!dup3) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 3 SPTJM tambah blok tanggal/kota dan tanda tangan placeholder tanpa isi',perubahan:'Step 3 SPTJM tambah blok tanggal/kota dan tanda tangan placeholder tanpa isi, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step3-sptj-2026-12-28'});
    }catch{}
    try{
      const ex4=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup4=(ex4||[]).some((r:any)=>String(r.value?.versi||'')==='Step 4 SPTJM tambah form isi manual Kota/Tanggal/Nama/Periode/Penerimaan/Pengeluaran dengan Sisa otomatis');
      if(!dup4) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 4 SPTJM tambah form isi manual Kota/Tanggal/Nama/Periode/Penerimaan/Pengeluaran dengan Sisa otomatis',perubahan:'Step 4 SPTJM tambah form isi manual Kota/Tanggal/Nama/Periode/Penerimaan/Pengeluaran dengan Sisa otomatis, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step4-sptj-2026-12-28'});
    }catch{}
    try{
      const ex5=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup5=(ex5||[]).some((r:any)=>String(r.value?.versi||'')==='Step 5 SPTJM tambah daftar draf tersimpan dengan tombol Muat ke Form');
      if(!dup5) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 5 SPTJM tambah daftar draf tersimpan dengan tombol Muat ke Form',perubahan:'Step 5 SPTJM tambah daftar draf tersimpan dengan tombol Muat ke Form, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step5-sptj-2026-12-28'});
    }catch{}
    try{
      const ex6=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup6=(ex6||[]).some((r:any)=>String(r.value?.versi||'')==='Step 6 SPTJM tambah status Ditandatangani - Perwakilan dan Tanggal TTD di daftar draf');
      if(!dup6) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 6 SPTJM tambah status Ditandatangani - Perwakilan dan Tanggal TTD di daftar draf',perubahan:'Step 6 SPTJM tambah status Ditandatangani - Perwakilan dan Tanggal TTD di daftar draf, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step6-sptj-2026-12-28'});
    }catch{}
    try{
      const ex7=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup7=(ex7||[]).some((r:any)=>String(r.value?.versi||'')==='Step 7 SPTJM kunci draf yang sudah ditandatangani di daftar');
      if(!dup7) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 7 SPTJM kunci draf yang sudah ditandatangani di daftar',perubahan:'Step 7 SPTJM kunci draf yang sudah ditandatangani di daftar: draf berstatus Ditandatangani - Perwakilan tampil label Terkunci dan tombol Muat ke Form nonaktif, Batalkan Tanda Tangan tetap aktif untuk mengembalikan ke Draf, form Isi SPTJM tidak dikunci.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step7-sptj-2026-12-28'});
    }catch{}
    try{
      const ex8=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup8=(ex8||[]).some((r:any)=>String(r.value?.versi||'')==='Step 8 SPTJM tambah tombol Isi dari IX.c untuk Periode yang dipilih');
      if(!dup8) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 8 SPTJM tambah tombol Isi dari IX.c untuk Periode yang dipilih',perubahan:'Step 8 SPTJM tambah tombol Isi dari IX.c untuk Periode yang dipilih, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step8-sptj-2026-12-28'});
    }catch{}
    try{
      const ex9=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup9=(ex9||[]).some((r:any)=>String(r.value?.versi||'')==='Step 9 SPTJM tambah catatan aktivitas SPTJM untuk audit');
      if(!dup9) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 9 SPTJM tambah catatan aktivitas SPTJM untuk audit',perubahan:'Step 9 SPTJM tambah catatan aktivitas SPTJM untuk audit, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step9-sptj-2026-12-28'});
    }catch{}
    try{
      const ex10=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup10=(ex10||[]).some((r:any)=>String(r.value?.versi||'')==='Step 10 SPTJM tambah validasi sebelum Simpan dan cegah duplikat Periode');
      if(!dup10) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 10 SPTJM tambah validasi sebelum Simpan dan cegah duplikat Periode',perubahan:'Step 10 SPTJM tambah validasi sebelum Simpan dan cegah duplikat Periode, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step10-sptj-2026-12-28'});
    }catch{}
    try{
      const ex12=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup12=(ex12||[]).some((r:any)=>String(r.value?.versi||'')==='Step 12 SPTJM tambah pratinjau surat lengkap di dalam aplikasi');
      if(!dup12) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 12 SPTJM tambah pratinjau surat lengkap di dalam aplikasi',perubahan:'Step 12 SPTJM tambah pratinjau surat lengkap di dalam aplikasi, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step12-sptj-2026-12-28'});
    }catch{}
    try{
      const ex13=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup13=(ex13||[]).some((r:any)=>String(r.value?.versi||'')==='Step 13 SPTJM tambah status Dibatalkan bukan hapus untuk audit');
      if(!dup13) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 13 SPTJM tambah status Dibatalkan bukan hapus untuk audit',perubahan:'Step 13 SPTJM tambah status Dibatalkan bukan hapus untuk audit, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step13-sptj-2026-12-28'});
    }catch{}
    try{
      const ex14=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup14=(ex14||[]).some((r:any)=>String(r.value?.versi||'')==='Step 14 SPTJM tambah filter dan cari di Daftar Draf untuk audit');
      if(!dup14) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 14 SPTJM tambah filter dan cari di Daftar Draf untuk audit',perubahan:'Step 14 SPTJM tambah filter dan cari di Daftar Draf untuk audit, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step14-sptj-2026-12-28'});
    }catch{}
    try{
      const ex15=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup15=(ex15||[]).some((r:any)=>String(r.value?.versi||'')==='Step 15 SPTJM tambah cek silang dengan IX.c hanya peringatan selisih');
      if(!dup15) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 15 SPTJM tambah cek silang dengan IX.c hanya peringatan selisih',perubahan:'Step 15 SPTJM tambah cek silang dengan IX.c hanya peringatan selisih, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step15-sptj-2026-12-28'});
    }catch{}
    try{
      const ex16=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup16=(ex16||[]).some((r:any)=>String(r.value?.versi||'')==='Step 16 SPTJM tambah ringkasan kecil sesuai filter untuk audit');
      if(!dup16) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 16 SPTJM tambah ringkasan kecil sesuai filter untuk audit',perubahan:'Step 16 SPTJM tambah ringkasan kecil sesuai filter untuk audit, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step16-sptj-2026-12-28'});
    }catch{}
    try{
      const ex17=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup17=(ex17||[]).some((r:any)=>String(r.value?.versi||'')==='Step 17 SPTJM tambah Unduh Excel untuk 1 draf');
      if(!dup17) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 17 SPTJM tambah Unduh Excel untuk 1 draf',perubahan:'Step 17 SPTJM tambah Unduh Excel untuk 1 draf, diminta Pengawas Keuangan.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step17-sptj-2026-12-28'});
    }catch{}
    try{
      const ex26=await fetchAll('sppg_riwayat_versi').catch(()=>[] as AnyRec[]);
      const dup26=(ex26||[]).some((r:any)=>String(r.value?.versi||'')==='Step 26 SPTJM nama, kota, tanggal, penerimaan, pengeluaran dan sisa dana otomatis menarik data yang ada, konsisten dengan Lampiran X.g');
      if(!dup26) await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:'28/12/2026',versi:'Step 26 SPTJM nama, kota, tanggal, penerimaan, pengeluaran dan sisa dana otomatis menarik data yang ada, konsisten dengan Lampiran X.g',perubahan:'Step 26 SPTJM Lampiran X.f nama, kota, tanggal, penerimaan, pengeluaran dan sisa dana otomatis menarik data yang ada, konsisten dengan Lampiran X.g. Nama diambil dari penyerah (Perwakilan pihak penerima Bantuan Pemerintah / Pemilik Fasilitas) kuitansi Lampiran X.g pada periode yang sama, fallback master SPPG / TTD Pengesahan. Kota dari X.g / master SPPG, tanggal default akhir periode, angka dari IX.c / transaksi yang sudah ada. Nilai awal otomatis, masih bisa dikoreksi manual. Kalimat pernyataan, urutan rincian, dan perhitungan lain tidak diubah.',peminta:'Pengawas Keuangan'},idempotency_key:'riwayat-versi-step26-sptj-2026-12-28'});
    }catch{}
    try{ await ensureRiwayatVersiStep19Sptjm(fetchAll,api); }catch{}
  })(); },[]);

  useEffect(()=>{ (async()=>{
    try{
      const st=await fetchAll('sppg_settings').catch(()=>[] as AnyRec[]);
      if(st.length){
        const s=st[0].value||{};
        const kotaDariPengaturan=String(s.kota||s.kotaSurat||s.tempat||s.tempatSurat||s.kotaSppg||'').trim();
        if(kotaDariPengaturan) setKota(kotaDariPengaturan);
        const sppgDariPengaturan=String(s.sppg||s.namaSppg||s.nama||'').trim();
        if(sppgDariPengaturan) setSppgNama(sppgDariPengaturan);
      }
    }catch{}
  })(); },[]);

  const parseAngka=(raw:string)=>{
    const t=String(raw||'').trim();
    if(t==='') return null;
    const n=Number(t);
    return isFinite(n)?n:null;
  };
  const penerimaanNum=parseAngka(penerimaan);
  const pengeluaranNum=parseAngka(pengeluaran);
  const sisa=(penerimaanNum!=null&&pengeluaranNum!=null)?penerimaanNum-pengeluaranNum:null;
  const rupiahAtauStrip=(n:number|null)=> n==null?'Rp —':fmtRp(n);
  const kotaTampil=String(kota||'').trim()||'........';
  const tanggalTampil=(()=>{
    const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tanggalSurat||''));
    if(!m) return '........';
    const day=String(Number(m[3]));
    const bulan=BULAN_NAMA[Number(m[2])-1]||'';
    return `${day} ${bulan}`;
  })();

  const muatDraf=async()=>{
    setDrafLoading(true); setDrafError('');
    try{
      const recs=await fetchAll('sppg_sptjm').catch(()=>[] as AnyRec[]);
      const urut=[...(recs||[])].sort((a:any,b:any)=>String(b.created_at||'').localeCompare(String(a.created_at||'')));
      setDrafList(urut);
    }catch(e:any){ setDrafError(e?.message||'Gagal memuat draf SPTJM'); }
    finally{ setDrafLoading(false); }
  };
  useEffect(()=>{ void muatDraf(); void muatAktivitas(); },[]);
  const teksAtauStrip=(v:any)=>{ const t=String(v??'').trim(); return t||'—'; };
  const angkaAtauNull=(v:any)=>{ if(v==null||String(v).trim()==='') return null; const n=Number(v); return isFinite(n)?n:null; };
  const rupiahDraf=(v:any)=>{ const n=angkaAtauNull(v); return n==null?'—':fmtRp(n); };
  const sisaDraf=(v:any)=>{ const s=angkaAtauNull(v?.sisaDana??v?.sisa); if(s!=null) return fmtRp(s); const pen=angkaAtauNull(v?.penerimaan??v?.jumlahPenerimaan); const peng=angkaAtauNull(v?.pengeluaran??v?.jumlahPengeluaran); if(pen!=null&&peng!=null) return fmtRp(pen-peng); return '—'; };
  const periodeDraf=(v:any)=>{ const label=String(v?.periodeLabel||'').trim(); if(label) return label; const m=/^(\d{4})-(\d{2})$/.exec(String(v?.periode||'')); if(m) return `${BULAN_NAMA[Number(m[2])-1]||''} ${m[1]}`; return '—'; };
  const tanggalDraf=(v:any)=>{ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v?.tanggalSurat||'')); if(m) return `${m[3]}/${m[2]}/${m[1]}`; return teksAtauStrip(v?.tanggalSurat); };
  const tanggalTtdDraf=(v:any)=>{
    const raw=String(v?.tanggalTtd||v?.tanggalTtdISO||'').trim();
    if(!raw) return '—';
    const dd=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
    if(dd) return raw;
    const iso=/^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if(iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
    return raw;
  };
  const sudahDitandatanganiDraf=(v:any)=> String(v?.status||'').trim()==='Ditandatangani - Perwakilan';
  const isDibatalkanDraf=(v:any)=> String(v?.status||'').trim()==='Dibatalkan';
  const statusDraf=(v:any)=>{ const s=String(v?.status||'').trim(); return s||'Draf'; };
  const konfirmasiBatalkan=async(rec:AnyRec)=>{
    if(batalSaving) return;
    const v=rec.value||{};
    if(isDibatalkanDraf(v)||sudahDitandatanganiDraf(v)) return;
    const alasan=String(batalAlasan||'').trim();
    if(!alasan){ setBatalError('Isi Alasan Pembatalan dulu.'); return; }
    setBatalError(''); setBatalSaving(true); setPesan(''); setPesanError('');
    try{
      const valueBaru={...v, status:'Dibatalkan', alasanPembatalan:alasan, tanggalDibatalkan:new Date().toISOString().slice(0,10)};
      await api('records.replace',{collection:'sppg_sptjm',id:rec.id,value:valueBaru});
      await muatDraf();
      await catatAktivitas('Dibatalkan', valueBaru);
      setBatalId(''); setBatalAlasan('');
      setPesan('Draf dibatalkan. Status menjadi Dibatalkan.');
    }catch(e:any){ setBatalError(e?.message||'Gagal membatalkan draf'); }
    finally{ setBatalSaving(false); }
  };
  const toggleTandaTangan=async(rec:AnyRec)=>{
    if(tandaTanganSaving||isDibatalkanDraf(rec.value||{})) return;
    const v=rec.value||{};
    const sudah=sudahDitandatanganiDraf(v);
    setTandaTanganSaving(String(rec.id)); setPesan(''); setPesanError('');
    try{
      const now=new Date();
      const tanggalTtdHariIni=`${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`;
      const tanggalTtdISO=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
      const valueBaru=sudah
        ? {...v, status:'Draf', tanggalTtd:'', tanggalTtdISO:''}
        : {...v, status:'Ditandatangani - Perwakilan', tanggalTtd:tanggalTtdHariIni, tanggalTtdISO:tanggalTtdISO};
      await api('records.replace',{collection:'sppg_sptjm',id:rec.id,value:valueBaru});
      await muatDraf();
      await catatAktivitas(sudah?'Batal Tanda Tangan':'Ditandai Ditandatangani - Perwakilan', valueBaru);
      setPesan(sudah?'Tanda tangan dibatalkan. Status kembali ke Draf.':'Draf ditandai Sudah Ditandatangani - Perwakilan.');
    }catch(e:any){ setPesanError(e?.message||'Gagal mengubah status tanda tangan'); }
    finally{ setTandaTanganSaving(''); }
  };
  const muatKeForm=(rec:AnyRec)=>{
    const v=rec.value||{};
    if(sudahDitandatanganiDraf(v)||isDibatalkanDraf(v)) return;
    setPeriode(String(v.periode||''));
    setKota(String(v.kota||''));
    setTanggalSurat(String(v.tanggalSurat||''));
    setNomorSurat(String(v.nomorSurat||''));
    setNamaPerwakilan(String(v.namaPerwakilan||v.nama||''));
    const pen=angkaAtauNull(v.penerimaan??v.jumlahPenerimaan);
    const peng=angkaAtauNull(v.pengeluaran??v.jumlahPengeluaran);
    setPenerimaan(pen==null?'':String(pen));
    setPengeluaran(peng==null?'':String(peng));
    setLoadedDrafId(String(rec.id||''));
    setLoadedDrafPeriode(String(v.periode||'').slice(0,7));
    void catatAktivitas('Dimuat ke Form', v);
    setPesan('Draf dimuat ke form.');
    setPesanError('');
  };

  const lihatSuratDariForm=()=>{
    if(!String(periode||'').trim()||!String(namaPerwakilan||'').trim()){
      setPratinjau(null);
      setPratinjauPesan('Lengkapi Periode dan Nama Perwakilan dulu untuk pratinjau.');
      return;
    }
    setPratinjauPesan(''); setPratinjauDrafId('');
    const mLbl=/^(\d{4})-(\d{2})$/.exec(String(periode||''));
    const periodeLabel=mLbl?`${BULAN_NAMA[Number(mLbl[2])-1]||''} ${mLbl[1]}`:String(periode||'');
    const mTgl=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tanggalSurat||''));
    const tanggalLabel=mTgl?`${String(Number(mTgl[3]))} ${BULAN_NAMA[Number(mTgl[2])-1]||''}`:'........';
    setPratinjau({
      periodeLabel,
      nomorSurat:String(nomorSurat||'').trim(),
      kota:String(kota||'').trim()||'........',
      tanggalLabel,
      namaPerwakilan:String(namaPerwakilan||'').trim(),
      penerimaanNum:penerimaanNum,
      pengeluaranNum:pengeluaranNum,
      sisaNum:sisa,
      status:'Draf',
      tanggalTtdLabel:'—',
      sumberLabel:'Isi form saat ini',
      periode:String(periode||'').slice(0,7),
    });
  };
  const lihatSuratDariDraf=(rec:AnyRec)=>{
    const v=rec.value||{};
    setPratinjauPesan(''); setPratinjauDrafId(String(rec.id||''));
    const pen=angkaAtauNull(v.penerimaan??v.jumlahPenerimaan);
    const peng=angkaAtauNull(v.pengeluaran??v.jumlahPengeluaran);
    const sisaRaw=angkaAtauNull(v.sisaDana??v.sisa);
    const sisaVal=sisaRaw!=null?sisaRaw:(pen!=null&&peng!=null?pen-peng:null);
    setPratinjau({
      periodeLabel:periodeDraf(v),
      nomorSurat:String(v.nomorSurat||'').trim(),
      kota:teksAtauStrip(v.kota),
      tanggalLabel:tanggalDraf(v),
      namaPerwakilan:teksAtauStrip(v.namaPerwakilan||v.nama),
      penerimaanNum:pen,
      pengeluaranNum:peng,
      sisaNum:sisaVal,
      status:statusDraf(v),
      tanggalTtdLabel:tanggalTtdDraf(v),
      sumberLabel:'Draf tersimpan',
      periode:String(v.periode||'').slice(0,7),
    });
  };

  // Step 15 — Cek silang SPTJM dengan IX.c, HANYA peringatan tampil.
  // Tidak mengubah angka, tidak memblokir Simpan, tidak mengubah status/kunci.
  const ambilIxcUntukPeriode=async(ym:string):Promise<{penerimaan:number;pengeluaran:number;sisa:number}|null>=>{
    if(!/^\d{4}-\d{2}$/.test(String(ym||''))) return null;
    const mLbl=/^(\d{4})-(\d{2})$/.exec(ym);
    const periodeLabel=mLbl?`${BULAN_NAMA[Number(mLbl[2])-1]||''} ${mLbl[1]}`:ym;
    const numOf=(v:any)=>{ const n=Number(v); return isFinite(n)?n:0; };
    const angkaAtauNullLocal=(v:any)=>{ if(v==null||String(v).trim()==='') return null; const n=Number(v); return isFinite(n)?n:null; };
    try{
      const arsip=await fetchAll('sppg_laporan_arsip').catch(()=>[] as AnyRec[]);
      const cocok=(arsip||[]).filter((r:any)=>{
        const v=r.value||{};
        const jenis=String(v.jenis||'');
        if(!jenis.includes('IX.c')) return false;
        const per=String(v.periode||v.periodeLabel||'').trim();
        if(per===ym) return true;
        if(per===periodeLabel) return true;
        const aw=String(v.awal||'').slice(0,7);
        if(aw===ym) return true;
        return false;
      }).sort((a:any,b:any)=>String(b.created_at||'').localeCompare(String(a.created_at||'')));
      if(cocok.length){
        const v=cocok[0].value||{};
        const pen=angkaAtauNullLocal(v.penerimaan??v.totalPenerimaan??v.jumlahPenerimaan);
        const peng=angkaAtauNullLocal(v.totalPengeluaran??v.pengeluaran??v.jumlahPengeluaran);
        if(pen!=null&&peng!=null) return {penerimaan:pen,pengeluaran:peng,sisa:pen-peng};
      }
    }catch{}
    try{
      const awal=`${ym}-01`;
      const akhir=(()=>{ const d=new Date(Number(ym.slice(0,4)),Number(ym.slice(5,7)),0); return `${ym}-${String(d.getDate()).padStart(2,'0')}`; })();
      const inRange=(t:string)=>t>=awal&&t<=akhir;
      const tglOf=(v:any)=>String(v?.tanggal||v?.tanggalTerima||v?.tanggalBayar||v?.tanggalPembayaran||'').slice(0,10);
      const isUnpaid=(v:any)=>['Belum Lunas','Belum Dibayar','Belum Diterima','Belum Masuk','Menunggu','Menunggu Pembayaran','Hutang','Belum Terbayar','Belum','Draft','Belum Disahkan','Belum Lengkap'].includes(String(v?.statusBayar||v?.status||'').trim());
      const isPaid=(v:any)=>['Lunas','Sudah Dibayar','Dibayar','Sudah Lunas','Terbayar','Sudah Diterima','Diterima','Masuk','Sudah Masuk'].includes(String(v?.statusBayar||v?.status||'').trim());
      const pembayaranListOf=(v:any)=>{ const src=v?.pembayaran??v?.pembayaranList??v?.daftarPembayaran??v?.payments??v?.riwayatPembayaran; return Array.isArray(src)?src:[]; };
      let totalTerima=0; let totalKeluar=0; let adaTransaksi=false;
      const danaColls=['sppg_penerimaan_banper','sppg_banper','sppg_penerimaan','sppg_dana_masuk'];
      for(const coll of danaColls){
        try{
          const recs=await fetchAll(coll).catch(()=>[] as AnyRec[]);
          (recs||[]).forEach((r:any)=>{ const v=r.value||{}; if(isUnpaid(v)) return; const no=String(v.no||v.noBukti||'').trim().toUpperCase(); const teks=`${v?.uraian||''} ${v?.keterangan||''}`.toLowerCase(); if(no.startsWith('SALDO-AWAL')||(teks.includes('saldo awal')&&teks.includes('saldo akhir'))) return; const t=tglOf(v); if(!inRange(t)) return; const nominal=numOf(v.penerimaan??v.nominal??v.jumlah??v.total); if(nominal>0){ totalTerima+=nominal; adaTransaksi=true; } });
        }catch{}
      }
      const invBhp=await Promise.all(['sppg_invoice','sppg_bhp'].map((c:string)=>fetchAll(c).catch(()=>[] as AnyRec[])));
      invBhp.flat().forEach((r:any)=>{ const v=r.value||{}; const pays=pembayaranListOf(v); if(pays.length) pays.forEach((p:any)=>{ const t=String(p.tanggalBayar||p.tanggal||'').slice(0,10); if(!inRange(t)) return; const amt=numOf(p.jumlah??p.amount??p.nominal); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); else if(isPaid(v)){ const t=String(v.tanggalBayar||v.tanggal||'').slice(0,10); if(!inRange(t)) return; const amt=Math.max(0,numOf(v.total)-numOf(v.diskon)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } } });
      try{ const ops=await fetchAll('sppg_ops').catch(()=>[] as AnyRec[]); (ops||[]).forEach((r:any)=>{ const v=r.value||{}; if(String(v.surveyInvoiceId||'')) return; if(!isPaid(v)) return; const t=tglOf(v); if(!inRange(t)) return; const amt=numOf(v.nominal??v.total??v.jumlah); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); }catch{}
      try{ const reimb=await fetchAll('sppg_reimb').catch(()=>[] as AnyRec[]); (reimb||[]).forEach((r:any)=>{ const v=r.value||{}; if(isUnpaid(v)) return; const t=tglOf(v); if(!inRange(t)) return; const amt=numOf(v.total)||(numOf(v.harga)*numOf(v.qty)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); }catch{}
      const langsung=await Promise.all(['sppg_pembelian_langsung','sppg_langsung','sppg_pembelian_bahan_langsung'].map((c:string)=>fetchAll(c).catch(()=>[] as AnyRec[])));
      langsung.flat().forEach((r:any)=>{ const v=r.value||{}; if(isUnpaid(v)) return; const t=tglOf(v); if(!inRange(t)) return; const amt=numOf(v.total)||(numOf(v.jumlah)*numOf(v.hargaSatuan)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } });
      try{ const gaji=await fetchAll('sppg_gaji_relawan').catch(()=>[] as AnyRec[]); (gaji||[]).forEach((r:any)=>{ const v=r.value||{}; if(String(v.status||'')!=='Lunas') return; const t=String(v.tanggalBayar||v.tanggalPembayaran||'').slice(0,10); if(!inRange(t)) return; const amt=numOf(v.jumlahDiterima??v.totalDiterima)||(numOf(v.hariKerja??v.hariHadir)*numOf(v.besaranHarian??v.nominal)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); }catch{}
      try{ const akag=await fetchAll('sppg_gaji_ak_ag').catch(()=>[] as AnyRec[]); (akag||[]).forEach((r:any)=>{ const v=r.value||{}; if(String(v.status||'')!=='Lunas') return; const t=String(v.tanggalBayar||'').slice(0,10); if(!inRange(t)) return; const amt=Math.max(0,numOf(v.nominal)-numOf(v.potongan)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); }catch{}
      const insColls=['sppg_insentif_401','sppg_insentif_63551','sppg_insentif_kader','sppg_insentif_mitra','sppg_insentif','sppg_pic_sekolah'];
      const ins=await Promise.all(insColls.map((c:string)=>fetchAll(c).catch(()=>[] as AnyRec[])));
      ins.flat().forEach((r:any)=>{ const v=r.value||{}; if(String(v.status||v.statusBayar||'').trim()==='Dibatalkan') return; const pays=pembayaranListOf(v); if(pays.length) pays.forEach((p:any)=>{ const t=String(p.tanggalBayar||p.tanggal||'').slice(0,10); if(!inRange(t)) return; const amt=numOf(p.jumlah??p.amount); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); else if(isPaid(v)){ const t=String(v.tanggalBayar||v.tanggalPembayaran||v.tanggal||'').slice(0,10); if(!inRange(t)) return; const amt=numOf(v.totalInsentif??v.total??v.jumlahDiterima??v.nominal??v.amount); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } } });
      if(adaTransaksi) return {penerimaan:totalTerima,pengeluaran:totalKeluar,sisa:totalTerima-totalKeluar};
    }catch{}
    return null;
  };
  useEffect(()=>{
    const yms=new Set<string>();
    const ymForm=String(periode||'').slice(0,7);
    if(/^\d{4}-\d{2}$/.test(ymForm)) yms.add(ymForm);
    const ymPrev=String((pratinjau as any)?.periode||'').slice(0,7);
    if(/^\d{4}-\d{2}$/.test(ymPrev)) yms.add(ymPrev);
    yms.forEach((ym)=>{
      if(Object.prototype.hasOwnProperty.call(cekMap,ym)) return;
      (async()=>{ const data=await ambilIxcUntukPeriode(ym).catch(()=>null); setCekMap((p:any)=>({...p,[ym]:data})); })();
    });
  },[periode,pratinjau]);
  const fmtSelisih=(d:number)=>`${d>=0?'+':'-'}Rp ${Math.abs(Math.round(d)).toLocaleString('id-ID')}`;
  const teksCekIxc=(pen:number|null,peng:number|null,sisaVal:number|null,ym:string)=>{
    if(!/^\d{4}-\d{2}$/.test(String(ym||''))) return 'Cek IX.c: Pilih Periode dulu.';
    if(!Object.prototype.hasOwnProperty.call(cekMap,ym)) return 'Cek IX.c: Memuat…';
    const d=cekMap[ym];
    if(!d) return 'Cek IX.c: Belum ada IX.c untuk Periode ini.';
    if(pen==null||peng==null||sisaVal==null) return 'Cek IX.c: —';
    const parts:string[]=[];
    if(pen!==d.penerimaan) parts.push(`Penerimaan ${fmtSelisih(pen-d.penerimaan)}`);
    if(peng!==d.pengeluaran) parts.push(`Pengeluaran ${fmtSelisih(peng-d.pengeluaran)}`);
    if(sisaVal!==d.sisa) parts.push(`Sisa ${fmtSelisih(sisaVal-d.sisa)}`);
    if(parts.length===0) return 'Cek IX.c: Cocok dengan IX.c.';
    return `Cek IX.c: Selisih dengan IX.c: ${parts.join(', ')}.`;
  };

  // Step 26 — Muat otomatis dari data yang ada (dipakai saat Periode dipilih
  // dan lewat tombol "Muat Otomatis dari Data yang Ada").
  // Nama: penyerah (Perwakilan pihak penerima Bantuan Pemerintah / Pemilik
  // Fasilitas) dari kuitansi Lampiran X.g pada periode yang sama — sumber
  // yang SAMA dengan X.g, kuitansi Disetujui didahulukan, lalu yang terbaru.
  // Fallback bila belum ada kuitansi X.g pada periode itu: master SPPG
  // (penerima / perwakilan) lalu TTD Pengesahan (yayasan / perwakilan).
  // Kota: namaKota kuitansi X.g pada periode yang sama, fallback kota master
  // SPPG. Tanggal: Tanggal Surat yang dipilih dipertahankan bila sudah
  // dalam periode ini; bila kosong / dari periode lain, dipakai akhir
  // periode. Angka: ambilIxcUntukPeriode (arsip IX.c, lalu transaksi yang
  // sudah ada). Bila sumber belum ada, field dibiarkan kosong — tidak
  // diisi nama / angka contoh / dummy. Nilai awal otomatis, setelah itu
  // masih bisa dikoreksi manual lewat form.
  const muatOtomatisStep26=async()=>{
    const ym=String(periode||'').slice(0,7);
    if(!/^\d{4}-\d{2}$/.test(ym)){ setOtomatisPesan('Pilih Periode dulu.'); return; }
    if(otomatisLoading) return;
    setOtomatisLoading(true); setOtomatisPesan('');
    try{
      const tglIsoOf=(raw:any)=>{ const s=String(raw||'').trim(); const m=/^(\d{2})\/(\d{2})\/(\d{4})/.exec(s); if(m) return `${m[3]}-${m[2]}-${m[1]}`; if(/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0,10); return ''; };
      const akhirPeriode=(()=>{ const d=new Date(Number(ym.slice(0,4)),Number(ym.slice(5,7)),0); return `${ym}-${String(d.getDate()).padStart(2,'0')}`; })();
      let namaXg=''; let kotaXg='';
      try{
        const xg=await fetchAll('sppg_lampiran_xg_draf').catch(()=>[] as AnyRec[]);
        const dalamPeriode=(xg||[]).map((r:any)=>r.value||{}).filter((v:any)=>tglIsoOf(v.tanggal).slice(0,7)===ym);
        dalamPeriode.sort((a:any,b:any)=>{ const sa=String(a.status||'').toLowerCase().includes('disetujui')?0:1; const sb=String(b.status||'').toLowerCase().includes('disetujui')?0:1; if(sa!==sb) return sa-sb; return tglIsoOf(b.tanggal).localeCompare(tglIsoOf(a.tanggal)); });
        if(dalamPeriode.length){ namaXg=String(dalamPeriode[0].penyerahNama||'').trim(); kotaXg=String(dalamPeriode[0].namaKota||'').trim(); }
      }catch{}
      let namaFallback=''; let kotaFallback='';
      try{
        const st=await fetchAll('sppg_settings').catch(()=>[] as AnyRec[]);
        if(st.length){ const s=st[0].value||{}; const namaKeys=['penerima','namaPenerima','pihakPenerima','namaPihakPenerima','perwakilan','namaPerwakilan','perwakilanYayasanMitra','perwakilanYayasan','perwakilanMitra','perwakilanNama','namaPerwakilanYayasan','yayasan','namaYayasan','ketua','namaKetua','penanggungJawab','namaPenanggungJawab']; for(const k of namaKeys){ const cand=String(s[k]||'').trim(); if(cand){ namaFallback=cand; break; } } kotaFallback=String(s.kota||s.kotaSurat||s.tempat||s.tempatSurat||s.kotaSppg||'').trim(); }
      }catch{}
      if(!namaFallback){
        try{
          const ttd=await fetchAll('sppg_ttd_pengesahan').catch(()=>[] as AnyRec[]);
          for(const r of [...(ttd||[])].reverse()){ const p=r.value?.penandatangan||{}; const cand=String(p.yayasan?.nama||p.pengawas?.nama||'').trim(); if(cand){ namaFallback=cand; break; } }
        }catch{}
      }
      const namaBaru=namaXg||namaFallback;
      const kotaBaru=kotaXg||kotaFallback;
      if(namaBaru) setNamaPerwakilan(namaBaru);
      if(kotaBaru) setKota(kotaBaru);
      if(!String(tanggalSurat||'').trim()||String(tanggalSurat||'').slice(0,7)!==ym) setTanggalSurat(akhirPeriode);
      const data=await ambilIxcUntukPeriode(ym).catch(()=>null);
      if(data){ setPenerimaan(String(data.penerimaan)); setPengeluaran(String(data.pengeluaran)); }
      setOtomatisPesan(`Diisi otomatis dari data yang ada${namaXg?' (Nama & Kota dari Lampiran X.g periode ini)':namaFallback?' (Nama dari master SPPG / TTD Pengesahan — belum ada kuitansi X.g pada periode ini)':''}${data?' (Penerimaan & Pengeluaran dari IX.c / transaksi yang sudah ada)':''}. Masih bisa dikoreksi manual.`);
    }catch(e:any){ setOtomatisPesan(e?.message||'Gagal memuat otomatis'); }
    finally{ setOtomatisLoading(false); }
  };
  // Step 26 — saat Periode dipilih / diganti, isi otomatis untuk SPTJM baru.
  // Draf tersimpan yang dimuat lewat "Muat ke Form" tidak ditimpa: nilainya
  // yang tersimpan dipertahankan sampai Periode diganti ke periode lain.
  useEffect(()=>{
    const ym=String(periode||'').slice(0,7);
    if(!/^\d{4}-\d{2}$/.test(ym)) return;
    if(loadedDrafId&&loadedDrafPeriode===ym) return;
    if(loadedDrafId&&loadedDrafPeriode!==ym){ setLoadedDrafId(''); setLoadedDrafPeriode(''); }
    void muatOtomatisStep26();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[periode]);

  // Step 17 — Unduh Excel untuk 1 draf saja (baca saja: tidak mengubah draf/status/form, tidak menyimpan, tidak menghapus).
  const escapeHtmlSptjm=(s:any)=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const namaFileAmanSptjm=(s:any)=>{ const t=String(s??'').replace(/[\/\\?*:\"<>|]+/g,'-').replace(/\s+/g,' ').trim().replace(/^\.+|\.+$/g,''); return t||'-'; };
  const unduhExcelSatuDraf=async(rec:AnyRec)=>{
    const v=rec?.value||{};
    const pen=angkaAtauNull(v.penerimaan??v.jumlahPenerimaan);
    const peng=angkaAtauNull(v.pengeluaran??v.jumlahPengeluaran);
    const sisaRaw=angkaAtauNull(v.sisaDana??v.sisa);
    const sisaVal=sisaRaw!=null?sisaRaw:(pen!=null&&peng!=null?pen-peng:null);
    const ym=String(v.periode||'').slice(0,7);
    let cekTeks='Cek IX.c: Pilih Periode dulu.';
    if(/^\d{4}-\d{2}$/.test(ym)){
      const d=await ambilIxcUntukPeriode(ym).catch(()=>null);
      if(!d) cekTeks='Cek IX.c: Belum ada IX.c untuk Periode ini.';
      else if(pen==null||peng==null||sisaVal==null) cekTeks='Cek IX.c: —';
      else{
        const parts:string[]=[];
        if(pen!==d.penerimaan) parts.push(`Penerimaan ${fmtSelisih(pen-d.penerimaan)}`);
        if(peng!==d.pengeluaran) parts.push(`Pengeluaran ${fmtSelisih(peng-d.pengeluaran)}`);
        if(sisaVal!==d.sisa) parts.push(`Sisa ${fmtSelisih(sisaVal-d.sisa)}`);
        cekTeks=parts.length===0?'Cek IX.c: Cocok dengan IX.c.':`Cek IX.c: Selisih dengan IX.c: ${parts.join(', ')}.`;
      }
    }
    const dibatalkan=isDibatalkanDraf(v);
    const jabatanRaw=String(v.jabatan||'').trim();
    const jabatan=jabatanRaw||'Perwakilan pihak penerima Bantuan Pemerintah / Pemilik Fasilitas';
    const namaTampil=teksAtauStrip(v.namaPerwakilan||v.nama);
    const kotaTampilDraf=teksAtauStrip(v.kota);
    const rupiahFile=(n:number|null)=>n==null?'—':fmtRp(n);
    const barisInfo=(label:string,nilai:string)=>`<tr><td><b>${escapeHtmlSptjm(label)}</b></td><td>${escapeHtmlSptjm(nilai)}</td></tr>`;
    const html=
      `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><title>SURAT PERNYATAAN TANGGUNG JAWAB</title></head><body>`+
      `<table><tr><td colspan="2"><b>SURAT PERNYATAAN TANGGUNG JAWAB</b></td></tr>`+
      (dibatalkan?`<tr><td colspan="2"><b>Status Dibatalkan — untuk audit. Alasan Pembatalan: ${escapeHtmlSptjm(String(v.alasanPembatalan||'').trim()||'—')}</b></td></tr>`:'')+
      `</table>`+
      `<table border="1"><tbody>`+
      barisInfo('Kota',kotaTampilDraf)+
      barisInfo('Tanggal Surat',tanggalDraf(v))+
      barisInfo('Nomor Surat',teksAtauStrip(v.nomorSurat))+
      barisInfo('Periode',periodeDraf(v))+
      barisInfo('Nama Perwakilan',namaTampil)+
      barisInfo('Jabatan',jabatan)+
      barisInfo('Jumlah Penerimaan',rupiahFile(pen))+
      barisInfo('Jumlah Pengeluaran',rupiahFile(peng))+
      barisInfo('Sisa Dana',rupiahFile(sisaVal))+
      barisInfo('Status Tanda Tangan',statusDraf(v))+
      barisInfo('Tanggal TTD',tanggalTtdDraf(v))+
      barisInfo('Hasil Cek IX.c',cekTeks)+
      (dibatalkan?barisInfo('Status Dibatalkan','Dibatalkan')+barisInfo('Alasan Pembatalan',String(v.alasanPembatalan||'').trim()||'—'):'')+
      `</tbody></table>`+
      `<table><tr><td colspan="2"><b>Isi Badan Surat</b></td></tr>`+
      `<tr><td colspan="2">Saya yang bertandatangan dibawah ini:</td></tr>`+
      `<tr><td colspan="2">Nama : ${escapeHtmlSptjm(namaTampil)}</td></tr>`+
      `<tr><td colspan="2">Jabatan : ${escapeHtmlSptjm(jabatan)}</td></tr>`+
      `<tr><td colspan="2">menyatakan bertanggungjawab secara formal dan material atas penerimaan dan penggunaan dana yang dilaksanakan menggunakan dana APBN T.A 2026 melalui DIPA Badan Gizi Nasional TA 2025, dengan mata anggaran Sebagai Bantuan Pemerintah untuk program Makan Bergizi Gratis. Sebagaimana Surat Pernyataan tanggungjawab penggunaan anggaran Bahan Baku / Operasional beserta bukti-bukti pengeluaran yang sah dengan rincian :</td></tr>`+
      `<tr><td colspan="2">1. Jumlah Penerimaan : ${escapeHtmlSptjm(rupiahFile(pen))}</td></tr>`+
      `<tr><td colspan="2">2. Jumlah Pengeluaran : ${escapeHtmlSptjm(rupiahFile(peng))}</td></tr>`+
      `<tr><td colspan="2">3. Sisa Dana : ${escapeHtmlSptjm(rupiahFile(sisaVal))}</td></tr>`+
      `<tr><td colspan="2">Demikian surat ini saya buat untuk dapat dipertanggungjawabkan sebagaimana mestinya.</td></tr>`+
      `<tr><td colspan="2">${escapeHtmlSptjm(kotaTampilDraf)}, ${escapeHtmlSptjm(tanggalDraf(v))}</td></tr>`+
      `<tr><td colspan="2">Mengetahui</td></tr>`+
      `<tr><td colspan="2">${escapeHtmlSptjm(jabatan)}</td></tr>`+
      `<tr><td colspan="2">( Nama : ${escapeHtmlSptjm(namaTampil)} )</td></tr>`+
      `</table></body></html>`;
    const blob=new Blob(['\ufeff',html],{type:'application/vnd.ms-excel'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=`SPTJM_${namaFileAmanSptjm(periodeDraf(v))}_${namaFileAmanSptjm(v.namaPerwakilan||v.nama)}.xls`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>{ try{ URL.revokeObjectURL(url); }catch{} },1000);
  };

  // Step 19 — Extract PDF untuk 1 draf yang sedang dipratinjau (baca saja, tidak mengubah draf).
  const extractPdfDariPratinjau=async()=>{
    if(pdfSaving) return;
    const rec=drafList.find((r:any)=>String(r.id)===String(pratinjauDrafId));
    if(!rec||!pratinjau){ setPdfError('Pilih draf dulu.'); return; }
    const v=rec.value||{};
    setPdfError(''); setPdfSaving(true);
    try{
      const pen=angkaAtauNull(v.penerimaan??v.jumlahPenerimaan);
      const peng=angkaAtauNull(v.pengeluaran??v.jumlahPengeluaran);
      const sisaRaw=angkaAtauNull(v.sisaDana??v.sisa);
      const sisaVal=sisaRaw!=null?sisaRaw:(pen!=null&&peng!=null?pen-peng:null);
      const ym=String(v.periode||'').slice(0,7);
      let cekTeks='Cek IX.c: Pilih Periode dulu.';
      if(/^\d{4}-\d{2}$/.test(ym)){
        const d=await ambilIxcUntukPeriode(ym).catch(()=>null);
        if(!d) cekTeks='Cek IX.c: Belum ada IX.c untuk Periode ini.';
        else if(pen==null||peng==null||sisaVal==null) cekTeks='Cek IX.c: —';
        else{
          const parts:string[]=[];
          if(pen!==d.penerimaan) parts.push(`Penerimaan ${fmtSelisih(pen-d.penerimaan)}`);
          if(peng!==d.pengeluaran) parts.push(`Pengeluaran ${fmtSelisih(peng-d.pengeluaran)}`);
          if(sisaVal!==d.sisa) parts.push(`Sisa ${fmtSelisih(sisaVal-d.sisa)}`);
          cekTeks=parts.length===0?'Cek IX.c: Cocok dengan IX.c.':`Cek IX.c: Selisih dengan IX.c: ${parts.join(', ')}.`;
        }
      }
      const jabatanRaw=String(v.jabatan||'').trim();
      const jabatan=jabatanRaw||'Perwakilan pihak penerima Bantuan Pemerintah / Pemilik Fasilitas';
      const rupiahFile=(n:number|null)=>n==null?'Rp —':fmtRp(n);
      const namaFile=`SPTJM_${namaFileAmanSptjm(periodeDraf(v))}_${namaFileAmanSptjm(v.namaPerwakilan||v.nama)}.pdf`;
      unduhPdfSptjm({
        sppgNama:String(sppgNama||'SPPG'),
        nomorSurat:String(v.nomorSurat||'').trim(),
        periodeLabel:periodeDraf(v),
        kota:teksAtauStrip(v.kota),
        tanggalLabel:tanggalDraf(v),
        namaPerwakilan:teksAtauStrip(v.namaPerwakilan||v.nama),
        jabatan,
        penerimaanLabel:rupiahFile(pen),
        pengeluaranLabel:rupiahFile(peng),
        sisaLabel:rupiahFile(sisaVal),
        statusTandaTangan:statusDraf(v),
        tanggalTtdLabel:tanggalTtdDraf(v),
        cekIxcTeks:cekTeks,
        dibatalkan:isDibatalkanDraf(v),
        alasanPembatalan:String(v.alasanPembatalan||'').trim(),
        namaFile,
      });
    }catch(e:any){ setPdfError(e?.message||'Gagal membuat PDF'); }
    finally{ setPdfSaving(false); }
  };

  const isiDariIxc=async()=>{
    if(isiIxcLoading) return;
    setIsiIxcPesan(''); setIsiIxcSumber('');
    if(!String(periode||'').trim()){ setIsiIxcPesan('Pilih Periode dulu.'); return; }
    const ym=String(periode).slice(0,7);
    const mLbl=/^(\d{4})-(\d{2})$/.exec(ym);
    const periodeLabel=mLbl?`${BULAN_NAMA[Number(mLbl[2])-1]||''} ${mLbl[1]}`:ym;
    const numOf=(v:any)=>{ const n=Number(v); return isFinite(n)?n:0; };
    const angkaAtauNullLocal=(v:any)=>{ if(v==null||String(v).trim()==='') return null; const n=Number(v); return isFinite(n)?n:null; };
    setIsiIxcLoading(true);
    try{
      // 1) Cari IX.c yang sudah ada di aplikasi (Arsip Laporan IX.c untuk periode ini)
      let ditemukan:{penerimaan:number;pengeluaran:number}|null=null;
      try{
        const arsip=await fetchAll('sppg_laporan_arsip').catch(()=>[] as AnyRec[]);
        const cocok=(arsip||[]).filter((r:any)=>{
          const v=r.value||{};
          const jenis=String(v.jenis||'');
          if(!jenis.includes('IX.c')) return false;
          const per=String(v.periode||v.periodeLabel||'').trim();
          if(per===ym) return true;
          if(per===periodeLabel) return true;
          const aw=String(v.awal||'').slice(0,7);
          if(aw===ym) return true;
          return false;
        }).sort((a:any,b:any)=>String(b.created_at||'').localeCompare(String(a.created_at||'')));
        if(cocok.length){
          const v=cocok[0].value||{};
          const pen=angkaAtauNullLocal(v.penerimaan??v.totalPenerimaan??v.jumlahPenerimaan);
          const peng=angkaAtauNullLocal(v.totalPengeluaran??v.pengeluaran??v.jumlahPengeluaran);
          if(pen!=null&&peng!=null) ditemukan={penerimaan:pen,pengeluaran:peng};
        }
      }catch{}
      // 2) Bila arsip IX.c belum ada, hitung dari transaksi tersimpan untuk bulan IX.c tersebut (logika yang sama dengan Lampiran IX.c)
      if(!ditemukan){
        const awal=`${ym}-01`;
        const akhir=(()=>{ const d=new Date(Number(ym.slice(0,4)),Number(ym.slice(5,7)),0); return `${ym}-${String(d.getDate()).padStart(2,'0')}`; })();
        const inRange=(t:string)=>t>=awal&&t<=akhir;
        const tglOf=(v:any)=>String(v?.tanggal||v?.tanggalTerima||v?.tanggalBayar||v?.tanggalPembayaran||'').slice(0,10);
        const isUnpaid=(v:any)=>['Belum Lunas','Belum Dibayar','Belum Diterima','Belum Masuk','Menunggu','Menunggu Pembayaran','Hutang','Belum Terbayar','Belum','Draft','Belum Disahkan','Belum Lengkap'].includes(String(v?.statusBayar||v?.status||'').trim());
        const isPaid=(v:any)=>['Lunas','Sudah Dibayar','Dibayar','Sudah Lunas','Terbayar','Sudah Diterima','Diterima','Masuk','Sudah Masuk'].includes(String(v?.statusBayar||v?.status||'').trim());
        const pembayaranListOf=(v:any)=>{ const src=v?.pembayaran??v?.pembayaranList??v?.daftarPembayaran??v?.payments??v?.riwayatPembayaran; return Array.isArray(src)?src:[]; };
        let totalTerima=0; let totalKeluar=0; let adaTransaksi=false;
        const danaColls=['sppg_penerimaan_banper','sppg_banper','sppg_penerimaan','sppg_dana_masuk'];
        for(const coll of danaColls){
          try{
            const recs=await fetchAll(coll).catch(()=>[] as AnyRec[]);
            (recs||[]).forEach((r:any)=>{ const v=r.value||{}; if(isUnpaid(v)) return; const no=String(v.no||v.noBukti||'').trim().toUpperCase(); const teks=`${v?.uraian||''} ${v?.keterangan||''}`.toLowerCase(); if(no.startsWith('SALDO-AWAL')||(teks.includes('saldo awal')&&teks.includes('saldo akhir'))) return; const t=tglOf(v); if(!inRange(t)) return; const nominal=numOf(v.penerimaan??v.nominal??v.jumlah??v.total); if(nominal>0){ totalTerima+=nominal; adaTransaksi=true; } });
          }catch{}
        }
        const invBhp=await Promise.all(['sppg_invoice','sppg_bhp'].map((c:string)=>fetchAll(c).catch(()=>[] as AnyRec[])));
        invBhp.flat().forEach((r:any)=>{ const v=r.value||{}; const pays=pembayaranListOf(v); const no=String(v.no||v.noBukti||'-'); if(pays.length) pays.forEach((p:any)=>{ const t=String(p.tanggalBayar||p.tanggal||'').slice(0,10); if(!inRange(t)) return; const amt=numOf(p.jumlah??p.amount??p.nominal); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); else if(isPaid(v)){ const t=String(v.tanggalBayar||v.tanggal||'').slice(0,10); if(!inRange(t)) return; const amt=Math.max(0,numOf(v.total)-numOf(v.diskon)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } } });
        try{ const ops=await fetchAll('sppg_ops').catch(()=>[] as AnyRec[]); (ops||[]).forEach((r:any)=>{ const v=r.value||{}; if(String(v.surveyInvoiceId||'')) return; if(!isPaid(v)) return; const t=tglOf(v); if(!inRange(t)) return; const amt=numOf(v.nominal??v.total??v.jumlah); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); }catch{}
        try{ const reimb=await fetchAll('sppg_reimb').catch(()=>[] as AnyRec[]); (reimb||[]).forEach((r:any)=>{ const v=r.value||{}; if(isUnpaid(v)) return; const t=tglOf(v); if(!inRange(t)) return; const amt=numOf(v.total)||(numOf(v.harga)*numOf(v.qty)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); }catch{}
        const langsung=await Promise.all(['sppg_pembelian_langsung','sppg_langsung','sppg_pembelian_bahan_langsung'].map((c:string)=>fetchAll(c).catch(()=>[] as AnyRec[])));
        langsung.flat().forEach((r:any)=>{ const v=r.value||{}; if(isUnpaid(v)) return; const t=tglOf(v); if(!inRange(t)) return; const amt=numOf(v.total)||(numOf(v.jumlah)*numOf(v.hargaSatuan)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } });
        try{ const gaji=await fetchAll('sppg_gaji_relawan').catch(()=>[] as AnyRec[]); (gaji||[]).forEach((r:any)=>{ const v=r.value||{}; if(String(v.status||'')!=='Lunas') return; const t=String(v.tanggalBayar||v.tanggalPembayaran||'').slice(0,10); if(!inRange(t)) return; const amt=numOf(v.jumlahDiterima??v.totalDiterima)||(numOf(v.hariKerja??v.hariHadir)*numOf(v.besaranHarian??v.nominal)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); }catch{}
        try{ const akag=await fetchAll('sppg_gaji_ak_ag').catch(()=>[] as AnyRec[]); (akag||[]).forEach((r:any)=>{ const v=r.value||{}; if(String(v.status||'')!=='Lunas') return; const t=String(v.tanggalBayar||'').slice(0,10); if(!inRange(t)) return; const amt=Math.max(0,numOf(v.nominal)-numOf(v.potongan)); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); }catch{}
        const insColls=['sppg_insentif_401','sppg_insentif_63551','sppg_insentif_kader','sppg_insentif_mitra','sppg_insentif','sppg_pic_sekolah'];
        const ins=await Promise.all(insColls.map((c:string)=>fetchAll(c).catch(()=>[] as AnyRec[])));
        ins.flat().forEach((r:any)=>{ const v=r.value||{}; if(String(v.status||v.statusBayar||'').trim()==='Dibatalkan') return; const pays=pembayaranListOf(v); if(pays.length) pays.forEach((p:any)=>{ const t=String(p.tanggalBayar||p.tanggal||'').slice(0,10); if(!inRange(t)) return; const amt=numOf(p.jumlah??p.amount); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } }); else if(isPaid(v)){ const t=String(v.tanggalBayar||v.tanggalPembayaran||v.tanggal||'').slice(0,10); if(!inRange(t)) return; const amt=numOf(v.totalInsentif??v.total??v.jumlahDiterima??v.nominal??v.amount); if(amt>0){ totalKeluar+=amt; adaTransaksi=true; } } });
        if(adaTransaksi) ditemukan={penerimaan:totalTerima,pengeluaran:totalKeluar};
      }
      if(!ditemukan){ setIsiIxcPesan('IX.c untuk periode ini belum ditemukan.'); return; }
      setPenerimaan(String(ditemukan.penerimaan));
      setPengeluaran(String(ditemukan.pengeluaran));
      void catatAktivitas('Diisi dari IX.c', {periode: ym, namaPerwakilan, penerimaan: ditemukan.penerimaan, pengeluaran: ditemukan.pengeluaran, sisaDana: ditemukan.penerimaan - ditemukan.pengeluaran});
      setIsiIxcSumber(`Diisi dari IX.c - ${periodeLabel}`);
      setIsiIxcPesan('');
    }catch(e:any){ setIsiIxcPesan(e?.message||'Gagal mengisi dari IX.c'); }
    finally{ setIsiIxcLoading(false); }
  };

  const simpanSptjm=async()=>{
    if(saving) return;
    setPesan(''); setPesanError('');
    // Step 10 — validasi sebelum Simpan (pesan kecil di bawah form, bukan pop-up)
    if(!String(periode||'').trim()){ setPesanError('Pilih Periode dulu.'); return; }
    if(!String(namaPerwakilan||'').trim()){ setPesanError('Isi Nama Perwakilan dulu.'); return; }
    if((penerimaanNum!=null&&penerimaanNum<0)||(pengeluaranNum!=null&&pengeluaranNum<0)){ setPesanError('Penerimaan dan Pengeluaran tidak boleh minus.'); return; }
    if(penerimaanNum==null||pengeluaranNum==null||sisa==null||sisa!==penerimaanNum-pengeluaranNum){ setPesanError('Sisa harus = Penerimaan - Pengeluaran.'); return; }
    // Cegah duplikat Periode: cek daftar draf tersimpan terbaru
    let daftarTerbaru:AnyRec[]=drafList;
    try{
      const terbaru=await fetchAll('sppg_sptjm').catch(()=>[] as AnyRec[]);
      const urutBaru=[...(terbaru||[])].sort((a:any,b:any)=>String(b.created_at||'').localeCompare(String(a.created_at||'')));
      daftarTerbaru=urutBaru;
      setDrafList(urutBaru);
      const ym=String(periode).slice(0,7);
      const duplikat=(urutBaru||[]).find((r:any)=>String(r.value?.periode||'').slice(0,7)===ym && String(r.id)!==String(loadedDrafId||''));
      if(duplikat){ setPesanError('SPTJM untuk periode ini sudah ada. Muat draf yang ada untuk mengubahnya.'); return; }
    }catch{}
    setSaving(true);
    try{
      const periodeLabel=(()=>{
        const m=/^(\d{4})-(\d{2})$/.exec(String(periode||''));
        if(!m) return '';
        return `${BULAN_NAMA[Number(m[2])-1]||''} ${m[1]}`;
      })();
      const value={
        periode:String(periode||''),
        periodeLabel,
        kota:String(kota||'').trim(),
        tanggalSurat:String(tanggalSurat||''),
        nomorSurat:String(nomorSurat||'').trim(),
        namaPerwakilan:String(namaPerwakilan||'').trim(),
        nama:String(namaPerwakilan||'').trim(),
        penerimaan:penerimaanNum,
        jumlahPenerimaan:penerimaanNum,
        pengeluaran:pengeluaranNum,
        jumlahPengeluaran:pengeluaranNum,
        sisaDana:sisa,
        sisa:sisa,
        status:'Draf',
      };
      // Step 10: bila form berisi draf yang dimuat via Muat ke Form, perbarui draf yang sama (bukan duplikat baru)
      const adaLoaded=loadedDrafId?daftarTerbaru.find((r:any)=>String(r.id)===String(loadedDrafId)):null;
      if(loadedDrafId&&adaLoaded&&String(adaLoaded.value?.status||'').trim()==='Dibatalkan'){ setPesanError('Draf ini sudah Dibatalkan dan tidak bisa disimpan lagi.'); return; }
      if(loadedDrafId&&adaLoaded){
        await api('records.replace',{collection:'sppg_sptjm',id:adaLoaded.id,value:{...(adaLoaded.value||{}),...value}});
        setLoadedDrafId(String(adaLoaded.id));
      }else{
        const kunci=`sptjm-draf-${Date.now()}-${Math.random().toString(36).slice(2,10)}`;
        const dibuat:any=await api('records.create',{collection:'sppg_sptjm',value,idempotency_key:kunci});
        if(dibuat&&dibuat.id) setLoadedDrafId(String(dibuat.id));
      }
      setPesan('Draf SPTJM tersimpan.');
      setLoadedDrafPeriode(String(periode||'').slice(0,7));
      await muatDraf();
      await catatAktivitas('Disimpan', value);
    }catch(e:any){ setPesanError(e?.message||'Gagal menyimpan Draf SPTJM'); }
    finally{ setSaving(false); }
  };

  const filterCariNorm = String(filterCari||'').trim().toLowerCase();
  const drafTampil = drafList.filter((rec:any)=>{ const v=rec.value||{}; if(filterStatus==='Belum Ditandatangani' && (sudahDitandatanganiDraf(v)||isDibatalkanDraf(v))) return false; if(filterStatus==='Ditandatangani' && !sudahDitandatanganiDraf(v)) return false; if(filterStatus==='Dibatalkan' && !isDibatalkanDraf(v)) return false; if(filterCariNorm){ const nama=String(v.namaPerwakilan||v.nama||'').toLowerCase(); const perLabel=periodeDraf(v).toLowerCase(); const perVal=String(v.periode||'').toLowerCase(); if(!nama.includes(filterCariNorm) && !perLabel.includes(filterCariNorm) && !perVal.includes(filterCariNorm)) return false; } return true; });
  // Step 16 — Ringkasan kecil sesuai filter aktif, HANYA menampilkan.
  const ringkasanDitandatanganiList = drafTampil.filter((rec:any)=>sudahDitandatanganiDraf(rec.value||{}));
  const ringkasanTotalDraf = drafTampil.length;
  const ringkasanDitandatanganiCount = ringkasanDitandatanganiList.length;
  const ringkasanDibatalkanCount = drafTampil.filter((rec:any)=>isDibatalkanDraf(rec.value||{})).length;
  const ringkasanBelumDitandatanganiCount = ringkasanTotalDraf - ringkasanDitandatanganiCount - ringkasanDibatalkanCount;
  const ringkasanTotalSisaDitandatangani = ringkasanDitandatanganiList.reduce((a:number,rec:any)=>{ const v=rec.value||{}; const s=angkaAtauNull(v?.sisaDana??v?.sisa); if(s!=null) return a+s; const pen=angkaAtauNull(v?.penerimaan??v?.jumlahPenerimaan); const peng=angkaAtauNull(v?.pengeluaran??v?.jumlahPengeluaran); if(pen!=null&&peng!=null) return a+(pen-peng); return a; },0);

  return <section>
    <p className="text-[12px] text-slate-500 [overflow-wrap:anywhere]">Lampiran X.f Pernyataan Tanggung Jawab</p>
    <h2 className="text-xl font-extrabold mt-1 text-center [overflow-wrap:anywhere]">SURAT PERNYATAAN TANGGUNG JAWAB</h2>
    <div className="card p-4 mt-4 max-w-[820px] mx-auto">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Isi SPTJM</h3>
      <div className="grid sm:grid-cols-2 gap-4 mt-4">
        <div><label className="label">Periode</label><input type="month" className="input" value={periode} onChange={e=>setPeriode(e.target.value)} /><p className="text-[11px] text-slate-500 mt-1">Contoh: Desember 2026</p></div>
        <div><label className="label">Nomor Surat (opsional)</label><input className="input" value={nomorSurat} onChange={e=>setNomorSurat(e.target.value)} placeholder="Isi nomor surat bila ada" /></div>
        <div><label className="label">Kota</label><input className="input" value={kota} onChange={e=>setKota(e.target.value)} placeholder="SIDOARJO" /></div>
        <div><label className="label">Tanggal Surat</label><input type="date" className="input" value={tanggalSurat} onChange={e=>setTanggalSurat(e.target.value)} /></div>
        <div><label className="label">Nama Perwakilan</label><input className="input" value={namaPerwakilan} onChange={e=>setNamaPerwakilan(e.target.value)} placeholder="Nama Perwakilan" /></div>
        <div><label className="label">Jumlah Penerimaan (Rp)</label><input type="number" inputMode="numeric" className="input" value={penerimaan} onChange={e=>setPenerimaan(e.target.value)} placeholder="" /></div>
        <div><label className="label">Jumlah Pengeluaran (Rp)</label><input type="number" inputMode="numeric" className="input" value={pengeluaran} onChange={e=>setPengeluaran(e.target.value)} placeholder="" /></div>
        <div className="sm:col-span-2"><label className="label">Sisa Dana (Rp)</label><div className="input bg-slate-50 [overflow-wrap:anywhere]">{sisa==null?'—':fmtRp(sisa)}</div><p className="text-[12px] text-slate-600 mt-1 [overflow-wrap:anywhere]">{teksCekIxc(penerimaanNum,pengeluaranNum,sisa,String(periode||'').slice(0,7))}</p></div>
      </div>
      {pesan && <p className="text-[13px] font-bold text-emerald-700 mt-3 [overflow-wrap:anywhere]">{pesan}</p>}
      {pesanError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{pesanError}</p>}
      <div className="flex flex-wrap gap-2 mt-4"><button type="button" className="btn btn-p" disabled={saving} onClick={simpanSptjm}>{saving?'Menyimpan…':'Simpan SPTJM'}</button><button type="button" className="btn btn-w" disabled={isiIxcLoading||saving} onClick={isiDariIxc}>{isiIxcLoading?'Mengisi…':'Isi dari IX.c'}</button><button type="button" className="btn btn-w" disabled={otomatisLoading||saving} onClick={()=>{ void muatOtomatisStep26(); }}>{otomatisLoading?'Memuat…':'Muat Otomatis dari Data yang Ada'}</button><button type="button" className="btn btn-w" onClick={lihatSuratDariForm}>Lihat Surat</button></div>
      {otomatisPesan && <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">{otomatisPesan}</p>}
      {pratinjauPesan && <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">{pratinjauPesan}</p>}
      {isiIxcPesan && <p className="text-[12px] font-bold text-red-600 mt-2 [overflow-wrap:anywhere]">{isiIxcPesan}</p>}
      {isiIxcSumber && <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">{isiIxcSumber}</p>}
    </div>
    <div className="card p-5 mt-4 max-w-[820px] mx-auto text-[14px] leading-relaxed text-slate-800">
      <p className="[overflow-wrap:anywhere]">Saya yang bertandatangan dibawah ini:</p>
      <div className="mt-3 ml-4 sm:ml-8">
        <p className="[overflow-wrap:anywhere]">Nama&nbsp;&nbsp;: {String(namaPerwakilan||'').trim()||'—'}</p>
        <p className="mt-1 [overflow-wrap:anywhere]">Jabatan&nbsp;&nbsp;: Perwakilan pihak penerima Bantuan Pemerintah / Pemilik Fasilitas</p>
      </div>
      <p className="mt-4 [overflow-wrap:anywhere]">menyatakan bertanggungjawab secara formal dan material atas penerimaan dan penggunaan dana yang dilaksanakan menggunakan dana APBN T.A 2026 melalui DIPA Badan Gizi Nasional TA 2025, dengan mata anggaran Sebagai Bantuan Pemerintah untuk program Makan Bergizi Gratis. Sebagaimana Surat Pernyataan tanggungjawab penggunaan anggaran Bahan Baku / Operasional beserta bukti-bukti pengeluaran yang sah dengan rincian :</p>
      <div className="mt-3 ml-4 sm:ml-8">
        <p className="[overflow-wrap:anywhere]">1. Jumlah Penerimaan&nbsp;&nbsp;: {rupiahAtauStrip(penerimaanNum)}</p>
        <p className="mt-1 [overflow-wrap:anywhere]">2. Jumlah Pengeluaran&nbsp;&nbsp;: {rupiahAtauStrip(pengeluaranNum)}</p>
        <p className="mt-1 [overflow-wrap:anywhere]">3. Sisa Dana&nbsp;&nbsp;: {rupiahAtauStrip(sisa)}</p>
      </div>
      <p className="mt-4 [overflow-wrap:anywhere]">Demikian surat ini saya buat untuk dapat dipertanggungjawabkan sebagaimana mestinya.</p>
      <div className="mt-6 text-right [overflow-wrap:anywhere]">
        <p className="[overflow-wrap:anywhere]">{kotaTampil}, {tanggalTampil} 2026</p>
        <p className="mt-1 [overflow-wrap:anywhere]">Mengetahui</p>
        <p className="mt-1 [overflow-wrap:anywhere]">Perwakilan pihak penerima Bantuan Pemerintah / Pemilik Fasilitas</p>
        <div className="min-h-[72px]" aria-hidden="true" />
        <p className="[overflow-wrap:anywhere]">( Nama : {String(namaPerwakilan||'').trim()||'—'} )</p>
      </div>
    </div>
    {pratinjau && <div className="card p-5 mt-4 max-w-[820px] mx-auto text-[14px] leading-relaxed text-slate-800">
      <div className="text-center">
        <div className="text-[13px] font-extrabold uppercase [overflow-wrap:anywhere]">{sppgNama||'SPPG'}</div>
        <h3 className="text-[15px] font-extrabold uppercase mt-3 [overflow-wrap:anywhere]">SURAT PERNYATAAN TANGGUNG JAWAB</h3>
        <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Nomor: {String(pratinjau.nomorSurat||'').trim()||'-'}</p>
        <div className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Periode: {pratinjau.periodeLabel}</div>
        <div className="text-[12px] text-slate-500 [overflow-wrap:anywhere]">Sumber pratinjau: {pratinjau.sumberLabel}</div>
      </div>
      <p className="mt-4 [overflow-wrap:anywhere]">Saya yang bertandatangan dibawah ini:</p>
      <div className="mt-3 ml-4 sm:ml-8">
        <p className="[overflow-wrap:anywhere]">Nama&nbsp;&nbsp;: {pratinjau.namaPerwakilan}</p>
        <p className="mt-1 [overflow-wrap:anywhere]">Jabatan&nbsp;&nbsp;: Perwakilan pihak penerima Bantuan Pemerintah / Pemilik Fasilitas</p>
      </div>
      <p className="mt-4 [overflow-wrap:anywhere]">menyatakan bertanggungjawab secara formal dan material atas penerimaan dan penggunaan dana yang dilaksanakan menggunakan dana APBN T.A 2026 melalui DIPA Badan Gizi Nasional TA 2025, dengan mata anggaran Sebagai Bantuan Pemerintah untuk program Makan Bergizi Gratis. Sebagaimana Surat Pernyataan tanggungjawab penggunaan anggaran Bahan Baku / Operasional beserta bukti-bukti pengeluaran yang sah dengan rincian :</p>
      <div className="mt-3 ml-4 sm:ml-8">
        <p className="[overflow-wrap:anywhere]">1. Jumlah Penerimaan&nbsp;&nbsp;: {rupiahAtauStrip(pratinjau.penerimaanNum)}</p>
        <p className="mt-1 [overflow-wrap:anywhere]">2. Jumlah Pengeluaran&nbsp;&nbsp;: {rupiahAtauStrip(pratinjau.pengeluaranNum)}</p>
        <p className="mt-1 [overflow-wrap:anywhere]">3. Sisa Dana&nbsp;&nbsp;: {rupiahAtauStrip(pratinjau.sisaNum)}</p>
        <p className="mt-1 text-[12px] text-slate-600 [overflow-wrap:anywhere]">{teksCekIxc(pratinjau.penerimaanNum,pratinjau.pengeluaranNum,pratinjau.sisaNum,String(pratinjau.periode||''))}</p>
      </div>
      <p className="mt-4 [overflow-wrap:anywhere]">Demikian surat ini saya buat untuk dapat dipertanggungjawabkan sebagaimana mestinya.</p>
      <div className="mt-6 text-right [overflow-wrap:anywhere]">
        <p className="[overflow-wrap:anywhere]">{pratinjau.kota}, {pratinjau.tanggalLabel}</p>
        <p className="mt-1 [overflow-wrap:anywhere]">Mengetahui</p>
        <p className="mt-1 [overflow-wrap:anywhere]">Perwakilan pihak penerima Bantuan Pemerintah / Pemilik Fasilitas</p>
        <div className="min-h-[72px]" aria-hidden="true" />
        <p className="[overflow-wrap:anywhere]">( Nama : {pratinjau.namaPerwakilan} )</p>
        <p className="mt-2 [overflow-wrap:anywhere]">Status: {pratinjau.status}</p>
        <p className="[overflow-wrap:anywhere]">Tanggal TTD: {pratinjau.tanggalTtdLabel}</p>
      </div>
      <div className="flex flex-wrap gap-2 mt-4"><button type="button" className="btn btn-w" onClick={()=>{ setPratinjau(null); setPratinjauDrafId(''); setPdfError(''); }}>Tutup Pratinjau</button><button type="button" className="btn btn-w" disabled={!pratinjauDrafId} onClick={()=>{ const rec=drafList.find((r:any)=>String(r.id)===String(pratinjauDrafId)); if(rec) void unduhExcelSatuDraf(rec); }}>Unduh Excel</button><button type="button" className="btn btn-w" disabled={!pratinjauDrafId||pdfSaving} onClick={()=>{ void extractPdfDariPratinjau(); }}>{pdfSaving?'Membuat PDF…':'Extract PDF'}</button>{!pratinjauDrafId && <span className="text-[12px] text-slate-500 [overflow-wrap:anywhere]">Pilih draf dulu.</span>}</div>{pdfError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{pdfError}</p>}
    </div>}
    <div className="card p-4 mt-4 max-w-[820px] mx-auto">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Daftar Draf SPTJM Tersimpan</h3>
      <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Draf yang sudah ditandatangani terkunci. Batalkan tanda tangan dulu untuk mengubahnya.</p>
      <div className="flex flex-wrap gap-3 items-end mt-3"><div className="flex-1 min-w-[180px]"><label className="label">Cari</label><input className="input" value={filterCari} onChange={e=>setFilterCari(e.target.value)} placeholder="Nama Perwakilan / Periode" /></div><div><label className="label">Status</label><select className="input" value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}><option value="Semua">Semua</option><option value="Belum Ditandatangani">Belum Ditandatangani</option><option value="Ditandatangani">Ditandatangani</option><option value="Dibatalkan">Dibatalkan</option></select></div><button type="button" className="btn btn-w" onClick={()=>{ setFilterCari(''); setFilterStatus('Semua'); }}>Atur Ulang Filter</button></div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 mt-3 text-[12.5px]"><div className="rounded-xl border border-slate-200 p-2"><div className="text-[11px] font-bold text-slate-500">Total Draf</div><div className="font-extrabold mt-0.5 num [overflow-wrap:anywhere]">{ringkasanTotalDraf}</div></div><div className="rounded-xl border border-slate-200 p-2"><div className="text-[11px] font-bold text-slate-500">Ditandatangani</div><div className="font-extrabold mt-0.5 num [overflow-wrap:anywhere]">{ringkasanDitandatanganiCount}</div></div><div className="rounded-xl border border-slate-200 p-2"><div className="text-[11px] font-bold text-slate-500">Belum Ditandatangani</div><div className="font-extrabold mt-0.5 num [overflow-wrap:anywhere]">{ringkasanBelumDitandatanganiCount}</div></div><div className="rounded-xl border border-slate-200 p-2"><div className="text-[11px] font-bold text-slate-500">Dibatalkan</div><div className="font-extrabold mt-0.5 num [overflow-wrap:anywhere]">{ringkasanDibatalkanCount}</div></div><div className="rounded-xl border border-slate-200 p-2"><div className="text-[11px] font-bold text-slate-500">Total Sisa (Ditandatangani)</div><div className="font-extrabold mt-0.5 num [overflow-wrap:anywhere]">{fmtRp(ringkasanTotalSisaDitandatangani)}</div></div></div>
      <p className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Sesuai filter yang aktif.</p>
      <p className="text-[12px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Menampilkan {drafTampil.length} dari {drafList.length} draf.</p>
      {drafLoading && <p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Memuat draf…</p>}
      {drafError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{drafError}</p>}
      {!drafLoading && !drafError && drafList.length===0 && <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">Belum ada draf SPTJM tersimpan.</p>}
      {!drafLoading && !drafError && drafList.length>0 && drafTampil.length===0 && <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">Tidak ada draf yang cocok dengan filter.</p>}
      {!drafLoading && drafTampil.length>0 && <div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[820px]"><thead><tr><th className="th">Periode</th><th className="th">Kota</th><th className="th">Tanggal Surat</th><th className="th">Nomor Surat</th><th className="th">Nama Perwakilan</th><th className="th text-right">Jumlah Penerimaan</th><th className="th text-right">Jumlah Pengeluaran</th><th className="th text-right">Sisa Dana</th><th className="th">Status</th><th className="th">Tanggal TTD</th><th className="th">Aksi</th></tr></thead><tbody>{drafTampil.map((rec:any)=>{ const v=rec.value||{}; return <React.Fragment key={rec.id}><tr><td className="td [overflow-wrap:anywhere]">{periodeDraf(v)}</td><td className="td [overflow-wrap:anywhere]">{teksAtauStrip(v.kota)}</td><td className="td whitespace-nowrap">{tanggalDraf(v)}</td><td className="td [overflow-wrap:anywhere]">{teksAtauStrip(v.nomorSurat)}</td><td className="td [overflow-wrap:anywhere]">{teksAtauStrip(v.namaPerwakilan||v.nama)}</td><td className="td num" style={{textAlign:'right'}}>{rupiahDraf(v.penerimaan??v.jumlahPenerimaan)}</td><td className="td num" style={{textAlign:'right'}}>{rupiahDraf(v.pengeluaran??v.jumlahPengeluaran)}</td><td className="td num" style={{textAlign:'right'}}>{sisaDraf(v)}</td><td className="td [overflow-wrap:anywhere]">{statusDraf(v)}{sudahDitandatanganiDraf(v) && <span className="badge ml-2" style={{background:'#fdecec',color:'#dc2626'}}>Terkunci</span>}</td><td className="td whitespace-nowrap">{tanggalTtdDraf(v)}</td><td className="td whitespace-nowrap"><div className="flex flex-wrap gap-2"><button type="button" className="btn btn-p !py-1.5 !px-2 !text-[11px]" disabled={sudahDitandatanganiDraf(v)||isDibatalkanDraf(v)} onClick={()=>muatKeForm(rec)}>{sudahDitandatanganiDraf(v)?'Terkunci':'Muat ke Form'}</button><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={()=>lihatSuratDariDraf(rec)}>Lihat Surat</button><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={()=>{ void unduhExcelSatuDraf(rec); }}>Unduh Excel</button><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" disabled={tandaTanganSaving===String(rec.id)||isDibatalkanDraf(v)} onClick={()=>toggleTandaTangan(rec)}>{tandaTanganSaving===String(rec.id)?'Menyimpan…':sudahDitandatanganiDraf(v)?'Batalkan Tanda Tangan':'Tandai Sudah Ditandatangani'}</button><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" disabled={sudahDitandatanganiDraf(v)||isDibatalkanDraf(v)||batalSaving} onClick={()=>{ setBatalId(String(rec.id)); setBatalAlasan(''); setBatalError(''); }}>Batalkan</button></div>{sudahDitandatanganiDraf(v)&&!isDibatalkanDraf(v)&&<p className="text-[11px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Batalkan tanda tangan dulu.</p>}{batalId===String(rec.id)&&!isDibatalkanDraf(v)&&!sudahDitandatanganiDraf(v)&&<div className="mt-2 rounded-xl border border-slate-200 p-2"><label className="label">Alasan Pembatalan</label><input className="input" value={batalAlasan} onChange={e=>setBatalAlasan(e.target.value)} placeholder="Alasan Pembatalan" />{batalError&&<p className="text-[12px] font-bold text-red-600 mt-2 [overflow-wrap:anywhere]">{batalError}</p>}<div className="flex flex-wrap gap-2 mt-2"><button type="button" className="btn btn-p !py-1.5 !px-2 !text-[11px]" disabled={batalSaving} onClick={()=>konfirmasiBatalkan(rec)}>{batalSaving?'Membatalkan…':'Ya, Batalkan'}</button><button type="button" className="btn btn-w !py-1.5 !px-2 !text-[11px]" onClick={()=>{ setBatalId(''); setBatalAlasan(''); setBatalError(''); }}>Tidak Jadi</button></div></div>}</td></tr>{isDibatalkanDraf(v)&&String(v.alasanPembatalan||'').trim()&&<tr><td className="td [overflow-wrap:anywhere]" colSpan={11}><span className="text-[11px] text-slate-500">Alasan Pembatalan: </span><span className="text-[12px] [overflow-wrap:anywhere]">{String(v.alasanPembatalan)}</span></td></tr>}</React.Fragment>; })}</tbody></table></div>}
    </div>
    <div className="card p-4 mt-4 max-w-[820px] mx-auto">
      <h3 className="font-extrabold text-[14px] [overflow-wrap:anywhere]">Catatan Aktivitas SPTJM</h3>
      {aktivitasLoading && <p className="text-[12px] text-slate-500 mt-3 [overflow-wrap:anywhere]">Memuat aktivitas…</p>}
      {aktivitasError && <p className="text-[13px] font-bold text-red-600 mt-3 [overflow-wrap:anywhere]">{aktivitasError}</p>}
      {!aktivitasLoading && !aktivitasError && aktivitasList.length===0 && <p className="text-[13px] mt-3 [overflow-wrap:anywhere]">Belum ada aktivitas SPTJM.</p>}
      {!aktivitasLoading && aktivitasList.length>0 && <div className="overflow-x-auto scroll-thin mt-3"><table className="w-full min-w-[820px]"><thead><tr><th className="th">Waktu</th><th className="th">Aksi</th><th className="th">Periode</th><th className="th">Keterangan</th></tr></thead><tbody>{aktivitasList.map((rec:any)=>{ const v=rec.value||{}; return <tr key={rec.id}><td className="td whitespace-nowrap">{String(v.waktu||'—')}</td><td className="td [overflow-wrap:anywhere]">{String(v.aksi||'—')}</td><td className="td [overflow-wrap:anywhere]">{String(v.periode||'—')}</td><td className="td [overflow-wrap:anywhere]">{String(v.keterangan||'—')}</td></tr>; })}</tbody></table></div>}
    </div>
  </section>;
}
export default SuratPernyataanTanggungJawabStep1;
