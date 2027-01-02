export type AnyRec = { id: string; value: any };
export const fmtRp = (n:number)=> 'Rp ' + Math.round(n||0).toLocaleString('id-ID');
export const fmtDate = (s:string)=>{ if(!s) return '-'; const d=new Date(s+'T00:00:00'); return isNaN(d.getTime())?s:d.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}); };
export const fmtShort = (s:string)=>{ if(!s) return '-'; const d=new Date(s+'T00:00:00'); return isNaN(d.getTime())?s:d.toLocaleDateString('id-ID',{day:'numeric',month:'short'}); };
const __today = new Date();
export const todayISO = `${__today.getFullYear()}-${String(__today.getMonth()+1).padStart(2,'0')}-${String(__today.getDate()).padStart(2,'0')}`;
