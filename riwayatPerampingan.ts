// Riwayat Versi 27/12/2026: hanya pindah posisi submenu Buku Bantu Bahan Pangan ke bawah Buku Kas Umum. Idempotent, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiPindahBukuBantuBahanPangan(fetchAll:any, api:any){
  try{
    const targetTanggal='27/12/2026'; const targetVersi='Pindah Buku Bantu Bahan Pangan di bawah Buku Kas Umum';
    const targetPerubahan='Hanya pindah posisi submenu Buku Bantu Bahan Pangan ke bawah Buku Kas Umum di menu Laporan. Isi, filter, tabel, total, rumus, data, Unduh Excel, pengesahan, dan semua fitur Buku Bantu Bahan Pangan tetap sama. Data lama tidak dihapus/diubah, tidak ada reset database.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='27/12/2026'||t==='2026-12-27') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-pindah-buku-bantu-bahan-pangan-bawah-buku-kas-umum-2026-12-27'}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-pindah-buku-bantu-bahan-pangan-bawah-buku-kas-umum-2026-12-27'}); }catch{}
  }catch{}
}
export async function ensureRiwayatVersiPerampinganKode(fetchAll:any, api:any){
  try{
    const targetTanggal='27/12/2026';
    const targetVersi='Perampingan kode tanpa ubah fitur';
    const targetPerubahan='Pecah file sumber jadi modul lebih kecil supaya build lolos. Tampilan, rumus, dan data tetap sama.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='27/12/2026'||t==='2026-12-27') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-perampingan-kode-2026-12-27'}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-perampingan-kode-2026-12-27'}); }catch{}
  }catch{}
}
