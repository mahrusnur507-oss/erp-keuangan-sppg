// Step 30c-refactor: helper persediaan dipindah dari App.tsx tanpa ubah logika.
// Isi persis sama seperti sebelumnya di App.tsx.
export const persNum=(v:any)=>{ const n=Number(v); return isFinite(n)?n:0; };
export const persTgl=(v:any)=>{ const s=String(v||'').slice(0,10); return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:''; };
export const persNormNama=(s:any)=> String(s||'').trim().replace(/\s+/g,' ');
