// Dipindah dari App.tsx tanpa ubah logika (isi persis sama).
// Hanya definisi peran, menu, dan urutan menu yang dipindah ke sini.
export type Role = 'Dashboard' | 'ASLAP' | 'ADMIN' | 'Pengawas Keuangan' | 'Pengawas Gizi' | 'Kepala SPPG';
export type MenuKey = 'dashboard'|'danaMasuk'|'saldoHarian'|'persediaanPenerimaan'|'persediaanStok'|'persediaanMutasi'|'persediaanPenyesuaian'|'persediaanKartu'|'persediaanBuku'|'persediaanOpname'|'persediaanLaporan'|'persediaanBAOpname'|'stokOpname'|'daily'|'rekap'|'arsip'|'po'|'reimb'|'ops'|'picSekolah'|'gajiRelawan'|'insentif'|'insentif401'|'insentif63551'|'insentifKader'|'gajiAkAg'|'lpdh'|'lapkeu'|'jurnalUmum'|'penyesuaianKas'|'lapKeuNeraca'|'lapKeuArusKas'|'lapKeuLabaRugi'|'rekapPorsi'|'bukuPettyCash'|'bukuBahanPangan'|'bukuDanaOps'|'sptjm'|'insentifKaderTpk'|'insentifPjSekolah'|'daftarInvoice'|'pengesahan'|'rekonsiliasi'|'pengaturan'|'masterBahan'|'menuHarian'|'rekapMenu'|'pembelianLangsung'|'pembelianPermintaan'|'pembelianPO'|'pembelianBAST'|'pembelianInvoice'|'pengadaanBHP'|'pembelianSurvey'|'pembelianToko'|'daftarSupplier'|'rekapPorsiLampiran'|'lapKeuRealisasi'|'lapKeuBahan'|'lapKeuOps'|'lapKeuInsentif'|'lapKeuBukuPembantu'|'lapKeuRekonsiliasi'|'lapKeuCalk'|'lapKeuPengesahan'|'auditRab'|'auditPagu'|'auditKeseluruhan'|'logAktivitas'|'auditPoMutasi'|'rekapKebutuhanVsPO'|'catatanAudit'|'saldoAwalBulan'|'riwayatVersi'|'koneksiSupabase'|'baganAkunSap'|'logAuditSap'|'kunciPeriode'|'jurnalPenyesuaianSaldoAwal'|'jurnalPembalik'|'pembayaranInsentif'|'persediaan'|'laporanIxa'|'laporanIxb'|'laporanIxc'|'suratPernyataanTanggungJawab'|'lampiranXgKuitansi'|'bukuKasUmum'|'laporanRekapPo'|'laporanRekonsiliasi'|'laporanBukti'|'laporanArsip'|'laporanBukuBantuBahanPangan'|'laporanBukuBantuDanaOperasional'|'backupRestore'|'lapKeuStep1NeracaSaldo'|'lapKeuStep1RealisasiAnggaran'|'lapKeuStep1Calk'|'lapKeuStep1RekonsiliasiBank'|'lapKeuStep1Persediaan'|'lapKeuStep1PoVsPaguBahan'|'lapKeuStep1OpsVsPagu'|'lapKeuStep1AuditInternal';

