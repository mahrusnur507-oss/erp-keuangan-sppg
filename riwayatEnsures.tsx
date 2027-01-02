import { api, fetchAll } from "./core";
import type { AnyRec } from "./format";
// Dipindah dari App.tsx tanpa ubah logika (isi persis sama).
// Hanya fungsi ensure Riwayat Versi idempotent yang dipindah ke sini.
export const ensureRiwayatVersiSembunyikanNeracaAslap = async()=>{
  try{
    const targetTanggal='28/12/2026'; const targetVersi='Sembunyikan Neraca Ringkas / data keuangan dari Dashboard ASLAP, data tidak dihapus';
    const targetPerubahan='Sembunyikan Neraca Ringkas / data keuangan dari Dashboard ASLAP, data tidak dihapus. Dashboard ASLAP hanya tampil Periode (Bulan), tombol Tampilkan / Bulan Berjalan, Data Harian PM, Rekapitulasi PM, dan ringkasan jumlah PM. Peran Kepala SPPG, Pengawas Keuangan, Pengawas Gizi, dan Admin tetap menampilkan Neraca Ringkas seperti semula.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)==='2026-12-28' && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-sembunyikan-neraca-aslap-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-sembunyikan-neraca-aslap-2026-12-28`}); }catch{}
  }catch{}
};
export const ensureRiwayatVersiSembunyikanLabaRugiAslap = async()=>{
  try{
    const targetTanggal='28/12/2026'; const targetVersi='Sembunyikan Laba Rugi Ringkas dan baris Cek Kewajiban + Dana/Ekuitas dari Dashboard ASLAP, data tidak dihapus';
    const targetPerubahan='Sembunyikan Laba Rugi Ringkas dan baris Cek Kewajiban + Dana/Ekuitas dari Dashboard ASLAP, data tidak dihapus. Dashboard ASLAP hanya tampil Periode, tombol Tampilkan / Bulan Berjalan, Data Harian PM, Rekapitulasi PM, dan ringkasan jumlah PM. Peran lain tetap menampilkan blok keuangan seperti semula.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)==='2026-12-28' && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-sembunyikan-laba-rugi-aslap-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-sembunyikan-laba-rugi-aslap-2026-12-28`}); }catch{}
  }catch{}
};
export const ensureRiwayatVersiHapusPmKecilBesarSps = async()=>{
  try{
    const targetTanggal='2026-12-27'; const targetVersi='Hapus PM Kecil/Besar dari Form Arsip SPS';
    const targetPerubahan='Form Penetapan SPS di Arsip Dokumen tidak lagi menampilkan PM Kecil dan PM Besar, data lama tetap tersimpan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-hapus-pm-kecil-besar-sps-2026-12-27`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-hapus-pm-kecil-besar-sps-2026-12-27`}); }catch{}
  }catch{}
};
export const ensureRiwayatVersiDaftarSekolahSpsTotalPm = async()=>{
  try{
    const targetTanggal='2026-12-27'; const targetVersi='Daftar Sekolah SPS Jadi 1 Kolom Total PM';
    const targetPerubahan='Daftar sekolah di form Penetapan SPS Arsip Dokumen diganti dari 2 angka kecil/besar menjadi 1 kolom Total PM per sekolah.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-daftar-sekolah-sps-total-pm-2026-12-27`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-daftar-sekolah-sps-total-pm-2026-12-27`}); }catch{}
  }catch{}
};
export const ensureRiwayatVersiUrutkanMenuPengawasKeuangan = async()=>{
  try{
    const targetTanggal='2026-12-27'; const targetVersi='Urutkan Menu Pengawas Keuangan';
    const targetPerubahan='Urutan menu Pengawas Keuangan diatur: Saldo Awal Tiap Bulan, Dana Masuk, Daftar Invoice, Reimbursement/Penggantian, Biaya Operasional, Gaji Pengawas AK dan AG.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-urutkan-menu-pengawas-keuangan-2026-12-27`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-urutkan-menu-pengawas-keuangan-2026-12-27`}); }catch{}
  }catch{}
};
export const ensureRiwayatVersiHapusAuditInternal = async()=>{
  try{
    const targetTanggal='2026-12-27'; const targetVersi='Hapus Menu Audit Internal';
    const targetPerubahan='Menu Audit Internal dan sub menunya dihapus dari tampilan, data lama tetap tersimpan dan tidak dihapus.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-hapus-audit-internal-2026-12-27`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-hapus-audit-internal-2026-12-27`}); }catch{}
  }catch{}
};
export const ensureRiwayatVersiSembunyikanSemuaGantiPeran = async()=>{
  try{
    const targetTanggal='31/12/2026'; const targetVersi='Sembunyikan semua tombol Ganti Peran di semua peran';
    const targetPerubahan='Sembunyikan semua tombol Ganti Peran di semua peran (header, Dashboard, dan semua tampilan peran). Dropdown Peran (Peran: Dashboard / Peran: Pengawas Keuangan) tetap berfungsi sebagai satu-satunya pengalih peran. Tidak ada menu, tombol lain, tata letak, atau data yang diubah.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='31/12/2026'||t==='2026-12-31') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-sembunyikan-semua-ganti-peran-2026-12-31`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-sembunyikan-semua-ganti-peran-2026-12-31`}); }catch{}
  }catch{}
};
