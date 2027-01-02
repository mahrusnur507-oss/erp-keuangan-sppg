// Laporan Pengesahan BKU — PDF kecil terpisah.
// Isi PDF sama persis dengan bagian pengesahan di layar: kop, judul,
// periode, pernyataan, totals, blok 3 tanda tangan.
// Dibuat lewat Blob + a.click saja. Tanpa window.print, tanpa print.
export type PengesahanBkuPdfData = {
  awal: string;
  akhir: string;
  saldoAwal: number;
  totalDebet: number;
  totalKredit: number;
  saldoAkhir: number;
  adaTransaksi: boolean;
  pengawas: string;
  yayasan: string;
  kepala: string;
};

const fmtTanggalId = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
};

const fmtRpId = (n: any) => {
  const num = Number(n);
  return 'Rp ' + Math.round(isFinite(num) ? num : 0).toLocaleString('id-ID');
};

const asciiMap: Record<string, string> = {
  'à': 'a', 'á': 'a', 'â': 'a', 'ä': 'a', 'ã': 'a', 'å': 'a',
  'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e',
  'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i',
  'ò': 'o', 'ó': 'o', 'ô': 'o', 'ö': 'o', 'õ': 'o',
  'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u',
  'ñ': 'n', 'ç': 'c', 'ý': 'y', 'ÿ': 'y',
  'À': 'A', 'Á': 'A', 'Â': 'A', 'Ä': 'A', 'Ã': 'A', 'Å': 'A',
  'È': 'E', 'É': 'E', 'Ê': 'E', 'Ë': 'E',
  'Ì': 'I', 'Í': 'I', 'Î': 'I', 'Ï': 'I',
  'Ò': 'O', 'Ó': 'O', 'Ô': 'O', 'Ö': 'O', 'Õ': 'O',
  'Ù': 'U', 'Ú': 'U', 'Û': 'U', 'Ü': 'U',
  'Ñ': 'N', 'Ç': 'C', 'Ý': 'Y',
  '–': '-', '—': '-', '‘': "'", '’': "'", '“': '"', '”': '"', '•': '-',
};

const toAscii = (s: any) =>
  String(s ?? '')
    .split('')
    .map((ch: string) => {
      if (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) > 126) return asciiMap[ch] || '';
      return ch;
    })
    .join('');

const escapePdf = (s: any) =>
  toAscii(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

function wrapText(text: string, max: number): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  words.forEach((w: string) => {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= max) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  });
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

export function unduhPdfPengesahanBku(data: PengesahanBkuPdfData) {
  const pernyataan =
    'Buku Kas Umum telah diperiksa dan sesuai dengan bukti transaksi lunas.';
  type Line = { x: number; y: number; size: number; bold: boolean; text: string };
  const lines: Line[] = [];
  const center = (text: string, y: number, size: number, bold: boolean) => {
    const w = toAscii(text).length * size * 0.55;
    lines.push({ x: Math.max(40, (595 - w) / 2), y, size, bold, text });
  };
  let y = 800;
  center('SPPG SUKODONO KEBONAGUNG 1', y, 12, true); y -= 22;
  center('LAPORAN PENGESAHAN BUKU KAS UMUM', y, 14, true); y -= 20;
  center(`Periode: ${fmtTanggalId(data.awal)} s.d. ${fmtTanggalId(data.akhir)}`, y, 11, false); y -= 26;
  wrapText(pernyataan, 92).forEach((t: string) => { lines.push({ x: 40, y, size: 11, bold: false, text: t }); y -= 16; });
  y -= 6;
  if (!data.adaTransaksi) {
    lines.push({ x: 40, y, size: 11, bold: false, text: 'Tidak ada transaksi lunas pada periode ini.' }); y -= 22;
  }
  const totals: [string, number][] = [
    ['Saldo Awal', data.saldoAwal],
    ['Total Debet', data.totalDebet],
    ['Total Kredit', data.totalKredit],
    ['Saldo Akhir', data.saldoAkhir],
  ];
  totals.forEach(([label, val]: [string, number]) => {
    lines.push({ x: 40, y, size: 11, bold: label === 'Saldo Akhir', text: `${label} : ${fmtRpId(val)}` }); y -= 18;
  });
  y -= 24;
  const signers = [
    { jabatan: 'Pengawas Keuangan', nama: data.pengawas },
    { jabatan: 'Perwakilan Yayasan/Mitra', nama: data.yayasan },
    { jabatan: 'Kepala SPPG', nama: data.kepala },
  ];
  const colX = [40, 225, 410];
  const signY = y;
  signers.forEach((s: any, i: number) => {
    const x = colX[i];
    lines.push({ x, y: signY, size: 11, bold: true, text: s.jabatan });
    lines.push({ x, y: signY - 52, size: 11, bold: true, text: String(s.nama || '').trim() ? s.nama : '____________________' });
    lines.push({ x, y: signY - 70, size: 10, bold: false, text: 'Nama Terang' });
    lines.push({ x, y: signY - 86, size: 10, bold: false, text: `Jabatan: ${s.jabatan}` });
    lines.push({ x, y: signY - 102, size: 10, bold: false, text: 'Tanggal: ....................' });
  });
  const content = lines
    .map((l: Line) => `BT /${l.bold ? 'F2' : 'F1'} ${l.size} Tf ${l.x} ${l.y} Td (${escapePdf(l.text)}) Tj ET`)
    .join('\n');
  const objects: string[] = [];
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
  objects[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[5] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  objects[6] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let i = 1; i <= 6; i++) {
    offsets[i] = pdf.length;
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += 'xref\n0 7\n0000000000 65535 f \n';
  for (let i = 1; i <= 6; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += 'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Pengesahan_BKU_${String(data.awal || '').slice(0, 10)}_sampai_${String(data.akhir || '').slice(0, 10)}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
}

// Riwayat Versi 27/12/2026 — idempotent, data lama tidak dihapus/diubah.
export async function ensureRiwayatVersiPengesahanBkuPdf(fetchAll: any, api: any) {
  try {
    const tg = '27/12/2026';
    const vs = 'Tambah Laporan Pengesahan BKU PDF';
    const pb = 'BKU ada Laporan Pengesahan dengan 3 tanda tangan dan Unduh PDF.';
    const pm = 'Pengawas Keuangan';
    for (const coll of ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi']) {
      try {
        const ex = await fetchAll(coll).catch(() => [] as any[]);
        if (ex.some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(v.versi || v.namaVersi || '') === vs; })) return;
        if (ex.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-pengesahan-bku-pdf-2026-12-27' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-pengesahan-bku-pdf-2026-12-27' }); } catch {}
  } catch {}
}