export const ALL_ROLES: Role[] = ['Dashboard','ASLAP','ADMIN','Pengawas Keuangan','Pengawas Gizi','Kepala SPPG'];
export const MENUS: {key:MenuKey; label:string; roles:Role[]}[] = [
  {key:'danaMasuk',label:'Dana Masuk',roles:ALL_ROLES},
  {key:'daily',label:'Data Harian PM',roles:ALL_ROLES},
  {key:'ops',label:'Operasional',roles:ALL_ROLES},
  {key:'rekap',label:'Rekap',roles:ALL_ROLES},
  {key:'arsip',label:'Arsip',roles:ALL_ROLES},
  {key:'po',label:'Purchase Order',roles:ALL_ROLES},
  {key:'reimb',label:'Reimbursement / Penggantian',roles:ALL_ROLES},
  {key:'picSekolah',label:'PIC Sekolah',roles:ALL_ROLES},
  {key:'gajiRelawan',label:'Gaji Relawan dan Keamanan',roles:ALL_ROLES},
  {key:'gajiAkAg',label:'Gaji Pengawas AK dan AG',roles:ALL_ROLES},
  {key:'pembayaranInsentif',label:'Pembayaran Insentif',roles:['Pengawas Keuangan']},
  {key:'persediaan',label:'Persediaan',roles:['Pengawas Keuangan']},
  {key:'stokOpname',label:'Stok Opname',roles:['Pengawas Keuangan']},
  {key:'rekapPorsi',label:'Rekapitulasi Perhitungan Porsi MBG',roles:ALL_ROLES},
  {key:'bukuKasUmum',label:'Buku Kas Umum',roles:ALL_ROLES},
  {key:'laporanBukuBantuBahanPangan',label:'Buku Bantu Bahan Pangan',roles:ALL_ROLES},
  {key:'laporanBukuBantuDanaOperasional',label:'Buku Bantu Dana Operasional',roles:ALL_ROLES},
  {key:'laporanIxa',label:'Lampiran IX.a - Laporan Penggunaan Dana Harian',roles:ALL_ROLES},
  {key:'laporanIxb',label:'Lampiran IX.b - Laporan Penggunaan Dana 2 Mingguan',roles:ALL_ROLES},
  {key:'laporanIxc',label:'Lampiran IX.c - Laporan Penggunaan Dana Bulanan',roles:ALL_ROLES},
  {key:'suratPernyataanTanggungJawab',label:'SURAT PERNYATAAN TANGGUNG JAWAB',roles:ALL_ROLES},
  {key:'lampiranXgKuitansi',label:'Lampiran X.g Format Kuitansi Bukti Tanda Terima',roles:ALL_ROLES},
  {key:'laporanRekapPo',label:'Rekap PO & Mutasi Bank',roles:ALL_ROLES},
  {key:'laporanRekonsiliasi',label:'Rekonsiliasi Keuangan',roles:ALL_ROLES},
  {key:'laporanBukti',label:'Bukti Pendukung',roles:ALL_ROLES},
  {key:'laporanArsip',label:'Arsip Laporan',roles:ALL_ROLES},
  {key:'persediaanPenerimaan',label:'Penerimaan Persediaan',roles:ALL_ROLES},
  {key:'persediaanStok',label:'Stok Persediaan',roles:ALL_ROLES},
  {key:'persediaanMutasi',label:'Mutasi Persediaan (Masuk / Keluar)',roles:ALL_ROLES},
  {key:'persediaanPenyesuaian',label:'Penyesuaian Persediaan',roles:ALL_ROLES},
  {key:'persediaanKartu',label:'Kartu Persediaan / Kartu Stok',roles:ALL_ROLES},
  {key:'persediaanBuku',label:'Buku Persediaan',roles:ALL_ROLES},
  {key:'persediaanOpname',label:'Stock Opname',roles:ALL_ROLES},
  {key:'persediaanLaporan',label:'Laporan Persediaan',roles:ALL_ROLES},
  {key:'persediaanBAOpname',label:'BA Stock Opname',roles:ALL_ROLES},
  {key:'sptjm',label:'SPTJM',roles:ALL_ROLES},
  {key:'daftarInvoice',label:'Daftar Invoice',roles:ALL_ROLES},
  {key:'pengesahan',label:'Pengesahan',roles:ALL_ROLES},
  {key:'rekonsiliasi',label:'Rekonsiliasi',roles:ALL_ROLES},
  {key:'pengaturan',label:'Pengaturan',roles:ALL_ROLES},
  {key:'masterBahan',label:'Master Bahan Baku',roles:ALL_ROLES},
  {key:'menuHarian',label:'Menu Harian',roles:ALL_ROLES},
  {key:'rekapMenu',label:'Rekap Menu',roles:ALL_ROLES},
  {key:'pembelianLangsung',label:'Pembelian Langsung',roles:ALL_ROLES},
  {key:'pembelianPermintaan',label:'Permintaan Pembelian',roles:ALL_ROLES},
  {key:'pembelianPO',label:'Pembelian PO',roles:ALL_ROLES},
  {key:'pembelianBAST',label:'BAST',roles:ALL_ROLES},
  {key:'pembelianInvoice',label:'Invoice',roles:ALL_ROLES},
  {key:'pengadaanBHP',label:'BHP',roles:ALL_ROLES},
  {key:'pembelianSurvey',label:'Survey Pasar',roles:ALL_ROLES},
  {key:'pembelianToko',label:'Pembelian Toko',roles:ALL_ROLES},
  {key:'daftarSupplier',label:'Daftar Supplier',roles:ALL_ROLES},
  {key:'rekapPorsiLampiran',label:'Rekap Porsi Lampiran',roles:ALL_ROLES},
  {key:'auditRab',label:'Audit RAB',roles:ALL_ROLES},
  {key:'auditPagu',label:'Audit Pagu',roles:ALL_ROLES},
  {key:'auditKeseluruhan',label:'Audit Keseluruhan',roles:ALL_ROLES},
  {key:'logAktivitas',label:'Log Aktivitas',roles:ALL_ROLES},
  {key:'auditPoMutasi',label:'Audit PO Mutasi',roles:ALL_ROLES},
  {key:'rekapKebutuhanVsPO',label:'Rekap Kebutuhan Bahan Vs PO',roles:ALL_ROLES},
  {key:'catatanAudit',label:'Catatan Audit',roles:ALL_ROLES},
  {key:'riwayatVersi',label:'Riwayat Versi',roles:ALL_ROLES},
  {key:'koneksiSupabase',label:'Koneksi Supabase',roles:['Kepala SPPG','Pengawas Keuangan']},
  {key:'baganAkunSap',label:'Bagan Akun SAP',roles:ALL_ROLES},
  {key:'logAuditSap',label:'Log Audit',roles:ALL_ROLES},
  {key:'kunciPeriode',label:'Kunci Periode',roles:ALL_ROLES},
  {key:'jurnalPenyesuaianSaldoAwal',label:'Jurnal Penyesuaian Saldo Awal',roles:ALL_ROLES},
  {key:'jurnalPembalik',label:'Jurnal Pembalik / Batalkan',roles:ALL_ROLES},
  {key:'backupRestore',label:'Backup & Restore',roles:ALL_ROLES},
  {key:'lapKeuStep1NeracaSaldo',label:'Neraca Saldo',roles:ALL_ROLES},
  {key:'lapKeuStep1RealisasiAnggaran',label:'Laporan Realisasi Anggaran',roles:ALL_ROLES},
  {key:'lapKeuStep1Calk',label:'Catatan Atas Laporan Keuangan',roles:ALL_ROLES},
  {key:'lapKeuStep1RekonsiliasiBank',label:'Rekonsiliasi Bank',roles:ALL_ROLES},
  {key:'lapKeuStep1Persediaan',label:'Laporan Persediaan',roles:ALL_ROLES},
  {key:'lapKeuStep1PoVsPaguBahan',label:'Laporan PO vs Pagu Anggaran Bahan Baku',roles:ALL_ROLES},
  {key:'lapKeuStep1OpsVsPagu',label:'Laporan Realisasi Operasional Vs Pagu Anggaran Operasional',roles:ALL_ROLES},
  {key:'lapKeuStep1AuditInternal',label:'Audit Internal',roles:ALL_ROLES},
];

