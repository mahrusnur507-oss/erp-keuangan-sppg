// Step 30a-refactor: catat Riwayat Versi pecah App.tsx jadi modul kecil tanpa ubah fitur.
// Idempotent: entri ditambah sekali saja, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiStep30aRefactor(fetchAll:any, api:any){
  try{
    const targetTanggal='28/12/2026';
    const targetVersi='Step 30a-refactor';
    const targetPerubahan='Step 30a-refactor, pecah App.tsx jadi modul kecil tanpa ubah fitur, agar build bisa jalan lagi.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal.slice(6,10)+'-'+targetTanggal.slice(3,5)+'-'+targetTanggal.slice(0,2) || String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal ? String(v.versi||v.namaVersi||'')===targetVersi : String(v.tanggal||v.tanggalVersi||'').slice(0,10)==='2026-12-28' && String(v.versi||v.namaVersi||'')===targetVersi; });
        const dup2=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='28/12/2026'||t==='2026-12-28') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup||dup2) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30a-refactor-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30a-refactor-2026-12-28`}); }catch{}
  }catch{}
}
// Step 30b-refactor: catat Riwayat Versi pecah satu modul helper lagi tanpa ubah fitur.
// Idempotent: entri ditambah sekali saja, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiStep30bRefactor(fetchAll:any, api:any){
  try{
    const targetTanggal='28/12/2026';
    const targetVersi='Step 30b-refactor';
    const targetPerubahan='Step 30b-refactor, pecah satu modul helper lagi tanpa ubah fitur.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='28/12/2026'||t==='2026-12-28') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30b-refactor-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30b-refactor-2026-12-28`}); }catch{}
  }catch{}
}
// Step 30c-refactor: catat Riwayat Versi pecah satu modul helper lagi tanpa ubah fitur.
// Idempotent: entri ditambah sekali saja, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiStep30cRefactor(fetchAll:any, api:any){
  try{
    const targetTanggal='28/12/2026';
    const targetVersi='Step 30c-refactor';
    const targetPerubahan='Step 30c-refactor, pecah satu modul helper lagi tanpa ubah fitur.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='28/12/2026'||t==='2026-12-28') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30c-refactor-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30c-refactor-2026-12-28`}); }catch{}
  }catch{}
}
// Step 30d-refactor: catat Riwayat Versi pecah satu modul helper lagi tanpa ubah fitur.
// Idempotent: entri ditambah sekali saja, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiStep30dRefactor(fetchAll:any, api:any){
  try{
    const targetTanggal='28/12/2026';
    const targetVersi='Step 30d-refactor';
    const targetPerubahan='Step 30d-refactor, pecah satu modul helper lagi tanpa ubah fitur.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='28/12/2026'||t==='2026-12-28') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30d-refactor-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30d-refactor-2026-12-28`}); }catch{}
  }catch{}
}
// Step 30e-refactor: catat Riwayat Versi pecah satu modul helper lagi tanpa ubah fitur.
// Idempotent: entri ditambah sekali saja, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiStep30eRefactor(fetchAll:any, api:any){
  try{
    const targetTanggal='28/12/2026';
    const targetVersi='Step 30e-refactor';
    const targetPerubahan='Step 30e-refactor, pecah satu modul helper lagi tanpa ubah fitur.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='28/12/2026'||t==='2026-12-28') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30e-refactor-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30e-refactor-2026-12-28`}); }catch{}
  }catch{}
}
// Step 30f-refactor: catat Riwayat Versi pecah satu modul helper lagi tanpa ubah fitur.
// Idempotent: entri ditambah sekali saja, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiStep30fRefactor(fetchAll:any, api:any){
  try{
    const targetTanggal='28/12/2026';
    const targetVersi='Step 30f-refactor';
    const targetPerubahan='Step 30f-refactor, pecah satu modul helper lagi tanpa ubah fitur.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='28/12/2026'||t==='2026-12-28') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30f-refactor-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30f-refactor-2026-12-28`}); }catch{}
  }catch{}
}
// Step 30g-refactor: catat Riwayat Versi pecah satu modul helper lagi tanpa ubah fitur.
// Idempotent: entri ditambah sekali saja, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiStep30gRefactor(fetchAll:any, api:any){
  try{
    const targetTanggal='28/12/2026';
    const targetVersi='Step 30g-refactor';
    const targetPerubahan='Step 30g-refactor, pecah satu modul helper lagi tanpa ubah fitur.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='28/12/2026'||t==='2026-12-28') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30g-refactor-2026-12-28`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-step30g-refactor-2026-12-28`}); }catch{}
  }catch{}
}
