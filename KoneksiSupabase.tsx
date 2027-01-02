import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured, cekKoneksiSupabase } from "./supabaseClient";

type Profil = {
  id?: string;
  nama_sppg: string;
  yayasan: string;
  alamat: string;
  kecamatan: string;
  kabupaten: string;
  provinsi: string;
  kepala_sppg: string;
  pengawas_gizi: string;
  pengawas_keuangan: string;
  bendahara: string;
  no_rekening: string;
  nama_bank: string;
  npwp: string;
};

const kosong: Profil = {
  nama_sppg: "",
  yayasan: "",
  alamat: "",
  kecamatan: "",
  kabupaten: "",
  provinsi: "",
  kepala_sppg: "",
  pengawas_gizi: "",
  pengawas_keuangan: "",
  bendahara: "",
  no_rekening: "",
  nama_bank: "",
  npwp: "",
};

export function KoneksiSupabase() {
  const [status, setStatus] = useState("Mengecek koneksi...");
  const [terhubung, setTerhubung] = useState(false);
  const [profil, setProfil] = useState<Profil>(kosong);
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    (async () => {
      if (!isSupabaseConfigured || !supabase) {
        setStatus("Belum Disambung");
        setPesan("VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum terbaca. Cek Variables di Cloudflare, lalu deploy ulang.");
        return;
      }
      const hasil = await cekKoneksiSupabase();
      setTerhubung(hasil.ok);
      setStatus(hasil.ok ? "Terhubung ke Supabase" : "Belum Disambung");
      if (!hasil.ok) {
        setPesan(hasil.pesan);
        return;
      }
      const { data, error } = await supabase
        .from("profil_sppg")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (error) {
        setPesan(error.message);
        return;
      }
      if (data) {
        setProfil({ ...kosong, ...data });
        localStorage.setItem("sppg_id", data.id);
        localStorage.setItem("profil_sppg", JSON.stringify(data));
      }
    })();
  }, []);

  async function simpan() {
    if (!supabase) return;
    if (!profil.nama_sppg.trim()) {
      setPesan("Nama SPPG wajib diisi");
      return;
    }
    setMenyimpan(true);
    setPesan("");
    try {
      const isi = { ...profil, updated_at: new Date().toISOString() };
      let hasil;
      if (profil.id) {
        hasil = await supabase.from("profil_sppg").update(isi).eq("id", profil.id).select().single();
      } else {
        const { id, ...baru } = isi;
        hasil = await supabase.from("profil_sppg").insert(baru).select().single();
      }
      if (hasil.error) throw hasil.error;
      setProfil({ ...kosong, ...hasil.data });
      localStorage.setItem("sppg_id", hasil.data.id);
      localStorage.setItem("profil_sppg", JSON.stringify(hasil.data));
      setPesan("Profil SPPG tersimpan permanen di Supabase");
    } catch (e: any) {
      setPesan("Gagal simpan: " + (e?.message ?? String(e)));
    } finally {
      setMenyimpan(false);
    }
  }

  const field = (label: string, kunci: keyof Profil) => (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <input
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
        value={(profil[kunci] as string) ?? ""}
        onChange={(e) => setProfil({ ...profil, [kunci]: e.target.value })}
      />
    </label>
  );

  return (
    <div className="space-y-4">
      <div className={`rounded-xl border px-4 py-3 ${terhubung ? "border-emerald-300 bg-emerald-50" : "border-red-300 bg-red-50"}`}>
        <div className="font-semibold">{terhubung ? "🟢" : "🔴"} {status}</div>
        {pesan && <div className="mt-1 text-sm text-slate-700">{pesan}</div>}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {field("Nama SPPG", "nama_sppg")}
        {field("Yayasan", "yayasan")}
        {field("Alamat", "alamat")}
        {field("Kecamatan", "kecamatan")}
        {field("Kabupaten/Kota", "kabupaten")}
        {field("Provinsi", "provinsi")}
        {field("Kepala SPPG", "kepala_sppg")}
        {field("Pengawas Gizi", "pengawas_gizi")}
        {field("Pengawas Keuangan", "pengawas_keuangan")}
        {field("Bendahara", "bendahara")}
        {field("Nama Bank", "nama_bank")}
        {field("No. Rekening", "no_rekening")}
        {field("NPWP", "npwp")}
      </div>

      <button
        onClick={simpan}
        disabled={!terhubung || menyimpan}
        className="rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white disabled:opacity-50"
      >
        {menyimpan ? "Menyimpan..." : "Simpan Profil SPPG"}
      </button>
    </div>
  );
}

export default KoneksiSupabase;
export function ensureRiwayatVersiKoneksiSupabase() {
  try {
    const kunci = "riwayat_versi_koneksi_supabase";
    if (!localStorage.getItem(kunci)) {
      localStorage.setItem(
        kunci,
        JSON.stringify([
          {
            versi: "supabase-v1",
            tanggal: new Date().toISOString(),
            keterangan: "Koneksi Supabase langsung, Profil SPPG tersimpan permanen",
          },
        ])
      );
    }
  } catch {}
}