export const HIDDEN_MENU_KEYS = new Set(['auditRab','auditPagu','auditKeseluruhan','logAktivitas','auditPoMutasi','rekapKebutuhanVsPO','catatanAudit','persediaanPenerimaan','persediaanStok','persediaanMutasi','persediaanPenyesuaian','persediaanKartu','persediaanBuku','persediaanOpname','persediaanLaporan','persediaanBAOpname']);
try{ for(let i=(MENUS as any).length-1;i>=0;i--){ if(HIDDEN_MENU_KEYS.has(String((MENUS as any)[i]?.key))) (MENUS as any).splice(i,1); } }catch{}

export const ASLAP_MENU_UTAMA_ORDER: MenuKey[] = ['daily','ops','rekap','arsip','rekapPorsiLampiran'];
export const OPERASIONAL_SUBMENU_ORDER: MenuKey[] = ['gajiRelawan','picSekolah'];
export const PENGAWAS_GIZI_MENU_ORDER: MenuKey[] = ['masterBahan','menuHarian','rekapMenu'];

export const PENGAWAS_KEUANGAN_MENU_ORDER: MenuKey[] = ['saldoAwalBulan','danaMasuk','daftarInvoice','reimb','ops','gajiAkAg','pembayaranInsentif','persediaan','stokOpname'];
export const getSafeMenusForRole = (role: Role): {key:MenuKey; label:string; roles:Role[]}[] => {
  try{
    const list = Array.isArray(MENUS) ? MENUS.filter((m:any)=> m && m.key && Array.isArray(m.roles) && m.roles.includes(role)) : [];
    if(role==='Pengawas Gizi'){
      const byKey = new Map<string,any>();
      (Array.isArray(MENUS)?MENUS:[]).forEach((m:any)=>{ if(m && m.key) byKey.set(String(m.key), m); });
      return PENGAWAS_GIZI_MENU_ORDER.map((k:MenuKey)=> byKey.get(String(k))).filter(Boolean);
    }
    if(role==='Pengawas Keuangan'){
      const byKey = new Map<string,any>();
      (Array.isArray(MENUS)?MENUS:[]).forEach((m:any)=>{ if(m && m.key) byKey.set(String(m.key), m); });
      const ordered = PENGAWAS_KEUANGAN_MENU_ORDER.map((k:MenuKey)=> byKey.get(String(k))).filter(Boolean);
      const seen = new Set(ordered.map((m:any)=>String(m.key)));
      list.forEach((m:any)=>{ if(!seen.has(String(m.key))){ ordered.push(m); seen.add(String(m.key)); } });
      return ordered.length ? ordered : list;
    }
    if(role==='ASLAP'){
      const byKey = new Map<string,any>();
      (Array.isArray(MENUS)?MENUS:[]).forEach((m:any)=>{ if(m && m.key) byKey.set(String(m.key), m); });
      const ordered = ASLAP_MENU_UTAMA_ORDER.map((k:MenuKey)=> byKey.get(String(k))).filter(Boolean);
      const seen = new Set(ordered.map((m:any)=>String(m.key)));
      list.forEach((m:any)=>{ if(!seen.has(String(m.key))){ ordered.push(m); seen.add(String(m.key)); } });
      return ordered.length ? ordered : list;
    }
    return list;
  }catch{ return []; }
};
export const getOperasionalSubmenus = (): {key:MenuKey; label:string}[] => {
  try{
    const byKey = new Map<string,any>();
    (Array.isArray(MENUS)?MENUS:[]).forEach((m:any)=>{ if(m && m.key) byKey.set(String(m.key), m); });
    return OPERASIONAL_SUBMENU_ORDER.map((k:MenuKey)=> byKey.get(String(k))).filter(Boolean).map((m:any)=>({key:m.key as MenuKey, label:String(m.label||m.key)}));
  }catch{ return []; }
};
