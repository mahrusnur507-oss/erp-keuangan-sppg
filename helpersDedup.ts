// Step 30d-refactor: helper dedup anti-double dipindah dari App.tsx tanpa ubah logika.
// Isi persis sama seperti sebelumnya di App.tsx.
export const GENERIC_SUMMARY_URAIAN = new Set(['bahan pangan','bahan baku','paket bahan','paket bahan pangan','paket bahan baku','paket','1 paket','1 lot','lot','operasional','dana operasional','biaya operasional','pembelian bahan pangan','pembelian bahan baku','pembelian operasional','pengeluaran operasional','belanja operasional','bahan','barang']);
export const isGenericSummaryRow = (uraian:any, qty:any, satuan:any)=>{
  const u = String(uraian||'').trim().toLowerCase();
  if(GENERIC_SUMMARY_URAIAN.has(u)) return true;
  const s = String(satuan||'').trim().toLowerCase();
  if(Number(qty)===1 && (s==='paket'||s==='lot') && (u===''||u.includes('paket')||u.includes('lot'))) return true;
  return false;
};
// Dedup per Nomor Bukti
export function dedupBukuBantuRows(rows:any[]){
  const byBukti = new Map<string,any[]>();
  // Bukti '-' / kosong tidak dikelompokkan: tiap baris tanpa bukti berdiri sendiri,
  // agar ringkasan satu transaksi tanpa bukti tidak terbuang karena transaksi lain.
  rows.forEach((r:any,i:number)=>{ const raw=String(r.noBukti||'').trim(); const k=(raw && raw!=='-') ? raw.toLowerCase() : `__tanpa-bukti__${i}`; if(!byBukti.has(k)) byBukti.set(k,[]); byBukti.get(k)!.push(r); });
  const kept:any[]=[];
  byBukti.forEach((group:any[])=>{
    const hasDetail = group.some((r:any)=>!isGenericSummaryRow(r.uraian, r.qty, r.satuan));
    group.forEach((r:any)=>{ if(hasDetail && isGenericSummaryRow(r.uraian, r.qty, r.satuan)) return; kept.push(r); });
  });
  const seen = new Set<string>(); const out:any[]=[];
  kept.forEach((r:any)=>{ const key=[String(r.tanggal||''), String(r.noBukti||'').trim().toLowerCase(), String(r.uraian||'').trim().toLowerCase(), Number(r.qty)||0, String(r.satuan||'').trim().toLowerCase(), Number(r.harga)||0].join('|'); if(seen.has(key)) return; seen.add(key); out.push(r); });
  return out;
}
// Dedup kas: satu pembayaran 1x
export function dedupKasRows(rows:any[]){
  const seenExact = new Set<string>(); const byPayment = new Map<string,any>(); const out:any[]=[];
  rows.forEach((r:any)=>{
    const exact=[String(r.tanggal||''), String(r.noBukti||'').trim().toLowerCase(), String(r.uraian||'').trim().toLowerCase(), Number(r.penerimaan)||0, Number(r.pengeluaran)||0].join('|');
    if(seenExact.has(exact)) return; seenExact.add(exact);
    const bukti=String(r.noBukti||'').trim();
    if(bukti && bukti!=='-'){
      const payKey=[String(r.tanggal||''), bukti.toLowerCase(), Number(r.penerimaan)||0, Number(r.pengeluaran)||0].join('|');
      if(byPayment.has(payKey)){ const prev=byPayment.get(payKey); if(String(r.uraian||'').length > String(prev.uraian||'').length) prev.uraian=r.uraian; return; }
      byPayment.set(payKey, r);
    }
    out.push(r);
  });
  return out;
}
