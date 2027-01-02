import { api, fetchAll } from "./core";
import type { AnyRec } from "./format";

// Riwayat Versi 31/12/2026 — Pecah modul agar build jalan lagi, tanpa ubah tampilan dan data.
// Idempotent: entri ditambah sekali saja, data lama tidak dihapus/diubah/di-reset.
export const ensureRiwayatVersiPecahModul = async () => {
  try {
    const targetTanggal = '31/12/2026';
    const targetVersi = 'Pecah modul agar build jalan lagi, tanpa ubah tampilan dan data';
    const targetPerubahan = 'Pecah modul App.tsx menjadi modul-modul yang lebih kecil (blok PATEN anti-scroll-jump dipindah utuh ke patenScroll.ts) agar total App.tsx di bawah batas build. Tampilan, layout, warna, font, menu, nama kolom, rumus, fungsi, dan data tidak diubah. Data lama tidak dihapus, database tidak di-reset, tidak ada fitur baru.';
    const targetPeminta = 'Pengawas Keuangan';
    const candidates = ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi'];
    for (const coll of candidates) {
      try {
        const existing = await fetchAll(coll).catch(() => [] as AnyRec[]);
        const dup = (existing || []).some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '31/12/2026' || t === '2026-12-31') && String(v.versi || v.namaVersi || '') === targetVersi; });
        if (dup) return;
        if (existing.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-pecah-modul-build-jalan-lagi-2026-12-31' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: targetTanggal, versi: targetVersi, perubahan: targetPerubahan, peminta: targetPeminta }, idempotency_key: 'riwayat-versi-pecah-modul-build-jalan-lagi-2026-12-31' }); } catch {}
  } catch {}
};

// Dipindah utuh dari App.tsx (pecah modul 31/12/2026), isi persis sama.
export const ensureRiwayatVersiAcuanSpsTerbaru = async()=>{
  try{
    const targetTanggal='2026-12-27'; const targetVersi='Acuan PM Data Harian pakai SPS terbaru yang berlaku pada tanggal distribusi';
    const targetPerubahan='Acuan PM Data Harian pakai SPS terbaru yang berlaku pada tanggal distribusi: SPS dengan Tanggal Efektif paling besar tapi masih <= Tanggal Distribusi, berlaku sampai sehari sebelum Tanggal Efektif SPS berikutnya; SPS terbaru berlaku sampai ada SPS baru. Kalau tanggal distribusi lebih awal dari semua Tanggal Efektif, pakai SPS paling awal. Kartu Acuan menampilkan Nomor Surat, Tanggal Surat, Periode Efektif, dan Total PM Ditetapkan dari SPS terpilih; PM Ditetapkan per sekolah dan realisasi awal memakai SPS terpilih.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-acuan-sps-terbaru-2026-12-27`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-acuan-sps-terbaru-2026-12-27`}); }catch{}
  }catch{}
};
export const ensureRiwayatVersiDataHarianPm = async()=>{
  try{
    const targetTanggal='2026-12-27'; const targetVersi='Sesuaikan Form Data Harian PM';
    const targetPerubahan='Sesuaikan form Data Harian PM: PM Ditetapkan otomatis dari Arsip, realisasi PM Kecil/Besar, Uji Di KPM, hapus kolom Menu.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-data-harian-pm-2026-12-27`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-data-harian-pm-2026-12-27`}); }catch{}
  }catch{}
};
// Riwayat Versi 31/12/2026 — Data Harian PM ASLAP: Realisasi dikosongkan isi manual.
export const ensureRiwayatVersiRealisasiKosongAslap = async()=>{
  try{
    const targetTanggal='31/12/2026'; const targetVersi='Data Harian PM ASLAP — Realisasi dikosongkan isi manual';
    const targetPerubahan='Data Harian PM ASLAP saja: PM Kecil Realisasi dan PM Besar Realisasi default kosong (""), bukan 0, bukan salin PM Ditetapkan. Simpan dengan Realisasi kosong tetap berhasil. Total tampil "-" bila keduanya kosong. PM Ditetapkan tetap ikut SPS/RAP. Kolom Jenjang tetap disembunyikan. Rumus Pagu tidak diubah. Data lama tidak dihapus.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='31/12/2026'||t==='2026-12-31'||t.slice(0,10)==='2026-12-31') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-realisasi-kosong-aslap-2026-12-31`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-realisasi-kosong-aslap-2026-12-31`}); }catch{}
  }catch{}
};
export const ensureRiwayatVersiGabungPmDitetapkan = async()=>{
  try{
    const targetTanggal='2026-12-27'; const targetVersi='Gabung PM Kecil Ditetapkan + PM Besar Ditetapkan jadi 1 kolom PM Ditetapkan';
    const targetPerubahan='Gabung PM Kecil Ditetapkan + PM Besar Ditetapkan jadi 1 kolom PM Ditetapkan di tabel Data Harian PM. Nilai PM Ditetapkan = PM Kecil Ditetapkan + PM Besar Ditetapkan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-gabung-pm-ditetapkan-2026-12-27`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-gabung-pm-ditetapkan-2026-12-27`}); }catch{}
  }catch{}
};
