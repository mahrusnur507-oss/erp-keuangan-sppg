import type { AnyRec } from "./format";
// Dipindah dari App.tsx tanpa ubah logika (isi persis sama).
export async function api(action:string, args:any){ const r=await fetch("actions",{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,args})}); const j=await r.json(); if(!r.ok||j.error) throw new Error(j.error||('Gagal '+action)); return j.data; }
export async function fetchAll(collection:string): Promise<AnyRec[]>{
  const all: AnyRec[] = [];
  let cursor: string | null | undefined = undefined;
  do {
    const res:any = await api('records.list', cursor ? {collection, cursor, limit:100} : {collection, limit:100});
    const records = Array.isArray(res?.records) ? res.records : [];
    all.push(...records);
    cursor = res?.next_cursor ?? null;
  } while (cursor);
  return all;
}
