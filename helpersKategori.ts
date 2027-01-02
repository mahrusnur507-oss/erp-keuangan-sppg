// Step 30a-refactor: helper kategori SAP dipindah dari App.tsx tanpa ubah logika.
// Isi persis sama seperti sebelumnya di App.tsx.
export const gajiPengawasOf = (v:any, collection?:string)=>{
  const norm=(s:any)=>String(s||'').trim().toLowerCase();
  const coll=String(collection||v?._collection||v?.sumberKoleksi||'');
  if(coll==='sppg_gaji_ak_ag') return true;
  const eksplisit=norm(v?.kategoriHitung||v?.kategoriSAP||v?.kategoriSap||v?.kategori);
  if(eksplisit==='gaji pengawas'||eksplisit==='gaji pengawas ak/ag'||eksplisit==='gaji ak/ag'||eksplisit==='gaji ak dan ag'||eksplisit.includes('gaji pengawas')) return true;
  const teksJabatan=norm(v?.jabatan||'');
  const teksNama=norm(v?.nama||v?.penerima||v?.label||'');
  if((teksJabatan.includes('pengawas gizi')||teksJabatan.includes('pengawas keuangan')||teksNama.includes('gaji pengawas')) && (coll.includes('gaji')||eksplisit.includes('gaji'))) return true;
  return false;
};
export const gajiPengawasJenisOf = (v:any)=>{
  const teks=`${v?.jabatan||''} ${v?.jabatanPengawas||''} ${v?.jenisPengawas||''} ${v?.pengawas||''} ${v?.peran||''} ${v?.kategori||''} ${v?.kategoriHitung||''} ${v?.kategoriSAP||''} ${v?.kategoriSap||''} ${v?.jenis||''} ${v?.jenisGaji||''} ${v?.tipePengawas||''} ${v?.kode||''} ${v?.kodeJabatan||''} ${v?.kelompok||''} ${v?.subkategori||''}`.toLowerCase();
  const isGizi=teks.includes('gizi')||/(^|[^a-z])ag([^a-z]|$)/.test(teks);
  const isKeuangan=teks.includes('keuangan')||/(^|[^a-z])ak([^a-z]|$)/.test(teks);
  if(isGizi&&isKeuangan) return '';
  if(isGizi) return 'Gizi';
  if(isKeuangan) return 'Keuangan';
  return '';
};
export const kategoriSapOf = (v:any, collection?:string)=>{
  const norm=(s:any)=>String(s||'').trim().toLowerCase();
  if(gajiPengawasOf(v,collection)) return 'Gaji Pengawas';
  const coll=String(collection||v?._collection||v?.sumberKoleksi||'');
  // SAP: Pengeluaran Insentif HANYA Insentif Mitra. Insentif lain
  // (Juknis 40.1, SK 63551, insentif umum) masuk Beban Operasional.
  if(coll==='sppg_insentif_mitra') return 'Insentif';
  if(coll==='sppg_insentif_401'||coll==='sppg_insentif_63551'||coll==='sppg_insentif') return 'Operasional';
  const eksplisit=norm(v?.kategoriHitung||v?.kategoriSAP||v?.kategoriSap);
  if(eksplisit==='operasional') return 'Operasional';
  if(eksplisit==='insentif') return 'Insentif';
  if(coll==='sppg_pic_sekolah'||coll==='sppg_insentif_kader') return 'Operasional';
  const teks=norm(v?.kategori||v?.jabatan||v?.jenisInsentif||v?.jenis||'');
  if(teks==='pic sekolah'||teks==='kader'||teks.includes('pic sekolah')||/(^|[^a-z])kader([^a-z]|$)/.test(teks)) return 'Operasional';
  const nama=norm(v?.nama||v?.penerima||v?.label||'');
  if(nama==='pic sekolah'||nama.includes('pic sekolah')) return 'Operasional';
  return '';
};
export const subkelompokOperasionalOf = (v:any, collection?:string)=>{
  const coll=String(collection||'');
  if(coll==='sppg_pic_sekolah') return 'PIC Sekolah';
  if(coll==='sppg_insentif_kader') return 'Kader';
  const teks=String(v?.kategori||v?.jabatan||v?.jenisInsentif||v?.jenis||'').toLowerCase();
  if(teks.includes('pic sekolah')) return 'PIC Sekolah';
  if(/(^|[^a-z])kader([^a-z]|$)/.test(teks)) return 'Kader';
  if(String(v?.nama||v?.penerima||v?.label||'').toLowerCase().includes('pic sekolah')) return 'PIC Sekolah';
  return '';
};
