// Step 30f-refactor: helper label & geser bulan Saldo Akhir Bulan dipindah dari App.tsx tanpa ubah logika.
// Isi persis sama seperti sebelumnya di App.tsx.
export const SALDO_AKHIR_BULAN_NAMES = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
export const saldoBulanLabel = (ym:string)=>{ const m=/^(\d{4})-(\d{2})$/.exec(String(ym||'')); if(!m) return String(ym||'-'); return `${SALDO_AKHIR_BULAN_NAMES[Number(m[2])-1]||0} ${m[1]}`; };
export const saldoPrevBulan = (ym:string)=>{ const m=/^(\d{4})-(\d{2})$/.exec(String(ym||'')); if(!m) return ''; let y=Number(m[1]); let mo=Number(m[2])-1; if(mo<1){ mo=12; y-=1; } return `${y}-${String(mo).padStart(2,'0')}`; };
export const saldoNextBulan = (ym:string)=>{ const m=/^(\d{4})-(\d{2})$/.exec(String(ym||'')); if(!m) return ''; let y=Number(m[1]); let mo=Number(m[2])+1; if(mo>12){ mo=1; y+=1; } return `${y}-${String(mo).padStart(2,'0')}`; };
