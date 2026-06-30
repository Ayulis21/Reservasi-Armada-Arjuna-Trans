import React, { useState, useEffect } from 'react';
import { AppState, Order, Assignment } from '../types';
import { useSearchParams } from 'react-router-dom';
import { 
  Bus, Users, CheckCircle2, AlertCircle, Plus, Trash2, 
  ArrowRight, ShieldCheck, Zap, Truck, UserCheck, Calendar, MapPin
} from 'lucide-react';

const Plotting: React.FC<{ state: AppState, onUpdateOrders: (orders: Order[]) => void }> = ({ state, onUpdateOrders }) => {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const orderIdFromUrl = searchParams.get('orderId');

  useEffect(() => {
    if (orderIdFromUrl) {
      setSelectedOrderId(orderIdFromUrl);
    }
  }, [orderIdFromUrl]);
  
  // Orders for plotting (Approved or Scheduled)
  const plottableOrders = state.orders.filter(o => o.status === 'Approved' || o.status === 'Scheduled');
  const selectedOrder = state.orders.find(o => o.id === selectedOrderId);
  
  const totalSlotsRequested = selectedOrder 
    ? selectedOrder.fleetRequirements.reduce((sum, r) => sum + r.count, 0)
    : 0;

  const requestedTypes = selectedOrder
    ? selectedOrder.fleetRequirements.flatMap(r => Array(r.count).fill(r.type))
    : [];

  const handleAddAssignment = (orderId: string, assetType: 'Internal' | 'Rekanan') => {
    const updated = state.orders.map(o => {
      if (o.id === orderId) {
        const newAssignment: Assignment = {
          id: `as-${Date.now()}-${Math.random()}`,
          orderId,
          armadaId: null,
          crewId: null,
          assetType,
          poLuar: assetType === 'Rekanan' ? '' : undefined,
          platLuar: assetType === 'Rekanan' ? '' : undefined,
          costToPartner: assetType === 'Rekanan' ? 0 : undefined,
          seatsLuar: assetType === 'Rekanan' ? 0 : undefined,
        };
        return { ...o, assignments: [...o.assignments, newAssignment] };
      }
      return o;
    });
    onUpdateOrders(updated);
  };

  const handleRemoveAssignment = (orderId: string, asId: string) => {
    const updated = state.orders.map(o => {
      if (o.id === orderId) {
        return { ...o, assignments: o.assignments.filter(as => as.id !== asId) };
      }
      return o;
    });
    onUpdateOrders(updated);
  };

  const handleUpdateAssignment = (orderId: string, asId: string, updates: Partial<Assignment>) => {
    const updated = state.orders.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          assignments: o.assignments.map(as => as.id === asId ? { ...as, ...updates } : as)
        };
      }
      return o;
    });
    onUpdateOrders(updated);
  };

  // Logic Validasi: Cek status & bentrok armada
  const getArmadaStatus = (busId: string, startDate: string, endDate: string, currentOrderAsId?: string) => {
    const bus = state.armada.find(b => b.id === busId);
    if (!bus) return 'Unknown';
    if (bus.status === 'Maintenance') return 'Maintenance';
    
    const start = new Date(startDate);
    const end = new Date(endDate);

    const isClashing = state.orders.some(o => {
      if (o.status !== 'Approved' && o.status !== 'Completed') return false;
      const oStart = new Date(o.departureTime);
      const oEnd = new Date(o.returnTime);
      const overlaps = (start <= oEnd) && (end >= oStart);
      if (!overlaps) return false;
      return o.assignments.some(as => as.armadaId === bus.id && as.id !== currentOrderAsId);
    });

    return isClashing ? 'Used' : 'Ready';
  };

  const getCrewStatus = (crewId: string, startDate: string, endDate: string, currentOrderAsId?: string) => {
    const crew = state.crew.find(c => c.id === crewId);
    if (!crew) return 'Unknown';
    if (crew.status === 'Bertugas') return 'Bertugas';

    const start = new Date(startDate);
    const end = new Date(endDate);

    const isClashing = state.orders.some(o => {
      if (o.status !== 'Approved' && o.status !== 'Completed') return false;
      const oStart = new Date(o.departureTime);
      const oEnd = new Date(o.returnTime);
      const overlaps = (start <= oEnd) && (end >= oStart);
      if (!overlaps) return false;
      return o.assignments.some(as => (as.crewId === crew.id || as.helperId === crew.id) && as.id !== currentOrderAsId);
    });

    return isClashing ? 'Bertugas' : 'Ready';
  };

  // Prioritas Kru: Sort by totalKm ASC (Jarak Tempuh terendah)
  const getPrioritizedCrew = () => {
    return [...state.crew].sort((a, b) => (a.totalKm || 0) - (b.totalKm || 0));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-500" id="plotting-view-container">
      {/* List Orders Left Side */}
      <div className="lg:col-span-4 space-y-4" id="plotting-left-sidebar">
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm" id="plotting-orders-list-card">
           <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center mb-4">
              <Calendar size={18} className="mr-2 text-indigo-600" />
              Antrean Plotting
           </h3>
           <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar" id="plotting-orders-scroller">
              {plottableOrders.length === 0 ? (
                <div className="text-center py-10 opacity-40 italic text-xs">Belum ada pesanan disetujui.</div>
              ) : (
                plottableOrders.map(o => (
                  <button 
                    key={o.id}
                    id={`plotting-order-btn-${o.id}`}
                    onClick={() => setSelectedOrderId(o.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all ${
                      selectedOrderId === o.id 
                        ? 'bg-indigo-600 border-indigo-600 shadow-lg shadow-indigo-100 -translate-y-1' 
                        : 'bg-white border-slate-100 hover:border-indigo-300'
                    }`}
                  >
                     <div className="flex justify-between items-start mb-1">
                        <div className={`text-[8px] font-black uppercase tracking-widest ${selectedOrderId === o.id ? 'text-indigo-200' : 'text-slate-400'}`}>{o.id}</div>
                        {o.status === 'Scheduled' && <div className="bg-emerald-400 text-[6px] font-black text-white px-1.5 py-0.5 rounded uppercase tracking-widest">PLOTTED</div>}
                     </div>
                     <p className={`font-black tracking-tight ${selectedOrderId === o.id ? 'text-white' : 'text-slate-800'}`}>{o.customerName}</p>
                     <div className="flex justify-between items-center mt-3">
                        <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                          o.assignments.length >= o.fleetRequirements.reduce((s, r) => s + r.count, 0) ? 'bg-emerald-400 text-white' : 'bg-red-400 text-white'
                        }`}>
                           {o.assignments.length} / {o.fleetRequirements.reduce((s, r) => s + r.count, 0)} Unit
                        </div>
                        <ArrowRight size={14} className={selectedOrderId === o.id ? 'text-white' : 'text-slate-200'} />
                     </div>
                  </button>
                ))
              )}
           </div>
        </div>
      </div>

      {/* Detail Plotting Right Side */}
      <div className="lg:col-span-8" id="plotting-right-content">
        {!selectedOrder ? (
          <div className="h-full min-h-[400px] bg-white rounded-[3rem] border-2 border-dashed border-slate-100 flex flex-col items-center justify-center text-slate-300 space-y-4" id="plotting-empty-state">
             <UserCheck size={64} className="opacity-20" />
             <p className="font-bold italic text-sm">Pilih pesanan di sebelah kiri untuk mulai plotting.</p>
          </div>
        ) : (
          <div className="space-y-6 animate-in slide-in-from-right-8 duration-500" id="plotting-detail-form-container">
             <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden" id="plotting-active-order-header">
                <div className="absolute top-0 right-0 p-10 text-slate-50 opacity-20 -rotate-12 translate-x-1/3">
                   <Truck size={120} />
                </div>
                <div className="relative z-10">
                   <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
                      <div>
                         <h3 className="text-3xl font-black text-slate-800 tracking-tighter leading-none mb-2">{selectedOrder.customerName}</h3>
                         <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
                            <span className="flex items-center"><MapPin size={14} className="mr-1" /> {selectedOrder.destination}</span>
                            <span className="text-slate-100">|</span>
                            <span className="text-indigo-600">{new Date(selectedOrder.departureTime).toLocaleDateString()} - {new Date(selectedOrder.returnTime).toLocaleDateString()}</span>
                            <span className="text-slate-100">|</span>
                            <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-black text-[9px] uppercase">
                               MUST PLOT: {selectedOrder.fleetRequirements.map(r => `${r.count} ${r.type}`).join(' & ')}
                            </span>
                         </div>
                      </div>
                      <div className="flex space-x-2">
                         <button 
                           id="add-internal-fleet-btn"
                           onClick={() => handleAddAssignment(selectedOrder.id, 'Internal')}
                           className="bg-slate-900 text-white px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-xl"
                         >+ Armada Int</button>
                         <button 
                           id="add-rekanan-fleet-btn"
                           onClick={() => handleAddAssignment(selectedOrder.id, 'Rekanan')}
                           className="bg-white border-2 border-slate-900 text-slate-900 px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all"
                         >+ Rekanan</button>
                      </div>
                   </div>

                   {/* PROGRESS BAR PLOTTING */}
                   <div className="w-full bg-slate-50 h-3 rounded-full overflow-hidden flex" id="plotting-progress-bar">
                      {Array.from({ length: totalSlotsRequested }).map((_, i) => (
                        <div 
                          key={i} 
                          className={`flex-1 border-r border-white last:border-0 ${
                            i < selectedOrder.assignments.length ? 'bg-indigo-600' : 'bg-slate-200'
                          }`}
                        ></div>
                      ))}
                   </div>
                   <p className="text-[10px] font-black uppercase text-slate-400 mt-2 tracking-widest">
                      Kebutuhan: {selectedOrder.assignments.length} dari {totalSlotsRequested} Unit terpenuhi
                   </p>
                </div>
             </div>

             <div className="space-y-4" id="plotting-slots-list">
                {Array.from({ length: totalSlotsRequested }).map((_, slotIdx) => {
                  // Find existing assignment for this slot or show "Add" button placeholder logic
                  const slotAssignment = selectedOrder.assignments[slotIdx];
                  const sortedCrew = getPrioritizedCrew();
                  const targetType = requestedTypes[slotIdx];

                  return (
                    <div key={slotAssignment?.id || `slot-${slotIdx}`} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-all animate-in slide-in-from-left-4 duration-300" id={`plotting-slot-card-${slotIdx}`}>
                       <div className="flex items-center justify-between mb-6">
                          <div className="flex items-center space-x-3">
                             <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-indigo-600 font-black">
                                {slotIdx + 1}
                             </div>
                             {!slotAssignment ? (
                               <div className="flex flex-col">
                                 <span className="text-[12px] font-black text-red-500 uppercase">BUTUH: {targetType}</span>
                                 <span className="text-[8px] font-bold text-slate-300 uppercase tracking-widest italic">Slot Belum Terisi</span>
                               </div>
                             ) : (
                               <div className="flex flex-col">
                                 <span className="text-[10px] font-black text-slate-400 uppercase">Tipe: {targetType}</span>
                                 <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest w-fit ${
                                   slotAssignment.assetType === 'Internal' ? 'bg-indigo-600 text-white' : 'bg-amber-500 text-white'
                                 }`}>
                                    {slotAssignment.assetType} {slotAssignment.assetType === 'Rekanan' && slotAssignment.seatsLuar ? `(${slotAssignment.seatsLuar} Seat)` : ''}
                                 </span>
                               </div>
                             )}
                          </div>
                          {slotAssignment && (
                            <button id={`remove-assignment-btn-${slotAssignment.id}`} onClick={() => handleRemoveAssignment(selectedOrder.id, slotAssignment.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                          )}
                       </div>

                       {!slotAssignment ? (
                          <div className="flex space-x-2">
                            <button onClick={() => handleAddAssignment(selectedOrder.id, 'Internal')} className="flex-1 bg-slate-50 text-slate-600 py-3 rounded-xl text-[10px] font-black uppercase border border-dashed border-slate-200 hover:bg-indigo-50 hover:border-indigo-300 transition-all">Plot Armada Int</button>
                            <button onClick={() => handleAddAssignment(selectedOrder.id, 'Rekanan')} className="flex-1 bg-slate-50 text-slate-600 py-3 rounded-xl text-[10px] font-black uppercase border border-dashed border-slate-200 hover:bg-amber-50 hover:border-amber-300 transition-all">Plot Rekanan</button>
                          </div>
                       ) : (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                             {slotAssignment.assetType === 'Internal' ? (
                               <>
                                 <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-400 flex items-center">
                                       <Bus size={12} className="mr-1" /> Pilih Bus
                                    </label>
                                    <select 
                                     id={`select-armada-${slotAssignment.id}`}
                                     className="w-full bg-slate-50 border-none px-4 py-3 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-600"
                                     value={slotAssignment.armadaId || ''}
                                     onChange={e => handleUpdateAssignment(selectedOrder.id, slotAssignment.id, { armadaId: e.target.value })}
                                    >
                                       <option value="">-- Pilih Armada --</option>
                                       {state.armada.filter(b => !targetType || b.type === targetType).map(b => {
                                         const status = getArmadaStatus(b.id, selectedOrder.departureTime, selectedOrder.returnTime, slotAssignment.id);
                                         return (
                                           <option key={b.id} value={b.id} disabled={status !== 'Ready'}>
                                             {b.name} ({b.plateNumber}) - {status === 'Ready' ? 'TERSEDIA' : status.toUpperCase()}
                                           </option>
                                         );
                                       })}
                                    </select>
                                 </div>
                                 <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-400 flex items-center">
                                       <Users size={12} className="mr-1" /> Sopir (Driver)
                                    </label>
                                    <select 
                                     id={`select-crew-${slotAssignment.id}`}
                                     className="w-full bg-slate-50 border-none px-4 py-3 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-600"
                                     value={slotAssignment.crewId || ''}
                                     onChange={e => handleUpdateAssignment(selectedOrder.id, slotAssignment.id, { crewId: e.target.value })}
                                    >
                                       <option value="">-- Pilih Sopir --</option>
                                       {sortedCrew.filter(c => c.role === 'Driver').map((c, idx) => {
                                         const status = getCrewStatus(c.id, selectedOrder.departureTime, selectedOrder.returnTime, slotAssignment.id);
                                         const isRecommended = idx === 0 && status === 'Ready';
                                         const label = isRecommended 
                                           ? `[Rekomendasi] ${c.name} • Total: ${c.totalKm || 0} Km (${c.totalTrips} Trip)`
                                           : status === 'Ready'
                                             ? `${c.name} • Total: ${c.totalKm || 0} Km (${c.totalTrips} Trip)`
                                             : `${c.name} • (Sedang Bertugas)`;
                                         return (
                                           <option key={c.id} value={c.id} disabled={status !== 'Ready'}>
                                             {label}
                                           </option>
                                         );
                                       })}
                                     </select>
                                  </div>
                                  <div className="space-y-1">
                                     <label className="text-[10px] font-black uppercase text-slate-400 flex items-center">
                                        <UserCheck size={12} className="mr-1 text-emerald-500" /> Kondektur / Helper (Opsional)
                                     </label>
                                     <select 
                                      id={`select-helper-${slotAssignment.id}`}
                                      className="w-full bg-slate-50 border-none px-4 py-3 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-600"
                                      value={slotAssignment.helperId || ''}
                                      onChange={e => handleUpdateAssignment(selectedOrder.id, slotAssignment.id, { helperId: e.target.value || null })}
                                     >
                                        <option value="">-- Tanpa Helper --</option>
                                        {sortedCrew.filter(c => c.role === 'Helper').map((c, idx) => {
                                          const status = getCrewStatus(c.id, selectedOrder.departureTime, selectedOrder.returnTime, slotAssignment.id);
                                          const isRecommended = idx === 0 && status === 'Ready';
                                          const label = isRecommended 
                                            ? `[Rekomendasi] ${c.name} • Total: ${c.totalKm || 0} Km (${c.totalTrips} Trip)`
                                            : status === 'Ready'
                                              ? `${c.name} • Total: ${c.totalKm || 0} Km (${c.totalTrips} Trip)`
                                              : `${c.name} • (Sedang Bertugas)`;
                                          return (
                                            <option key={c.id} value={c.id} disabled={status !== 'Ready'}>
                                              {label}
                                            </option>
                                          );
                                        })}
                                     </select>
                                  </div>
                               </>
                             ) : (
                               <>
                                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4 col-span-1 md:col-span-3">
                                   <div className="space-y-1">
                                      <label className="text-[10px] font-black uppercase text-slate-400">PO Mitra</label>
                                      <input 
                                       id={`rekanan-po-${slotAssignment.id}`}
                                       className="w-full bg-amber-50/30 border border-amber-100 px-4 py-3 rounded-xl text-sm font-bold" 
                                       placeholder="Nama PO" value={slotAssignment.poLuar || ''} onChange={e => handleUpdateAssignment(selectedOrder.id, slotAssignment.id, { poLuar: e.target.value })} />
                                   </div>
                                   <div className="space-y-1">
                                      <label className="text-[10px] font-black uppercase text-slate-400">Plat Nomor</label>
                                      <input 
                                       id={`rekanan-plat-${slotAssignment.id}`}
                                       className="w-full bg-amber-50/30 border border-amber-100 px-4 py-3 rounded-xl text-sm font-bold uppercase" 
                                       placeholder="Plat" value={slotAssignment.platLuar || ''} onChange={e => handleUpdateAssignment(selectedOrder.id, slotAssignment.id, { platLuar: e.target.value })} />
                                   </div>
                                   <div className="space-y-1">
                                      <label className="text-[10px] font-black uppercase text-slate-400">Jumlah Seat</label>
                                      <input 
                                       id={`rekanan-seats-${slotAssignment.id}`}
                                       type="number" min="1" className="w-full bg-amber-50/30 border border-amber-100 px-4 py-3 rounded-xl text-sm font-bold" 
                                       placeholder="Seat" value={slotAssignment.seatsLuar || ''} onChange={e => handleUpdateAssignment(selectedOrder.id, slotAssignment.id, { seatsLuar: parseInt(e.target.value) || 0 })} />
                                   </div>
                                   <div className="space-y-1 col-span-1 md:col-span-3">
                                      <label className="text-[10px] font-black uppercase text-slate-400">Biaya Modal Mitra (Rp)</label>
                                      <input 
                                       id={`rekanan-cost-${slotAssignment.id}`}
                                       type="number" className="w-full bg-red-50 text-red-600 border border-red-100 px-4 py-3 rounded-xl text-sm font-black" 
                                       placeholder="0" value={slotAssignment.costToPartner || 0} onChange={e => handleUpdateAssignment(selectedOrder.id, slotAssignment.id, { costToPartner: parseInt(e.target.value) || 0 })} />
                                      <p className="text-[8px] text-red-400 font-bold italic mt-1">* Potensi Laba Bersih Slot: Rp {(selectedOrder.totalPrice/totalSlotsRequested - (slotAssignment.costToPartner || 0)).toLocaleString()}</p>
                                   </div>
                                 </div>
                               </>
                             )}
                          </div>
                       )}
                    </div>
                  );
                })}
             </div>

             <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl" id="plotting-save-section">
                <div>
                   <h5 className="text-xl font-black italic leading-none mb-1">Simpan Plotting</h5>
                   <p className="text-[10px] opacity-60 font-medium uppercase tracking-[0.2em]">Data plotting akan tersimpan secara otomatis di sistem.</p>
                </div>
                <button 
                  id="plotting-submit-btn"
                  onClick={() => { 
                    // Validasi Kelengkapan Slot
                    if (selectedOrder.assignments.length < totalSlotsRequested) {
                      alert(`Slot armada belum lengkap! Butuh ${totalSlotsRequested} unit, baru di-plot ${selectedOrder.assignments.length} unit.`);
                      return;
                    }

                    // Validasi Unit Kosong & Rekanan
                    const incomplete = selectedOrder.assignments.some(as => {
                      if (as.assetType === 'Internal') return !as.armadaId || !as.crewId;
                      if (as.assetType === 'Rekanan') return !as.poLuar || !as.platLuar || !as.seatsLuar;
                      return true;
                    });

                    if (incomplete) {
                      alert("Terdapat slot yang belum diisi dengan lengkap (Bus/Supir atau PO Luar/Plat/Jumlah Seat)!");
                      return;
                    }

                    // UPDATE STATUS TO SCHEDULED
                    const updatedOrders = state.orders.map(o => 
                      o.id === selectedOrder.id ? { ...o, status: 'Scheduled' as any } : o
                    );
                    onUpdateOrders(updatedOrders);

                    setSelectedOrderId(null); 
                    alert('Penugasan diperbarui! Status pesanan kini: TERJADWAL.'); 
                  }}
                  className="bg-white text-slate-900 px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-emerald-400 hover:text-white transition-all shadow-xl"
                >
                   Selesai & Tutup
                </button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Plotting;
