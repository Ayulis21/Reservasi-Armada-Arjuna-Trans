
import React, { useState } from 'react';
import { AppState, Order } from '../types';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Cell
} from 'recharts';
import { Search, Receipt, Users, Zap, Briefcase, TrendingUp, Filter, Printer } from 'lucide-react';
import Documents from './Documents';

const Reports: React.FC<{ state: AppState }> = ({ state }) => {
  const [activeTab, setActiveTab] = useState<'piutang' | 'kinerja'>('piutang');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrderForHistory, setSelectedOrderForHistory] = useState<Order | null>(null);
  const [selectedOrderForDoc, setSelectedOrderForDoc] = useState<Order | null>(null);
  const [performanceDates, setPerformanceDates] = useState({ start: '', end: '' });

  // Calculate performance based on filtered dates
  const crewPerformanceData = state.crew.map(c => {
    // Count trips within date range if filter active
    const tripsInPeriod = state.orders.filter(o => {
      if (o.status !== 'Completed') return false;
      const oDate = new Date(o.departureTime);
      const isAssigned = o.assignments.some(as => as.crewId === c.id || as.helperId === c.id);
      
      let matchesDate = true;
      if (performanceDates.start) matchesDate = matchesDate && (oDate >= new Date(performanceDates.start));
      if (performanceDates.end) matchesDate = matchesDate && (oDate <= new Date(performanceDates.end));
      
      return isAssigned && matchesDate;
    }).length;

    // Sum kilometers within date range if filter active
    const kmInPeriod = state.orders.filter(o => {
      if (o.status !== 'Completed') return false;
      const oDate = new Date(o.departureTime);
      const isAssigned = o.assignments.some(as => as.crewId === c.id || as.helperId === c.id);
      
      let matchesDate = true;
      if (performanceDates.start) matchesDate = matchesDate && (oDate >= new Date(performanceDates.start));
      if (performanceDates.end) matchesDate = matchesDate && (oDate <= new Date(performanceDates.end));
      
      return isAssigned && matchesDate;
    }).reduce((acc, curr) => acc + (curr.distanceKm || 0), 0);

    return {
      name: c.name,
      trips: performanceDates.start || performanceDates.end ? tripsInPeriod : c.totalTrips,
      km: performanceDates.start || performanceDates.end ? kmInPeriod : (c.totalKm || 0),
      role: c.role
    };
  }).sort((a, b) => b.km - a.km);

  // Filter piutang data
  const piutangOrders = state.orders.filter(o => {
    const matchesSearch = o.customerName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch && (o.status === 'Approved' || o.status === 'Completed');
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Tab Switcher omitted for brevity during edit, matching existing structure */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Pusat Laporan & Analitik</h2>
          <p className="text-slate-500 text-sm">Monitoring sisa piutang pelanggan dan produktivitas tim.</p>
        </div>
        <div className="flex bg-white p-1 rounded-2xl border border-slate-200 shadow-sm w-fit">
           <button 
            onClick={() => setActiveTab('piutang')}
            className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'piutang' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-slate-600'}`}
           >
              Laporan Pembayaran
           </button>
           <button 
            onClick={() => setActiveTab('kinerja')}
            className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'kinerja' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-slate-600'}`}
           >
              Laporan Kinerja Kru
           </button>
        </div>
      </div>

      {activeTab === 'piutang' ? (
        <div className="space-y-6">
           <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
              <div className="relative">
                 <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                 <input 
                  className="w-full bg-slate-50 border-none rounded-2xl py-3 pl-12 pr-6 text-sm font-bold focus:ring-2 focus:ring-indigo-500 transition-all font-bold" 
                  placeholder="Cari nama pelanggan..." 
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                 />
              </div>
           </div>

           <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                 <table className="w-full text-left">
                    <thead>
                       <tr className="bg-slate-50">
                          <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Pelanggan & Jatuh Tempo</th>
                          <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Total Sewa</th>
                          <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Dibayar</th>
                          <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Sisa Piutang</th>
                          <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Aksi</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                       {piutangOrders.map((o) => (
                          <tr key={o.id} className="hover:bg-slate-50/50 transition-colors group">
                             <td className="px-8 py-6">
                                <p className="font-black text-slate-800 tracking-tight leading-none mb-1">{o.customerName}</p>
                                <div className="flex items-center space-x-2">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase">{o.id}</span>
                                  <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                                  <span className={`text-[9px] font-black uppercase ${new Date(o.dueDate || '') < new Date() ? 'text-red-500 animate-pulse' : 'text-amber-500'}`}>
                                    Due: {o.dueDate ? new Date(o.dueDate).toLocaleDateString('id-ID') : '-'}
                                  </span>
                                </div>
                             </td>
                             <td className="px-8 py-6 font-bold text-slate-600 text-sm">Rp {o.totalPrice.toLocaleString()}</td>
                             <td className="px-8 py-6 font-bold text-emerald-500 text-sm">Rp {o.downPayment.toLocaleString()}</td>
                             <td className="px-8 py-6">
                                <span className={`font-black tracking-tighter text-lg ${o.remainingBalance > 0 ? 'text-red-500' : 'text-slate-400'}`}>
                                   Rp {o.remainingBalance.toLocaleString()}
                                </span>
                             </td>
                             <td className="px-8 py-6 text-right flex items-center justify-end gap-2">
                                <button 
                                  onClick={() => setSelectedOrderForHistory(o)}
                                  className="bg-indigo-50 text-indigo-600 px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all"
                                >
                                  Riwayat
                                </button>
                                <button 
                                  onClick={() => setSelectedOrderForDoc(o)}
                                  className="bg-slate-900 text-white p-2 rounded-xl hover:bg-indigo-600 transition-all"
                                  title="Cetak Invoice/Surat Jalan"
                                >
                                  <Printer size={14} />
                                </button>
                             </td>
                          </tr>
                       ))}
                    </tbody>
                 </table>
              </div>
           </div>
        </div>
      ) : (
        /* KINERJA KRU SECTION OMITTED DURING EDIT TO FOCUS ON PIUTANG */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
           <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-[0.2em] flex items-center">
                   <Briefcase size={18} className="mr-3 text-indigo-600" />
                   Produktivitas Kru
                </h3>
                <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-2xl">
                   <Filter size={14} className="text-slate-400 ml-2" />
                   <input type="date" value={performanceDates.start} onChange={e => setPerformanceDates({...performanceDates, start: e.target.value})} className="bg-transparent border-none text-[10px] font-bold py-1" />
                   <span className="text-slate-300">-</span>
                   <input type="date" value={performanceDates.end} onChange={e => setPerformanceDates({...performanceDates, end: e.target.value})} className="bg-transparent border-none text-[10px] font-bold py-1" />
                </div>
              </div>
              <div className="h-96">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={crewPerformanceData} layout="vertical" margin={{ left: 20 }}>
                       <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                       <XAxis type="number" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                       <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 11, fontWeight: 'bold'}} />
                       <Tooltip 
                        contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                       />
                       <Bar dataKey="km" radius={[0, 10, 10, 0]} barSize={20}>
                          {crewPerformanceData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : '#cbd5e1'} />
                          ))}
                       </Bar>
                    </BarChart>
                 </ResponsiveContainer>
              </div>
           </div>

           <div className="space-y-6">
              <div className="bg-indigo-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-indigo-100 relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-8 opacity-10 scale-150 rotate-12">
                   <TrendingUp size={100} />
                 </div>
                 <div className="relative z-10">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 mb-8">Kru Terbaik (MVP)</p>
                    <div className="flex items-center space-x-6">
                       <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-3xl font-black italic">
                          1
                       </div>
                       <div>
                          <h4 className="text-2xl font-black tracking-tight">{crewPerformanceData[0]?.name}</h4>
                          <p className="text-xs font-bold opacity-70 uppercase tracking-widest">{crewPerformanceData[0]?.role}</p>
                       </div>
                    </div>
                    <div className="mt-8 flex items-center space-x-2">
                       <Zap size={20} className="text-amber-300" />
                       <span className="text-2xl font-black">{(crewPerformanceData[0]?.km || 0).toLocaleString()} Km</span>
                       <span className="text-xs font-bold opacity-60 uppercase tracking-widest">({crewPerformanceData[0]?.trips || 0} Trips)</span>
                    </div>
                 </div>
              </div>

              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                 <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-6">Analisa Adil</h4>
                 <div className="space-y-4">
                    <p className="text-xs text-slate-500 font-medium italic">Sistem otomatis merekomendasikan kru dengan total kilometer (Km) paling sedikit untuk pemerataan beban kerja lapangan secara adil.</p>
                    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                       <span className="text-[10px] font-black text-slate-600 uppercase">Gap Tertinggi</span>
                       <span className="text-sm font-black text-indigo-600">
                          {((crewPerformanceData[0]?.km || 0) - (crewPerformanceData[crewPerformanceData.length - 1]?.km || 0)).toLocaleString()} Km
                       </span>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* Payment History Modal */}
      {selectedOrderForDoc && (
        <Documents 
          order={selectedOrderForDoc} 
          state={state} 
          onClose={() => setSelectedOrderForDoc(null)} 
        />
      )}
      {selectedOrderForHistory && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-10 border border-white shadow-2xl animate-in zoom-in-95 duration-300">
             <div className="flex justify-between items-start mb-8">
                <div>
                   <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter italic border-l-4 border-indigo-600 pl-4 mb-1">Riwayat Cicilan</h3>
                   <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest pl-5">{selectedOrderForHistory.customerName}</p>
                </div>
                <button onClick={() => setSelectedOrderForHistory(null)} className="text-slate-300 hover:text-slate-600 transition-colors">
                   <Users size={24} />
                </button>
             </div>

             <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                {selectedOrderForHistory.paymentHistory.length === 0 ? (
                  <div className="text-center py-10 opacity-30 italic">Belum ada riwayat pembayaran.</div>
                ) : (
                  selectedOrderForHistory.paymentHistory.map(pay => (
                    <div key={pay.id} className="bg-slate-50 p-4 rounded-2xl flex items-center justify-between border border-slate-100">
                       <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                             <Receipt size={18} />
                          </div>
                          <div>
                             <p className="text-xs font-black text-slate-800 tracking-tight">Rp {pay.amount.toLocaleString()}</p>
                             <p className="text-[9px] text-slate-400 font-bold uppercase">{new Date(pay.date).toLocaleDateString('id-ID')}</p>
                          </div>
                       </div>
                       <div className="text-right">
                          <p className="text-[9px] font-black text-slate-300 uppercase italic">{pay.note}</p>
                       </div>
                    </div>
                  ))
                )}
             </div>

             <div className="mt-8 pt-8 border-t border-slate-100 flex justify-between items-center">
                <div>
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sisa Piutang</p>
                   <p className="text-2xl font-black text-red-500 tracking-tighter">Rp {selectedOrderForHistory.remainingBalance.toLocaleString()}</p>
                </div>
                <button onClick={() => setSelectedOrderForHistory(null)} className="bg-slate-900 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest">Tutup</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
