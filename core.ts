import type { AnyRec } from "./format";
import { supabase } from "./supabaseClient";

// Pengganti fetch("actions") 【entity-Meta¦canonical_name=Meta】 -> Supabase tabel app_data
// 1 collection = 1 baris app_data, kunci = "records:<collection>"
// isinya { records: [{ id, value, created_at, updated_at, idempotency_key }] }

let sppgIdCache: string | null = null;
const antrean = new Map<string, Promise<any>>();

async function ambilSppgId(): Promise<string> {
  if (sppgIdCache) return sppgIdCache;
  const dariBrowser = localStorage.getItem("sppg_id");
  if (dariBrowser) {
    sppgIdCache = dariBrowser;
    return dariBrowser;
  }
  if (!supabase) throw new Error("Supabase belum terhubung");
  const { data, error } = await supabase
    .from("profil_sppg")
    .select("id")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.id) throw new Error("Profil SPPG belum disimpan. Isi dan simpan Profil SPPG dulu.");
  sppgIdCache = data.id;
  localStorage.setItem("sppg_id", data.id);
  return data.id;
}

async function bacaCollection(collection: string): Promise<any[]> {
  if (!supabase) throw new Error("Supabase belum terhubung");
  const sppgId = await ambilSppgId();
  const { data, error } = await supabase
    .from("app_data")
    .select("data")
    .eq("sppg_id", sppgId)
    .eq("kunci", "records:" + collection)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const records = (data?.data as any)?.records;
  return Array.isArray(records) ? records : [];
}

async function tulisCollection(collection: string, records: any[]) {
  if (!supabase) throw new Error("Supabase belum terhubung");
  const sppgId = await ambilSppgId();
  const { error } = await supabase.from("app_data").upsert(
    {
      sppg_id: sppgId,
      kunci: "records:" + collection,
      data: { records },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "sppg_id,kunci" }
  );
  if (error) throw new Error(error.message);
}

// Biar simpan beruntun tidak saling timpa
function antre<T>(collection: string, kerja: () => Promise<T>): Promise<T> {
  const sebelum = antrean.get(collection) ?? Promise.resolve();
  const hasil = sebelum.catch(() => {}).then(kerja);
  antrean.set(collection, hasil);
  return hasil;
}

export async function api(action: string, args: any) {
  const collection = String(args?.collection ?? "");
  if (!collection) throw new Error("collection kosong pada " + action);

  if (action === "records.list") {
    const semua = await bacaCollection(collection);
    const limit = Number(args?.limit ?? 100) || 100;
    const mulai = args?.cursor ? Number(args.cursor) || 0 : 0;
    const records = semua.slice(mulai, mulai + limit);
    const berikut = mulai + limit;
    return {
      records,
      next_cursor: berikut < semua.length ? String(berikut) : null,
    };
  }

  if (action === "records.create") {
    return antre(collection, async () => {
      const semua = await bacaCollection(collection);
      const kunci = args?.idempotency_key ? String(args.idempotency_key) : null;
      if (kunci && semua.some((r: any) => r.idempotency_key === kunci)) {
        throw new Error("idempotency key reused");
      }
      const sekarang = new Date().toISOString();
      const record = {
        id: (crypto as any).randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random(),
        value: args?.value ?? {},
        idempotency_key: kunci,
        created_at: sekarang,
        updated_at: sekarang,
      };
      semua.push(record);
      await tulisCollection(collection, semua);
      return record;
    });
  }

  if (action === "records.replace") {
    return antre(collection, async () => {
      const semua = await bacaCollection(collection);
      const idx = semua.findIndex((r: any) => String(r.id) === String(args?.id));
      if (idx < 0) throw new Error("Record tidak ditemukan: " + args?.id);
      semua[idx] = {
        ...semua[idx],
        value: args?.value ?? {},
        updated_at: new Date().toISOString(),
      };
      await tulisCollection(collection, semua);
      return semua[idx];
    });
  }

  if (action === "records.delete") {
    return antre(collection, async () => {
      const semua = await bacaCollection(collection);
      const sisa = semua.filter((r: any) => String(r.id) !== String(args?.id));
      await tulisCollection(collection, sisa);
      return { ok: true, id: args?.id };
    });
  }

  throw new Error("Action tidak dikenal: " + action);
}

export async function fetchAll(collection: string): Promise<AnyRec[]> {
  const all: AnyRec[] = [];
  let cursor: string | null | undefined = undefined;
  do {
    const res: any = await api(
      "records.list",
      cursor ? { collection, cursor, limit: 100 } : { collection, limit: 100 }
    );
    const records = Array.isArray(res?.records) ? res.records : [];
    all.push(...records);
    cursor = res?.next_cursor ?? null;
  } while (cursor);
  return all;
}