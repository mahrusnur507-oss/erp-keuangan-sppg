// Step 30b-refactor: helper jurnal dipindah dari App.tsx tanpa ubah logika.
// Isi persis sama seperti sebelumnya di App.tsx.
export const jurnalKasBankOf = (v:any, pay?:any)=>{ const s=String(((pay?.metode||pay?.metodeBayar||'')+' '+(v?.metodeBayar||v?.metode||v?.sumber||''))).toLowerCase(); return /tunai|petty|cash/.test(s) ? 'Kas' : 'Bank / VA'; };
export const jurnalTgl = (v:any)=>{ const s=String(v||'').slice(0,10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; };
export const jurnalNum = (v:any)=>{ const n=Number(v); return isFinite(n) ? n : 0; };
export const jurnalNextNo = (tanggal:string, manual:any[])=>{ const prefix='JU-'+String(tanggal||'').replace(/-/g,'')+'-'; let max=0; (manual||[]).forEach((r:any)=>{ const no=String(r.value?.noJurnal||r.noJurnal||''); if(no.startsWith(prefix)){ const n=Number(no.slice(prefix.length))||0; if(n>max) max=n; } }); return prefix+String(max+1).padStart(3,'0'); };
