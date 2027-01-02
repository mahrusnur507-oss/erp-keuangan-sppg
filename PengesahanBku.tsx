import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { fmtRp } from './format';
import { unduhPdfPengesahanBku, ensureRiwayatVersiPengesahanBkuPdf } from './pengesahanBkuPdf';

export type PengesahanBkuProps = {
  awal: string;
  akhir: string;
  saldoAwal: number;
  rows: any[];
};

const fmtTanggalId = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
};

// Helper API lokal (kontrak sama dengan App): fetch("actions", ...) POST {action, args}.
const apiLocal = async (action: string, args: any) => {
  const res = await fetch('actions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, args }) });
  const j: any = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(String(j.error || 'Gagal memuat data'));
  return j.data;
};
const fetchAllLocal = async (collection: string) => {
  const out: any[] = []; let cur: any = undefined;
  do { const d: any = await apiLocal('records.list', { collection, limit: 100, cursor: cur }); out.push(...(d?.records || [])); cur = d?.next_cursor; } while (cur);
  return out;
};

export default function PengesahanBku(props: PengesahanBkuProps) {
  const rows = Array.isArray(props.rows) ? props.rows : [];
  const totalDebet = rows.reduce((a: number, x: any) => a + (Number(x?.d) || 0), 0);
  const totalKredit = rows.reduce((a: number, x: any) => a + (Number(x?.k) || 0), 0);
  const saldoAkhir = rows.length ? Number(rows[rows.length - 1]?.saldo || 0) : Number(props.saldoAwal || 0);
  const adaTransaksi = rows.length > 0;
  const [nama, setNama] = useState({ pengawas: '', yayasan: '', kepala: '' });
  useEffect(() => {
    let aktif = true;
    const t = setTimeout(() => { try { void ensureRiwayatVersiPengesahanBkuPdf(fetchAllLocal, apiLocal); } catch {} }, 26500);
    (async () => {
      try {
        const st = await fetchAllLocal('sppg_settings').catch(() => [] as any[]);
        const sv = st.length ? (st[0].value || {}) : {};
        let pengawas = String(sv.pengawasKeu || sv.pengawas || sv.namaPengawasKeu || '').trim();
        let yayasan = String(sv.perwakilanYayasanMitra || sv.perwakilanYayasan || sv.perwakilanMitra || sv.perwakilanNama || sv.namaPerwakilanYayasan || sv.yayasan || sv.namaYayasan || '').trim();
        let kepala = String(sv.kepala || sv.namaKepala || '').trim();
        if ((!pengawas || !yayasan || !kepala) && aktif) {
          try {
            const ttd = await fetchAllLocal('sppg_ttd_pengesahan').catch(() => [] as any[]);
            for (const r of [...(ttd || [])].reverse()) {
              const p = r.value?.penandatangan || {};
              if (!pengawas) pengawas = String(p.pengawas?.nama || '').trim();
              if (!yayasan) yayasan = String(p.yayasan?.nama || '').trim();
              if (!kepala) kepala = String(p.kepala?.nama || '').trim();
              if (pengawas && yayasan && kepala) break;
            }
          } catch {}
        }
        if (aktif) setNama({ pengawas, yayasan, kepala });
      } catch {}
    })();
    return () => { aktif = false; clearTimeout(t); };
  }, []);
  const signers = [
    { jabatan: 'Pengawas Keuangan', nama: nama.pengawas },
    { jabatan: 'Perwakilan Yayasan/Mitra', nama: nama.yayasan },
    { jabatan: 'Kepala SPPG', nama: nama.kepala },
  ];
  return (
    <section className="card p-4 mt-4">
      <div className="text-center">
        <div className="text-[13px] font-extrabold uppercase [overflow-wrap:anywhere]">SPPG SUKODONO KEBONAGUNG 1</div>
        <h3 className="text-[15px] font-extrabold uppercase mt-2 [overflow-wrap:anywhere]">LAPORAN PENGESAHAN BUKU KAS UMUM</h3>
        <div className="text-[12px] text-slate-500 mt-1 [overflow-wrap:anywhere]">Periode: {fmtTanggalId(props.awal)} s.d. {fmtTanggalId(props.akhir)}</div>
      </div>
      <p className="text-[13px] mt-4 [overflow-wrap:anywhere]">Buku Kas Umum telah diperiksa dan sesuai dengan bukti transaksi lunas.</p>
      {!adaTransaksi && <p className="text-[13px] mt-2 [overflow-wrap:anywhere]">Tidak ada transaksi lunas pada periode ini.</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 text-[12.5px]">
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Saldo Awal</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(props.saldoAwal)}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Debet</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(totalDebet)}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Total Kredit</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(totalKredit)}</div></div>
        <div className="rounded-xl border border-slate-200 p-3"><div className="text-[11px] font-bold text-slate-500">Saldo Akhir</div><div className="font-extrabold mt-1 num [overflow-wrap:anywhere]">{fmtRp(saldoAkhir)}</div></div>
      </div>
      <div className="grid sm:grid-cols-3 gap-4 mt-4 text-center">
        {signers.map((s: any) => (
          <div key={s.jabatan} className="rounded-xl border border-slate-200 p-3">
            <div className="text-[12px] text-slate-500">{s.jabatan}</div>
            <div className="mt-6 min-h-[56px] grid place-items-center"><span className="text-slate-300">______________________</span></div>
            <b className="text-[13px] [overflow-wrap:anywhere]">{s.nama || '______________________'}</b>
            <div className="text-[11px] text-slate-500 mt-1">Nama Terang • Jabatan: {s.jabatan}</div>
            <div className="text-[11px] text-slate-500">Tanggal: ....................</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mt-4">
        <button
          type="button"
          className="btn btn-p"
          onClick={() => unduhPdfPengesahanBku({ awal: props.awal, akhir: props.akhir, saldoAwal: props.saldoAwal, totalDebet, totalKredit, saldoAkhir, adaTransaksi, pengawas: nama.pengawas, yayasan: nama.yayasan, kepala: nama.kepala })}
        >
          <Download size={16} /> Unduh PDF Pengesahan
        </button>
      </div>
    </section>
  );
}
