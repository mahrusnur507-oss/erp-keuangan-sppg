import { muatRincianPmIxa, muatRincianBahanBakuIxa, muatRincianOperasionalIxa } from './ixaStep1';

// Unduhan IX.a lengkap (28/12/2026) — TAMBAHAN SAJA.
// File unduhan berisi SAMA LENGKAP dengan layar IX.a untuk tanggal yang
// dipilih: PM per sekolah Reguler, Rincian A Bahan Baku per item,
// Rincian B Operasional per transaksi, Ringkasan, dan Rincian Transaksi.
// Tidak mengubah tampilan layar, kop, identitas, tanda tangan, jurnal,
// BKU, atau Buku Bantu di luar IX.a. Tanpa data contoh.

export async function ensureRiwayatVersiUnduhanIxaLengkap(fetchAll:any, api:any){
  try{
    const targetTanggal='28/12/2026';
    const targetVersi='Perbaiki unduhan IX.a supaya rincian transaksi Bahan Baku, Operasional, dan PM ikut terunduh sesuai filter tanggal';
    const targetPerubahan='Perbaiki unduhan IX.a supaya rincian transaksi Bahan Baku, Operasional, dan PM ikut terunduh sesuai filter tanggal, diminta Pengawas Keuangan.';
    const targetPeminta='Pengawas Keuangan';
    const candidates=['sppg_riwayat_versi','sppg_riwayat','riwayat_versi'];
    let done=false;
    for(const coll of candidates){
      try{
        const existing=await fetchAll(coll).catch(()=>[] as any[]);
        const dup=(existing||[]).some((r:any)=>{ const v=r.value||{}; const t=String(v.tanggal||v.tanggalVersi||''); return (t==='28/12/2026'||t==='2026-12-28') && String(v.versi||v.namaVersi||'')===targetVersi; });
        if(dup){ done=true; break; }
        if(existing.length>0){
          try{ await api('records.create',{collection:coll,value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-perbaiki-unduhan-ixa-rincian-transaksi-2026-12-28'}); done=true; break; }catch(e:any){ if(String(e?.message||'').includes('idempotency key reused')){ done=true; break; } }
        }
      }catch{}
    }
    if(!done){ try{ await api('records.create',{collection:'sppg_riwayat_versi',value:{tanggal:targetTanggal,versi:targetVersi,perubahan:targetPerubahan,peminta:targetPeminta},idempotency_key:'riwayat-versi-perbaiki-unduhan-ixa-rincian-transaksi-2026-12-28'}); }catch{} }
  }catch{}
}

const esc=(s:any)=> String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fmtRpX=(n:number)=> 'Rp ' + Math.round(n||0).toLocaleString('id-ID');
const fmtQtyX=(n:number)=> (Math.round(n*100)/100).toLocaleString('id-ID');
const fmtTglX=(iso:string)=>{ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||'')); return m?`${m[3]}/${m[2]}/${m[1]}`:String(iso||'-'); };
const numX=(v:any)=>{ const n=Number(v); return isFinite(n)?n:0; };

function tabelX(judul:string, headers:string[], rows:string[][], footer?:string[]){
  let h=`<h3>${esc(judul)}</h3><table border="1" cellpadding="5" cellspacing="0"><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>`;
  rows.forEach((r)=>{ h+=`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`; });
  if(footer) h+=`<tr>${footer.map(c=>`<td><b>${esc(c)}</b></td>`).join('')}</tr>`;
  h+=`</tbody></table>`;
  return h;
}

export async function unduhIxaLengkap(p:{
  fetchAll:any; kind:'word'|'excel'; tanggal:string; sppgNama:string; docNo:string;
  kepala:string; pengawas:string; kecamatan:string; kabKota:string; provinsi:string;
  ringkasanHeaders:string[]; ringkasanRows:string[][];
  harianTerima:any[]; harianKeluar:any[]; totalBahan:number; totalOperasional:number;
}){
  const pm=await muatRincianPmIxa(p.fetchAll, p.tanggal);
  const bahan=await muatRincianBahanBakuIxa(p.fetchAll, p.tanggal);
  const ops=await muatRincianOperasionalIxa(p.fetchAll, p.tanggal);
  const rowsA=pm?.rowsA||[];
  const rowsB=pm?.rowsB||[];
  const totalA=numX(pm?.totalA);
  const totalB=numX(pm?.totalB);
  const ujiKpm=numX(pm?.ujiKpm);
  const ujiSppg=numX(pm?.ujiSppg);
  const sumBahan=bahan.reduce((a:number,r:any)=>a+numX(r.total),0);
  const sumOps=ops.reduce((a:number,r:any)=>a+numX(r.jumlah),0);
  const selisihBahan=sumBahan-numX(p.totalBahan);
  const selisihOps=sumOps-numX(p.totalOperasional);

  const pmARows:string[][]=[
    ...rowsA.map((r:any)=>[String(r.kelompok||''),String(r.namaSekolah||''),'-','-',String(numX(r.jumlah))]),
    ['Total','','-','-',String(totalA)],
    ['Info — Uji di KPM (tidak masuk total)','','-','-',String(ujiKpm)],
    ['Info — Uji Sampel di SPPG (tidak masuk total)','','-','-',String(ujiSppg)],
  ];
  const pmBRows:string[][]=[
    ...rowsB.map((r:any)=>[String(r.kelompok||''),String(r.namaPosyandu||''),'-','-',String(numX(r.jumlah))]),
    ['Total','','-','-',String(totalB)],
  ];
  const bahanRows:string[][]=bahan.map((r:any)=>{
    const noFaktur=String(r.noFaktur||'-'); const noPO=String(r.noPO||'-');
    const noGabung=(noPO&&noPO!=='-'&&noPO!==noFaktur)?`${noFaktur} / ${noPO}`:noFaktur;
    return [fmtTglX(String(r.tanggal||'')),noGabung,String(r.supplier||'-'),String(r.nama||''),fmtQtyX(numX(r.jumlah)),String(r.satuan||'-'),fmtRpX(numX(r.harga)),fmtRpX(numX(r.total))];
  });
  const opsRows:string[][]=ops.map((r:any)=>[fmtTglX(String(r.tanggal||'')),String(r.noBukti||'-'),String(r.uraian||''),String(r.kategori||''),fmtRpX(numX(r.jumlah))]);
  const transaksiRows:string[][]=[
    ...p.harianTerima.map((x:any)=>[fmtTglX(String(x.tanggal||'')),String(x.no||'-'),String(x.uraian||''),'Banper',fmtRpX(numX(x.nominal)),'-']),
    ...p.harianKeluar.map((x:any)=>[fmtTglX(String(x.tanggal||'')),String(x.no||'-'),String(x.uraian||''),String(x.komponen||''),'-',fmtRpX(numX(x.nominal))]),
  ];

  const html=`<html><head><meta charset="utf-8"><title>Lampiran IX.a - ${esc(fmtTglX(p.tanggal))}</title></head><body>
  <h2>Lampiran IX.a Laporan Harian Penggunaan Dana Program MBG TA 2026</h2>
  <p>Nomor : ${esc(p.docNo)}</p><p>Nama SPPG : ${esc(p.sppgNama)}</p><p>Kecamatan : ${esc(p.kecamatan||'—')}</p><p>Kab/Kota : ${esc(p.kabKota||'—')}</p><p>Provinsi : ${esc(p.provinsi||'—')}</p><p>Tanggal : ${esc(fmtTglX(p.tanggal))}</p>
  <h3>Sasaran Penerima Manfaat</h3><h4>A. Peserta Didik</h4>
  ${tabelX('A. Peserta Didik',['Kelompok Penerima Manfaat','Nama Sekolah','Jml Laki-laki','Jml Perempuan','Jumlah'],pmARows)}
  <h4>B. Non-Peserta Didik</h4>
  ${tabelX('B. Non-Peserta Didik',['Kelompok Penerima Manfaat','Nama Posyandu','Jml Laki-laki','Jml Perempuan','Jumlah'],pmBRows)}
  ${tabelX('Rincian Pembelanjaan — A. Bahan Baku Pangan',['Tanggal','No Faktur / No PO','Supplier','Nama Bahan','Qty','Satuan','Harga Satuan','Total'],bahanRows,['','','','','','','Total Belanja Bahan Baku Pangan (sesuai layar)',fmtRpX(numX(p.totalBahan))])}
  <p>Jumlah rincian A. Bahan Baku Pangan: ${esc(fmtRpX(sumBahan))} • Total layar: ${esc(fmtRpX(numX(p.totalBahan)))} • Selisih (rincian − layar): ${esc(fmtRpX(selisihBahan))}</p>
  ${tabelX('Rincian Pembelanjaan — B. Biaya Operasional',['Tanggal','No Bukti','Uraian','Kategori','Jumlah'],opsRows,['','','','Total Biaya Operasional (sesuai layar)',fmtRpX(numX(p.totalOperasional))])}
  <p>Jumlah rincian B. Biaya Operasional: ${esc(fmtRpX(sumOps))} • Total layar: ${esc(fmtRpX(numX(p.totalOperasional)))} • Selisih (rincian − layar): ${esc(fmtRpX(selisihOps))}</p>
  ${tabelX('Ringkasan',['Uraian','Jumlah (Rp)'],p.ringkasanRows)}
  ${tabelX('Rincian Transaksi',['Tanggal','No. Bukti','Uraian','Komponen','Penerimaan (Rp)','Pengeluaran (Rp)'],transaksiRows)}
  <p>Sumber: transaksi tersimpan. Angka dihitung otomatis, bukan input manual. Periode ${esc(fmtTglX(p.tanggal))}. Kepala SPPG: ${esc(p.kepala)} • Pengawas Keuangan: ${esc(p.pengawas)}</p>
  </body></html>`;

  const isWord=p.kind==='word';
  const blob=new Blob([html],{type:isWord?'application/msword':'application/vnd.ms-excel'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download=isWord?`LAP-IXA_${p.tanggal}.doc`:`LAP-IXA_${p.tanggal}.xls`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
