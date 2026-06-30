
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AppState } from '../types';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, MapPin, Bus, ArrowLeft, PlusCircle } from 'lucide-react';

const Schedule: React.FC<{ state: AppState }> = ({ state }) => {
  const location = useLocation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayOrders, setSelectedDayOrders] = useState<{day: number, orders: any[]} | null>(null);
  const isAdminRoute = location.pathname.startsWith('/admin');

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const days = [];
  for (let i = 0; i < firstDayOfMonth(year, month); i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth(year, month); i++) {
    days.push(i);
  }

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDayOrders(null);
  };
  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDayOrders(null);
  };

  const getOrdersForDay = (day: number) => {
    const d = new Date(year, month, day);
    d.setHours(0, 0, 0, 0);
    return state.orders.filter(o => {
      const start = new Date(o.departureTime);
      start.setHours(0, 0, 0, 0);
      const end = new Date(o.returnTime);
      end.setHours(23, 59, 59, 999);
      return (d >= start && d <= end) && (o.status === 'Approved' || o.status === 'Scheduled' || o.status === 'On Trip' || o.status === 'Completed');
    });
  };

  const getFleetUtilization = (orders: any[]) => {
    const assignedArmadaIds = new Set();
    orders.forEach(o => {
      o.assignments.forEach((as: any) => {
        if (as.armadaId) assignedArmadaIds.add(as.armadaId);
      });
    });
    return assignedArmadaIds.size;
  };

  return (
    <div className={`space-y-8 animate-in fade-in duration-500 pb-20 ${!isAdminRoute ? 'max-w-6xl mx-auto' : ''}`}>
      {!isAdminRoute && (
        <div className="flex items-center justify-between px-6 py-6 border-b border-slate-50 mb-8 sticky top-0 bg-white/80 backdrop-blur-md z-30">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">
              <ArrowLeft size={18} />
            </div>
            <span className="text-xs font-black uppercase tracking-widest text-slate-400 group-hover:text-indigo-600 transition-colors">Kembali</span>
          </Link>
          <span className="text-2xl font-black text-slate-800 italic">ArjunaTrans</span>
          <div className="w-10"></div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl overflow-hidden min-h-[650px] flex flex-col">
            <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-indigo-600 text-white">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-indigo-400">
                    <CalendarIcon size={24} />
                </div>
                <div>
                    <h2 className="text-2xl font-black tracking-tight leading-none uppercase italic">
                      {currentDate.toLocaleString('id-ID', { month: 'long', year: 'numeric' })}
                    </h2>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-60 mt-1">
                       Jadwal Perjalanan Armada
                    </p>
                </div>
              </div>
              <div className="flex space-x-2">
                <button onClick={prevMonth} className="p-3 hover:bg-white/10 rounded-xl transition-all"><ChevronLeft size={20} /></button>
                <button onClick={nextMonth} className="p-3 hover:bg-white/10 rounded-xl transition-all"><ChevronRight size={20} /></button>
              </div>
            </div>

            <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50">
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(d => (
                <div key={d} className="py-4 text-center text-[10px] font-black uppercase text-slate-400 tracking-widest">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 flex-1">
              {days.map((day, idx) => {
                const orders = day ? getOrdersForDay(day) : [];
                const usedUnitsCount = getFleetUtilization(orders);
                const totalUnits = state.armada.length;
                const availableUnits = totalUnits - usedUnitsCount;
                
                const isToday = day === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
                const isSelected = selectedDayOrders?.day === day;
                const isVeryBusy = usedUnitsCount > 0 && availableUnits <= 2;

                return (
                  <div 
                    key={idx} 
                    onClick={() => day && setSelectedDayOrders({ day, orders })}
                    className={`border-r border-b border-slate-50 p-2 group transition-all cursor-pointer min-h-[130px] ${!day ? 'bg-slate-50/30' : 'hover:bg-indigo-50/20'} ${isSelected ? 'bg-indigo-50 ring-2 ring-inset ring-indigo-500 z-10' : ''}`}
                  >
                    {day && (
                      <div className="flex flex-col h-full">
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-[11px] font-black flex items-center justify-center w-6 h-6 rounded-lg transition-all ${isToday ? 'bg-indigo-600 text-white shadow-lg' : isSelected ? 'bg-indigo-100 text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'}`}>
                              {day}
                            </span>
                            {usedUnitsCount > 0 && (
                               <div className={`flex items-center px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter ${isVeryBusy ? 'bg-orange-100 text-orange-600' : 'bg-blue-50 text-blue-600'}`}>
                                  {usedUnitsCount} Unit
                               </div>
                            )}
                          </div>
                          
                          <div className="space-y-1 overflow-y-auto pr-1 flex-1 custom-scrollbar max-h-[85px]">
                            {orders.flatMap(o => o.assignments).slice(0, 3).map((as: any, i: number) => {
                              const bus = state.armada.find(a => a.id === as.armadaId);
                              const armadaName = bus ? bus.name : (as.platLuar || 'Armada Luar');
                              return (
                                <div 
                                  key={i} 
                                  className="text-[7.5px] font-bold text-slate-500 line-clamp-1 uppercase tracking-tighter bg-white/60 p-1 rounded border border-slate-100"
                                >
                                  {armadaName}
                                </div>
                              );
                            })}
                            {orders.flatMap(o => o.assignments).length > 3 && (
                              <div className="text-[7px] font-black text-indigo-400 text-center uppercase tracking-widest pt-1">
                                +{orders.flatMap(o => o.assignments).length - 3} Lagi...
                              </div>
                            )}
                          </div>

                          {day && (
                            <div className="mt-auto pt-2">
                               <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full transition-all duration-1000 ${isVeryBusy ? 'bg-orange-500' : 'bg-emerald-400'}`}
                                    style={{ width: `${(usedUnitsCount / Math.max(1, totalUnits)) * 100}%` }}
                                  ></div>
                               </div>
                            </div>
                          )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* DETAIL SIDE PANEL */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl p-8 sticky top-10 min-h-[400px] flex flex-col">
            {selectedDayOrders ? (
              <div className="animate-in fade-in slide-in-from-right-10 duration-500 flex flex-col flex-1">
                <div className="mb-6">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Agenda Operasional</h3>
                  <p className="text-2xl font-black text-slate-800 italic uppercase">
                    {selectedDayOrders.day} {currentDate.toLocaleString('id-ID', { month: 'long' })}
                  </p>
                  <div className="h-1 w-10 bg-indigo-600 mt-2 rounded-full"></div>
                </div>

                {/* Availability Status */}
                <div className="bg-indigo-600 rounded-3xl p-5 mb-6 text-white overflow-hidden relative">
                   <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-600/20 rounded-full -translate-y-12 translate-x-12 blur-2xl"></div>
                   <div className="relative z-10 space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Total Armada</span>
                        <span className="text-xl font-black italic">{state.armada.length}</span>
                      </div>
                      <div className="flex justify-between items-center bg-white/5 p-3 rounded-2xl">
                         <div className="space-y-0.5">
                            <p className="text-[8px] font-black uppercase tracking-widest text-emerald-400">Tersedia</p>
                            <p className="text-lg font-black">{state.armada.length - getFleetUtilization(selectedDayOrders.orders)} Unit</p>
                         </div>
                         <div className="w-px h-8 bg-white/10"></div>
                         <div className="space-y-0.5 text-right">
                            <p className="text-[8px] font-black uppercase tracking-widest text-orange-400">Beroperasi</p>
                            <p className="text-lg font-black">{getFleetUtilization(selectedDayOrders.orders)} Unit</p>
                         </div>
                      </div>
                   </div>
                </div>

                <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                  {selectedDayOrders.orders.length > 0 ? (
                    selectedDayOrders.orders.map(o => (
                      <div key={o.id} className="bg-white border border-slate-100 p-5 rounded-3xl group hover:border-indigo-200 transition-all shadow-sm">
                        <div className="flex items-center justify-between mb-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          <span>{o.id}</span>
                          <span className={`px-2 py-0.5 rounded-lg ${o.status === 'On Trip' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'}`}>
                            {o.status === 'Approved' ? 'Disetujui' : o.status === 'On Trip' ? 'Di Jalan' : o.status}
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-slate-800 mb-2 uppercase">{o.customerName}</h4>
                        <div className="flex items-center text-slate-500 text-[10px] font-bold mb-4">
                          <MapPin size={10} className="mr-1.5 text-indigo-400" />
                          {o.destination}
                        </div>
                        
                        <div className="space-y-2 pt-3 border-t border-slate-50">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Unit Ditugaskan:</p>
                            <div className="flex flex-wrap gap-1.5">
                               {o.assignments.length > 0 ? o.assignments.map((as: any, i: number) => {
                                 const bus = state.armada.find(a => a.id === as.armadaId);
                                 return (
                                   <div key={i} className="flex items-center gap-1.5 bg-slate-50 px-2 py-1.5 rounded-lg border border-slate-100">
                                      <Bus size={10} className="text-indigo-600" />
                                      <span className="text-[9px] font-black text-slate-700 uppercase">{bus ? bus.name : as.platLuar || 'Rekanan'}</span>
                                   </div>
                                 );
                               }) : (
                                 <p className="text-[9px] font-bold text-slate-300 italic">Belum ada plotting unit</p>
                               )}
                            </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center py-10 opacity-40">
                      <CalendarIcon size={40} className="text-slate-200 mb-4" />
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Garasi Penuh / Tidak ada jadwal</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-20">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-200 mb-6 border border-slate-100">
                  <CalendarIcon size={32} />
                </div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Monitor Unit</h3>
                <p className="text-[10px] font-bold text-slate-300 leading-relaxed px-4 italic">Klik pada tanggal di kalender untuk melihat daftar armada yang bertugas serta sisa kapasitas garasi.</p>
              </div>
            )}
          </div>
        </div>
      </div>
  </div>
  );
};

export default Schedule;
