// Extract PDF Buku Bantu Bahan Pangan — Lampiran X.d
// Tombol Extract PDF di samping Unduh Excel (Laporan > Buku Bantu Bahan Pangan).
// Isi PDF: judul, periode filter Tanggal Awal - Tanggal Akhir, tabel sama
// dengan layar (1 baris per item, tanggal bayar, hanya lunas), baris
// TOTAL TOTAL JUMLAH, halaman berikutnya Lembar Pengesahan 3 tanda tangan.
// Nama penandatangan dari pengaturan TTD tersimpan; Perwakilan Yayasan/Mitra
// dikosongkan bila belum ada di pengaturan. Blob + a.click saja, tanpa print.

export type BukuBantuBahanPanganPdfRow = {
  tanggal: string;
  noBukti: string;
  noInvoice?: string;
  noPO?: string;
  uraian: string;
  jumlah: number;
  satuan: string;
  harga: number;
  total: number;
  keterangan: string;
};

const fmtTanggalId = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
};
const fmtRpId = (n: any) => {
  const num = Number(n);
  return 'Rp ' + Math.round(isFinite(num) ? num : 0).toLocaleString('id-ID');
};
const fmtQtyId = (n: any) => {
  const num = Number(n);
  return (Math.round((isFinite(num) ? num : 0) * 100) / 100).toLocaleString('id-ID');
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

export function unduhPdfBukuBantuBahanPangan(args: {
  awal: string;
  akhir: string;
  bulanNama: string;
  tahun: number;
  identitas: string;
  rows: BukuBantuBahanPanganPdfRow[];
  pengawas: string;
  yayasan: string;
  kepala: string;
}) {
  const { awal, akhir, bulanNama, tahun, identitas } = args;
  const list = (Array.isArray(args.rows) ? [...args.rows] : [])
    .sort((a: any, b: any) => String(a?.tanggal || '').localeCompare(String(b?.tanggal || '')) || String(a?.noBukti || '').localeCompare(String(b?.noBukti || '')) || String(a?.uraian || '').localeCompare(String(b?.uraian || '')));
  const totalJumlah = list.reduce((a: number, r: any) => a + (Number(r?.total) || 0), 0);

  // Landscape A4: 842 x 595
  const PW = 842;
  const PH = 595;
  const M = 36;
  const cols = [
    { label: 'No', w: 28 },
    { label: 'Tanggal Bayar', w: 64 },
    { label: 'No Invoice', w: 82 },
    { label: 'No PO', w: 82 },
    { label: 'Nama Barang', w: 172 },
    { label: 'Satuan', w: 54 },
    { label: 'Qty', w: 50 },
    { label: 'Harga Satuan', w: 84 },
    { label: 'Jumlah', w: 94 },
  ];
  const tableW = cols.reduce((a: number, c: any) => a + c.w, 0); // 710
  const x0 = Math.round((PW - tableW) / 2);
  const colX: number[] = [];
  { let cx = x0; cols.forEach((c: any) => { colX.push(cx); cx += c.w; }); }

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
  const rect = (x: number, yBottom: number, w: number, h: number) => {
    cmds.push(`n ${Math.round(x)} ${Math.round(yBottom)} ${Math.round(w)} ${Math.round(h)} re S`);
  };
  const hline = (x1: number, y: number, x2: number) => {
    cmds.push(`n ${Math.round(x1)} ${Math.round(y)} m ${Math.round(x2)} ${Math.round(y)} l S`);
  };

  const drawHeader = (yTop: number): number => {
    const hh = 26;
    const yBottom = yTop - hh;
    cols.forEach((c: any, i: number) => {
      rect(colX[i], yBottom, c.w, hh);
      const label = c.label;
      const size = 7;
      const w = textW(label, size);
      const tx = colX[i] + Math.max(2, (c.w - w) / 2);
      T(tx, yBottom + 10, size, true, label);
    });
    return yBottom;
  };

  // ---- Halaman tabel ----
  let y = PH - 42;
  TC('BUKU BANTU BAHAN PANGAN - LAMPIRAN X.d', y, 13, true); y -= 18;
  TC(`Periode: ${fmtTanggalId(awal)} s.d. ${fmtTanggalId(akhir)}`, y, 10, false); y -= 14;
  TC(`ID SPPG dan Nama SPPG : ${identitas || ''}`, y, 9, false); y -= 14;
  TC(`Bulan : ${bulanNama} ${tahun}`, y, 9, false); y -= 10;
  TC('catatan : real time pencatatan, dibuat berurutan', y, 8, false); y -= 16;
  y = drawHeader(y);
  const rowH = 14;
  const bottomLimit = 36;
  const drawRow = (cells: string[], bold: boolean, aligns?: string[]) => {
    const yBottom = y - rowH;
    cols.forEach((_c: any, i: number) => rect(colX[i], yBottom, cols[i].w, rowH));
    cells.forEach((cell: string, i: number) => {
      const size = 7;
      const txt = trunc(cell, Math.floor(cols[i].w / (size * 0.52)) - 1);
      const w = textW(txt, size);
      const align = aligns?.[i] || 'left';
      let tx = colX[i] + 3;
      if (align === 'right') tx = colX[i] + cols[i].w - w - 3;
      else if (align === 'center') tx = colX[i] + Math.max(2, (cols[i].w - w) / 2);
      T(tx, yBottom + 4, size, bold, txt);
    });
    y = yBottom;
  };

  if (!list.length) {
    const yBottom = y - rowH;
    rect(x0, yBottom, tableW, rowH);
    T(x0 + 4, yBottom + 4, 7, false, 'Tidak ada transaksi Bahan Pangan lunas pada periode ini');
    y = yBottom;
  } else {
    list.forEach((r: any, i: number) => {
      if (y - rowH < bottomLimit) {
        newPage();
        y = PH - 42;
        TC('BUKU BANTU BAHAN PANGAN - LAMPIRAN X.d (lanjutan)', y, 11, true); y -= 16;
        y = drawHeader(y);
      }
      drawRow(
        [
          String(i + 1),
          fmtTanggalId(r?.tanggal),
          String(r?.noInvoice || r?.noBukti || '-'),
          String(r?.noPO || '-'),
          String(r?.uraian || ''),
          String(r?.satuan || ''),
          fmtQtyId(r?.jumlah),
          fmtRpId(r?.harga),
          fmtRpId(r?.total),
        ],
        false,
        ['center', 'left', 'left', 'left', 'left', 'left', 'right', 'right', 'right']
      );
    });
    // Baris TOTAL TOTAL JUMLAH
    if (y - rowH < bottomLimit) {
      newPage();
      y = PH - 42;
      TC('BUKU BANTU BAHAN PANGAN - LAMPIRAN X.d (lanjutan)', y, 11, true); y -= 16;
      y = drawHeader(y);
    }
    const yBottom = y - rowH;
    // label membentang kolom 0..7, nilai di kolom Jumlah
    rect(x0, yBottom, tableW - cols[8].w, rowH);
    rect(colX[8], yBottom, cols[8].w, rowH);
    const label = 'Total TOTAL JUMLAH';
    T(x0 + 4, yBottom + 4, 7, true, label);
    const val = fmtRpId(totalJumlah);
    T(colX[8] + cols[8].w - textW(val, 7) - 3, yBottom + 4, 7, true, val);
    y = yBottom;
  }
  // Nomor halaman di tiap halaman tabel
  pages.push(cmds); cmds = [];
  const tablePageCount = pages.length;
  for (let i = 0; i < tablePageCount; i++) {
    const footer = `Halaman ${i + 1} dari ${tablePageCount + 1}`;
    pages[i].push(`BT /F1 7 Tf ${Math.round((PW - textW(footer, 7)) / 2)} 20 Td (${escapePdf(footer)}) Tj ET`);
  }

  // ---- Halaman Lembar Pengesahan ----
  cmds = [];
  let py = PH - 60;
  TC('LEMBAR PENGESAHAN', py, 14, true); py -= 22;
  TC('BUKU BANTU BAHAN PANGAN - LAMPIRAN X.d', py, 11, true); py -= 20;
  wrapText('Buku Bantu Bahan Pangan ini telah diperiksa dan disahkan sesuai dengan transaksi Bahan Pangan lunas pada periode di atas.', 110).forEach((t: string) => { T(M, py, 10, false, t); py -= 15; });
  py -= 4;
  T(M, py, 10, false, `Periode: ${fmtTanggalId(awal)} s.d. ${fmtTanggalId(akhir)}`); py -= 16;
  T(M, py, 10, false, `Bulan : ${bulanNama} ${tahun}`); py -= 16;
  T(M, py, 10, false, `ID SPPG dan Nama SPPG : ${identitas || ''}`); py -= 16;
  T(M, py, 10, true, `Total TOTAL JUMLAH (Rp.) : ${fmtRpId(totalJumlah)}`); py -= 36;

  const signers = [
    { jabatan: 'Pengawas Keuangan', nama: String(args.pengawas || '').trim() },
    { jabatan: 'Perwakilan Yayasan / Mitra', nama: String(args.yayasan || '').trim() },
    { jabatan: 'Kepala SPPG', nama: String(args.kepala || '').trim() },
  ];
  const colW = (PW - M * 2) / 3;
  signers.forEach((s: any, i: number) => {
    const cx = M + i * colW;
    const centerX = cx + colW / 2;
    const putC = (text: string, yy: number, size: number, bold: boolean) => {
      const w = textW(text, size);
      T(centerX - w / 2, yy, size, bold, text);
    };
    putC(s.jabatan, py, 10, true);
    // Perwakilan Yayasan / Mitra dikosongkan bila belum ada di pengaturan.
    const namaTampil = s.nama ? s.nama : (i === 1 ? '' : '____________________');
    if (namaTampil) putC(trunc(namaTampil, 34), py - 62, 10, true);
    putC('Nama Terang', py - 78, 9, false);
    putC(`Jabatan: ${s.jabatan}`, py - 92, 9, false);
    putC(`Sidoarjo, ____ ${tahun}`, py - 106, 9, false);
    hline(cx + 12, py - 68, cx + colW - 12);
  });
  pages.push(cmds); cmds = [];
  // Nomor halaman pengesahan
  {
    const footer = `Halaman ${pages.length} dari ${pages.length}`;
    pages[pages.length - 1].push(`BT /F1 7 Tf ${Math.round((PW - textW(footer, 7)) / 2)} 20 Td (${escapePdf(footer)}) Tj ET`);
  }

  // ---- Rakit PDF ----
  const pageCount = pages.length;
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
  a.download = `Buku_Bantu_Bahan_Pangan_Lampiran_Xd_Extract_${String(awal || '').slice(0, 10)}_sampai_${String(akhir || '').slice(0, 10)}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
}

// Riwayat Versi 27/12/2026 — tambah Extract PDF di Buku Bantu Bahan Pangan (idempotent).
export async function ensureRiwayatVersiExtractPdfBukuBantuBahanPangan(fetchAll: any, api: any) {
  try {
    const tg = '27/12/2026';
    const vs = 'Tambah Extract PDF Buku Bantu Bahan Pangan';
    const pb = 'tambah Extract PDF di Buku Bantu Bahan Pangan, diminta pengguna.';
    const pm = 'Pengawas Keuangan';
    for (const coll of ['sppg_riwayat_versi', 'sppg_riwayat', 'riwayat_versi']) {
      try {
        const ex = await fetchAll(coll).catch(() => [] as any[]);
        if (ex.some((r: any) => { const v = r.value || {}; const t = String(v.tanggal || v.tanggalVersi || ''); return (t === '27/12/2026' || t === '2026-12-27') && String(v.versi || v.namaVersi || '') === vs; })) return;
        if (ex.length > 0) {
          try { await api('records.create', { collection: coll, value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-extract-pdf-buku-bantu-bahan-pangan-2026-12-27' }); return; } catch (e: any) { if (String(e?.message || '').includes('idempotency key reused')) return; }
        }
      } catch {}
    }
    try { await api('records.create', { collection: 'sppg_riwayat_versi', value: { tanggal: tg, versi: vs, perubahan: pb, peminta: pm }, idempotency_key: 'riwayat-versi-extract-pdf-buku-bantu-bahan-pangan-2026-12-27' }); } catch {}
  } catch {}
}
