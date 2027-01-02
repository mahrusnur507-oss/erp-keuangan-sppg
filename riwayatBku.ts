import type { AnyRec } from "./format";

// Riwayat Versi BKU — dipindah apa adanya dari App.tsx (pecah file, tanpa ubah isi).
// fetchAll / api diteruskan sebagai parameter, sama seperti modul riwayat lain.

export const ensureRiwayatVersiPerbaikiBkuKosong = async(fetchAll:any, api:any)=>{
  try{
    const targetTanggal='27/12/2026'; const targetVersi='Perbaiki Buku Kas Umum kosong — agregasi dari transaksi lunas yang sudah ada';
    const targetPerubahan='Perbaiki Buku Kas Umum kosong — agregasi dari transaksi lunas yang sudah ada (Dana Masuk, Pembayaran Invoice, Operasional, Gaji Relawan & Keamanan, Gaji Pengawas AK dan AG, Insentif, Reimbursement, Mutasi Bank; fallback Jurnal Umum kas dan Mutasi Bank bila sumber utama kosong). Saldo Awal dari Saldo Awal Tiap Bulan bila ada, bila tidak ada dari transaksi lunas sebelum periode. Halaman selalu tampilkan kop, ringkasan, dan minimal 1 baris Saldo Awal.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-perbaiki-bku-kosong-2026-12-27`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-perbaiki-bku-kosong-2026-12-27`}); }catch{}
  }catch{}
};

export const ensureRiwayatVersiBkuTampilkanSaldoAwal = async(fetchAll:any, api:any)=>{
  try{
    const targetTanggal='27/12/2026'; const targetVersi='BKU tampilkan Saldo Awal';
    const targetPerubahan='BKU tampilkan Saldo Awal dari koleksi sppg_saldo_awal_bulan (field danaAwal / saldoAwalKasBank / totalSaldoAwalKas) sebagai 1 baris Saldo Awal, bukan penerimaan dan bukan transaksi. Saldo Akhir = Saldo Awal bila belum ada transaksi.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as AnyRec[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===targetTanggal && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup) return;
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-bku-tampilkan-saldo-awal-2026-12-27`}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; }
        }
      }catch{}
    }
    try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:`riwayat-versi-bku-tampilkan-saldo-awal-2026-12-27`}); }catch{}
  }catch{}
};
