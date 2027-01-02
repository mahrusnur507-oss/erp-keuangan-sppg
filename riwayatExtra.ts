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
async function ensureRiwayat(tg:string, vs:string, pb:string, pm:string, key:string){
  try{
    for(const coll of ['sppg_riwayat_versi','sppg_riwayat','riwayat_versi']){
      try{
        const ex=await fetchAllLocal(coll).catch(()=>[] as any[]);
        if(ex.some((r:any)=>{ const v=r.value||{}; return String(v.tanggal||v.tanggalVersi||'').slice(0,10)===tg && String(v.versi||v.namaVersi||'')===vs; })) return;
        if(ex.length>0){ try{ await apiLocal('records.create',{collection:coll,value:{tanggal:tg,versi:vs,perubahan:pb,peminta:pm},idempotency_key:key}); return; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')) return; } }
      }catch{}
    }
    try{ await apiLocal('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:tg,versi:vs,perubahan:pb,peminta:pm},idempotency_key:key}); }catch{}
  }catch{}
}
export const ensureRiwayatVersiBlankAslap = async()=>{ await ensureRiwayat('2026-12-27','Perbaikan Blank ASLAP','Perbaiki blank putih saat ganti peran ASLAP dan amankan rendering menu ASLAP.','Pengawas Keuangan','riwayat-versi-blank-aslap-2026-12-27'); };
export const ensureRiwayatVersiIsiAslap = async()=>{ await ensureRiwayat('2026-12-27','Perbaikan Isi Halaman ASLAP','Perbaiki bagian halaman ASLAP yang gagal dimuat supaya isi halaman tampil tanpa pesan error.','Pengawas Keuangan','riwayat-versi-isi-aslap-2026-12-27'); };
export const ensureRiwayatVersiTotalErrorAslap = async()=>{ await ensureRiwayat('2026-12-27','Perbaikan Total Error ASLAP','Hapus komponen halaman ASLAP yang gagal dimuat dan ganti halaman awal ASLAP dengan tampilan sederhana tanpa komponen rawan error.','Pengawas Keuangan','riwayat-versi-total-error-aslap-2026-12-27'); };
export const ensureRiwayatVersiPengawasGizi3Menu = async()=>{ await ensureRiwayat('2026-12-27','Pengawas Gizi Hanya 3 Menu','Sidebar Pengawas Gizi hanya tampilkan Master Bahan Baku, Menu Harian, Rekap Menu.','Pengawas Keuangan','riwayat-versi-pengawas-gizi-3-menu-2026-12-27'); };
export const ensureRiwayatVersiHapusInsentif = async()=>{ await ensureRiwayat('2026-12-27','Hapus Menu Pembayaran Insentif dan Bersihkan Menu Tidak Tampil','Menu Pembayaran Insentif dihapus dari semua peran dan komponen menu tidak tampil dibersihkan supaya ringan, data lama tetap tersimpan.','Pengawas Keuangan','riwayat-versi-hapus-insentif-2026-12-27'); };
export const ensureRiwayatVersiPersediaanSapManual = async()=>{ await ensureRiwayat('31/12/2026','Persediaan sederhana standar SAP, pengurangan stok manual','Persediaan SAP: tabel hanya Kode, Nama Barang, Satuan, Saldo Awal, Masuk, Keluar, Saldo Akhir, Nilai Persediaan. Masuk dari Pembelian / BAST, Keluar hanya dari Kurang Stok manual sebagai record baru dengan audit trail. Pemakaian Harian / Produksi tidak mengurangi stok otomatis untuk entri baru. Data lama tidak dihapus.','Pengawas Keuangan','riwayat-versi-persediaan-sap-manual-2026-12-31'); };
export const ensureRiwayatVersiTambahMenuPersediaan = async()=>{ await ensureRiwayat('2026-12-27','Tambah Menu Persediaan','Tambah menu Persediaan di sidebar di bawah Pembayaran Insentif. Halaman Persediaan menampilkan judul, kop SPPG, filter bulan/tahun, dan tabel kosong (Nama Barang, Satuan, Stok Awal, Masuk, Keluar, Stok Akhir, Nilai). Tidak ada data dummy.','Pengawas Keuangan','riwayat-versi-tambah-menu-persediaan-2026-12-27'); };
export const ensureRiwayatVersiLanjutPersediaan = async()=>{ await ensureRiwayat('2026-12-27','Lanjut Persediaan tambah form barang dan mutasi','Halaman Persediaan ditambah tombol Tambah Barang / Mutasi, form barang dan mutasi (tanggal transaksi, tanggal input otomatis, no bukti, nama barang, satuan, jenis, jumlah masuk, jumlah keluar, harga satuan, keterangan, pembuat dan penyetuju wajib beda), stok akhir dan nilai hitung otomatis, tabel kedua Mutasi Persediaan, periode terkunci tidak bisa tambah, dan pembatalan hanya lewat status Dibatalkan tanpa hapus permanen.','Pengawas Keuangan','riwayat-versi-lanjut-persediaan-2026-12-27'); };
export const ensureRiwayatVersiNilaiKeluarPersediaanManual = async()=>{ await ensureRiwayat('31/12/2026','Nilai Keluar Persediaan manual','Nilai Keluar Persediaan hanya dari entri Keluar Manual yang diinput user lewat tombol Tambah Keluar Manual (Tanggal, Barang, Jumlah Keluar, Keterangan, No Bukti), disimpan sebagai record baru dengan jejak audit. Nilai Keluar lama yang berasal dari otomatis (Pemakaian Harian / Produksi / menu lain) tidak lagi dipakai sebagai dasar; kolom Keluar hanya menampilkan total manual. Data lama tidak dihapus.','Pengawas Keuangan','riwayat-versi-nilai-keluar-persediaan-manual-2026-12-31'); };
export const ensureRiwayatVersiStokOpnamePersediaan = async()=>{ await ensureRiwayat('31/12/2026','Tambah submenu Stok Opname Persediaan sesuai SAP','Persediaan punya 2 submenu: Persediaan dan Stok Opname. Halaman Stok Opname sesuai SAP: Tanggal Opname, No Berita Acara, Barang, Stok Sistem / Stok Buku otomatis read-only dari Persediaan, Stok Fisik manual, Selisih = Stok Fisik - Stok Sistem otomatis, Harga Satuan, Nilai Selisih = Selisih x Harga Satuan, Keterangan, Status Draft / Disetujui, tombol Simpan, dan tabel hasil opname. Penyesuaian dari opname Disetujui dicatat sebagai record mutasi baru di Persediaan (sumber Stok Opname) sehingga Saldo Akhir Persediaan menjadi Stok Fisik. Data lama tidak dihapus. Nilai Keluar manual yang sudah jalan tidak diubah.','Pengawas Keuangan','riwayat-versi-stok-opname-persediaan-sap-2026-12-31'); };
