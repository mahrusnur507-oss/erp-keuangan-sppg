// Step 30e-refactor: helper normalisasi nama penandatangan dipindah dari App.tsx tanpa ubah logika.
// Isi persis sama seperti sebelumnya di App.tsx.
export const ttdNormNama = (s:any)=> String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
