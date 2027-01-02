// Extract PDF SPTJM — Step 19
// Tombol Extract PDF di area Pratinjau Lihat Surat, di samping Unduh Excel Step 17.
// Isi PDF sama dengan pratinjau: kop, judul, Nomor Surat ("-" bila kosong),
// identitas, badan surat Step 2, blok tanda tangan Step 3, status Dibatalkan Step 13.
// Blob + a.click saja, tanpa window.print / dialog print.

export type SptjmPdfArgs = {
  sppgNama: string;
  nomorSurat: string;
  periodeLabel: string;
  kota: string;
  tanggalLabel: string;
  namaPerwakilan: string;
  jabatan: string;
  penerimaanLabel: string;
  pengeluaranLabel: string;
  sisaLabel: string;
  statusTandaTangan: string;
  tanggalTtdLabel: string;
  cekIxcTeks: string;
  dibatalkan: boolean;
  alasanPembatalan: string;
  namaFile: string;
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
const textW = (t: string, size: number) => toAscii(t).length * size * 0.52;
const trunc = (t: string, max: number) => {
  const s = toAscii(t || '');
  return s.length > max ? s.slice(0, max - 1) + '.' : s;
};
const wrapText = (text: string, max: number): string[] => {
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
};

export function unduhPdfSptjm(args: SptjmPdfArgs) {
  const PW = 595;
  const PH = 842;
  const M = 56;
  const maxChars = 88;

  const pages: string[][] = [];
  let cmds: string[] = [];
  const newPage = () => { pages.push(cmds); cmds = []; };
  const T = (x: number, y: number, size: number, bold: boolean, text: string) => {
    cmds.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${Math.round(x)} ${Math.round(y)} Td (${escapePdf(text)}) Tj ET`);
  };
  const TC = (text: string, y: number, size: number, bold: boolean) => {
    const w = textW(text, size);
    T(Math.max(M, (PW - w) / 2), y, size, bold, text);
  };
  const hline = (x1: number, y: number, x2: number) => {
    cmds.push(`n ${Math.round(x1)} ${Math.round(y)} m ${Math.round(x2)} ${Math.round(y)} l S`);
  };

  let y = PH - 48;
  // Kop BGN (teks SPPG seperti di pratinjau)
  TC(String(args.sppgNama || 'SPPG'), y, 12, true); y -= 16;
  hline(M, y, PW - M); y -= 18;
  TC('SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)', y, 12, true); y -= 18;
  TC(`Nomor: ${String(args.nomorSurat || '').trim() || '-'}`, y, 10, false); y -= 14;
  TC(`Periode: ${args.periodeLabel || '-'}`, y, 9, false); y -= 20;

  if (args.dibatalkan) {
    TC('Status Dibatalkan - untuk audit', y, 10, true); y -= 14;
    wrapText(`Alasan Pembatalan: ${String(args.alasanPembatalan || '').trim() || '-'}`, maxChars).forEach((t: string) => { T(M, y, 9, false, t); y -= 13; });
    y -= 6;
  }

  const para = (text: string, size = 10, bold = false, gap = 6) => {
    wrapText(text, maxChars).forEach((t: string) => {
      if (y < 90) { newPage(); y = PH - 48; }
      T(M, y, size, bold, t); y -= size + 4;
    });
    y -= gap;
  };
  const line = (label: string, nilai: string, size = 10) => {
    if (y < 90) { newPage(); y = PH - 48; }
    T(M, y, size, true, `${label}:`);
    T(M + 130, y, size, false, trunc(nilai, 62));
    y -= size + 5;
  };

  para('Saya yang bertandatangan dibawah ini:');
  line('Nama', String(args.namaPerwakilan || '-'));
  line('Jabatan', String(args.jabatan || '-'));
  para('menyatakan bertanggungjawab secara formal dan material atas penerimaan dan penggunaan dana yang dilaksanakan menggunakan dana APBN T.A 2026 melalui DIPA Badan Gizi Nasional TA 2025, dengan mata anggaran Sebagai Bantuan Pemerintah untuk program Makan Bergizi Gratis. Sebagaimana Surat Pernyataan tanggungjawab penggunaan anggaran Bahan Baku / Operasional beserta bukti-bukti pengeluaran yang sah dengan rincian :');
  para(`1. Jumlah Penerimaan  : ${args.penerimaanLabel}`);
  para(`2. Jumlah Pengeluaran : ${args.pengeluaranLabel}`);
  para(`3. Sisa Dana          : ${args.sisaLabel}`);
  para(`Status Tanda Tangan: ${args.statusTandaTangan || 'Draf'}`);
  para(`Tanggal TTD: ${args.tanggalTtdLabel || '-'}`);
  para(String(args.cekIxcTeks || 'Cek IX.c: -'));
  para('Demikian surat ini saya buat untuk dapat dipertanggungjawabkan sebagaimana mestinya.');

  // Blok tanda tangan Step 3 (rata kanan seperti pratinjau)
  y -= 10;
  if (y < 200) { newPage(); y = PH - 48; }
  const right = (text: string, size = 10, bold = false) => {
    const w = textW(text, size);
    T(PW - M - w, y, size, bold, text);
    y -= size + 5;
  };
  right(`${args.kota || '-'}, ${args.tanggalLabel || '-'}`);
  right('Mengetahui');
  right(String(args.jabatan || '-'));
  y -= 44;
  right(`( Nama : ${String(args.namaPerwakilan || '-')} )`);
  right(`Status: ${args.statusTandaTangan || 'Draf'}`);
  right(`Tanggal TTD: ${args.tanggalTtdLabel || '-'}`);
  if (args.dibatalkan) {
    right('Status Dibatalkan');
  }

  pages.push(cmds); cmds = [];
  const pageCount = pages.length;
  for (let i = 0; i < pageCount; i++) {
    const footer = `Halaman ${i + 1} dari ${pageCount}`;
    pages[i].push(`BT /F1 7 Tf ${Math.round((PW - textW(footer, 7)) / 2)} 20 Td (${escapePdf(footer)}) Tj ET`);
  }

  const fontObj = 3 + pageCount * 2;
  const fontBoldObj = fontObj + 1;
  const objects: string[] = [];
  const kids = pages.map((_p: any, i: number) => `${3 + i * 2} 0 R`).join(' ');
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>`;
  pages.forEach((contentLines: string[], i: number) => {
    const pageObj = 3 + i * 2;
    const contentObj = pageObj + 1;
    const content = contentLines.join('\n');
    objects[pageObj] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 ${fontObj} 0 R /F2 ${fontBoldObj} 0 R >> >> /Contents ${contentObj} 0 R >>`;
    objects[contentObj] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });
  objects[fontObj] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[fontBoldObj] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  const maxObj = fontBoldObj;
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let i = 1; i <= maxObj; i++) {
    offsets[i] = pdf.length;
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${maxObj + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= maxObj; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${maxObj + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = String(args.namaFile || 'SPTJM.pdf');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
}

export async function ensureRiwayatVersiStep19Sptjm(fetchAll: any, api: any) {
  try {
    const tg = '28/12/2026';
    const vs = 'Step 19 SPTJM tambah Extract PDF untuk 1 draf';
    const pb = 'Step 19 SPTJM tambah Extract PDF untuk 1 draf yang sedang dipratinjau, di samping Unduh Excel, diminta Pengawas Keuangan.';
    const pm = 'Pengawas Keuangan';
    for (const coll of ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi']) {
      try {
        const ex = await fetchAll(coll).catch(() => [] as any[]);
        if (ex.some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '28/12/2026' || t === '2026-12-28') && String(v.versi || v.namaVersi || '') === vs; })) return;
        if (ex.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-step19-sptj-2026-12-28' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-step19-sptj-2026-12-28' }); } catch {}
  } catch {}
}
