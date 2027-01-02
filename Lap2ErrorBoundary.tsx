import React from 'react';
import { fmtRp } from './format';

// Lap2ErrorBoundary — dipindah apa adanya dari App.tsx (pecah file, tanpa ubah isi).
export class Lap2ErrorBoundary extends React.Component<{children:React.ReactNode},{hasError:boolean}>{
  state = {hasError:false};
  static getDerivedStateFromError(){ return {hasError:true}; }
  componentDidCatch(){ /* sengaja diam: fallback tabel 0 ditampilkan di bawah */ }
  render(){
    if(this.state.hasError){
      return <section>
        <h2 className="text-xl font-extrabold [overflow-wrap:anywhere]">Laporan 2 Mingguan Penggunaan Dana</h2>
        <p className="text-[13px] text-slate-500 mt-2 [overflow-wrap:anywhere]">Data belum ada. Tabel di bawah ditampilkan dengan angka 0.</p>
        <div className="card mt-4 overflow-hidden"><div className="overflow-x-auto scroll-thin"><table className="w-full min-w-[640px]"><thead><tr><th className="th">Uraian</th><th className="th text-right">Jumlah (Rp)</th></tr></thead><tbody>
          <tr><td className="td">Saldo Awal</td><td className="td text-right num font-bold">{fmtRp(0)}</td></tr>
          <tr><td className="td">Pemasukan</td><td className="td text-right num font-bold">{fmtRp(0)}</td></tr>
          <tr><td className="td">Pengeluaran</td><td className="td text-right num font-bold">{fmtRp(0)}</td></tr>
          <tr><td className="td font-extrabold">Sisa Dana</td><td className="td text-right num font-extrabold">{fmtRp(0)}</td></tr>
          <tr><td className="td" colSpan={2}>Belum ada data transaksi pada periode ini.</td></tr>
        </tbody></table></div></div>
      </section>;
    }
    return this.props.children;
  }
}
