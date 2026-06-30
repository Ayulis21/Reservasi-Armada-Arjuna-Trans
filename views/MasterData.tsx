
import React, { useState } from 'react';
import { AppState, Armada, Crew } from '../types';
import { Plus, Trash2, Edit2, Bus, Users, Phone, Zap, Star } from 'lucide-react';

const MasterData: React.FC<{ 
  state: AppState, 
  onAddArmada: (a: Armada) => void, 
  onUpdateArmada: (a: Armada) => void,
  onDeleteArmada: (id: string) => void,
  onAddCrew: (c: Crew) => void, 
  onUpdateCrew: (c: Crew) => void,
  onDeleteCrew: (id: string) => void
}> = ({ state, onAddArmada, onUpdateArmada, onDeleteArmada, onAddCrew, onUpdateCrew, onDeleteCrew }) => {
  const [activeTab, setActiveTab] = useState<'armada' | 'crew'>('armada');
  const [isArmadaModalOpen, setIsArmadaModalOpen] = useState(false);
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);
  
  const [editingArmadaId, setEditingArmadaId] = useState<string | null>(null);
  const [editingCrewId, setEditingCrewId] = useState<string | null>(null);

  const [armadaForm, setArmadaForm] = useState<Partial<Armada>>({
    name: '', type: 'Bus', plateNumber: '', capacity: 50, facilities: ['AC', 'TV'], status: 'Ready'
  });

  const [crewForm, setCrewForm] = useState<Partial<Crew>>({
    name: '', phone: '', role: 'Driver', totalTrips: 0, totalKm: 0, status: 'Ready', accountStatus: 'Aktif'
  });

  const handleArmadaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validasi Plat Nomor Unik
    const isPlateTaken = state.armada.some(a => 
      a.id !== editingArmadaId && 
      a.plateNumber.replace(/\s/g, '').toLowerCase() === armadaForm.plateNumber?.replace(/\s/g, '').toLowerCase()
    );

    if (isPlateTaken) {
      alert("Plat nomor sudah terdaftar di armada lain!");
      return;
    }

    if (editingArmadaId) {
      onUpdateArmada({ ...armadaForm, id: editingArmadaId } as Armada);
    } else {
      onAddArmada({ ...armadaForm, id: `arm-${Date.now()}` } as Armada);
    }
    setIsArmadaModalOpen(false);
    setEditingArmadaId(null);
  };

  const handleCrewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCrewId) {
      onUpdateCrew({ ...crewForm, id: editingCrewId } as Crew);
    } else {
      onAddCrew({ ...crewForm, id: `cr-${Date.now()}` } as Crew);
    }
    setIsCrewModalOpen(false);
    setEditingCrewId(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Manajemen Aset & Kru</h2>
          <p className="text-slate-500 text-sm">Kelola daftar armada bus dan tim kru lapangan.</p>
        </div>
        <div className="flex bg-white p-1 rounded-2xl border border-slate-200 shadow-sm w-fit">
           <button 
            onClick={() => setActiveTab('armada')}
            className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'armada' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-slate-600'}`}
           >
              Armada
           </button>
           <button 
            onClick={() => setActiveTab('crew')}
            className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'crew' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-slate-600'}`}
           >
              Kru
           </button>
        </div>
      </div>

      {activeTab === 'armada' ? (
        <div className="space-y-4">
           <div className="flex justify-end">
              <button 
                onClick={() => { setArmadaForm({ name: '', type: 'Bus', plateNumber: '', capacity: 50, facilities: ['AC', 'TV'], status: 'Ready' }); setEditingArmadaId(null); setIsArmadaModalOpen(true); }}
                className="bg-slate-900 text-white px-6 py-3 rounded-2xl flex items-center space-x-2 text-xs font-black uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-xl"
              >
                 <Plus size={16} />
                 <span>Tambah Armada</span>
              </button>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {state.armada.map((item) => (
                <div key={item.id} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden">
                   <div className="flex justify-between items-start mb-6">
                      <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                        <Bus size={24} />
                      </div>
                      <div className="flex space-x-1">
                         <button 
                          onClick={() => { setArmadaForm(item); setEditingArmadaId(item.id); setIsArmadaModalOpen(true); }}
                          className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                         ><Edit2 size={16} /></button>
                         <button 
                          onClick={() => {
                            const bus = item;
                            const hasFutureTrip = state.orders.some(o => 
                              (o.status === 'Approved' || o.status === 'Pending') && 
                              o.assignments.some(as => as.armadaId === bus.id)
                            );
                            if (bus.status === 'On Trip' || hasFutureTrip) {
                              alert("Dilarang menghapus armada yang sedang bertugas atau memiliki jadwal di masa depan!");
                              return;
                            }
                            if (window.confirm('Hapus armada ini?')) {
                              onDeleteArmada(item.id);
                            }
                          }}
                          className="p-2 text-slate-300 hover:text-red-600 transition-colors"
                         ><Trash2 size={16} /></button>
                      </div>
                   </div>
                   <div className="space-y-4">
                      <div>
                         <h4 className="text-lg font-black text-slate-800 leading-tight">{item.name}</h4>
                         <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{item.plateNumber}</p>
                      </div>
                      <div className="flex flex-wrap gap-1 min-h-[16px]">
                         {item.facilities?.map((f, i) => (
                            <span key={i} className="bg-slate-50 text-slate-400 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-tighter">{f}</span>
                         ))}
                      </div>
                      <div className="flex items-center space-x-4 pb-4 border-b border-slate-50">
                         <div className="flex items-center text-xs font-bold text-slate-600">
                            <Users size={14} className="mr-1.5 text-slate-400" />
                            {item.capacity} Seat
                         </div>
                         <div className="w-px h-3 bg-slate-200"></div>
                         <div className="text-[10px] font-black uppercase text-indigo-600">{item.type}</div>
                      </div>
                      <div className="flex items-center justify-between">
                         <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${
                           item.status === 'Ready' ? 'bg-emerald-50 text-emerald-600' :
                           item.status === 'Perjalanan' ? 'bg-blue-50 text-blue-600' :
                           'bg-red-50 text-red-600'
                         }`}>
                           {item.status}
                         </span>
                      </div>
                   </div>
                </div>
              ))}
           </div>
        </div>
      ) : (
        <div className="space-y-4">
           <div className="flex justify-end">
              <button 
                onClick={() => { setCrewForm({ name: '', phone: '', role: 'Driver', totalTrips: 0, totalKm: 0, status: 'Ready', accountStatus: 'Aktif' }); setEditingCrewId(null); setIsCrewModalOpen(true); }}
                className="bg-slate-900 text-white px-6 py-3 rounded-2xl flex items-center space-x-2 text-xs font-black uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-xl"
              >
                 <Plus size={16} />
                 <span>Tambah Kru</span>
              </button>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(() => {
                const minTrips = Math.min(...state.crew.map(c => c.totalTrips));
                 return state.crew.map((item) => (
                  <div key={item.id} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex justify-between items-start mb-6">
                        <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-indigo-600">
                          <Users size={24} />
                        </div>
                        <div className="flex space-x-1">
                              <button 
                               onClick={() => { setCrewForm(item); setEditingCrewId(item.id); setIsCrewModalOpen(true); }}
                               className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                              ><Edit2 size={16} /></button>
                              <button 
                               onClick={() => {
                                 const crew = item;
                                 const hasFutureTrip = state.orders.some(o => 
                                   (o.status === 'Approved' || o.status === 'Pending') && 
                                   o.assignments.some(as => as.crewId === crew.id || as.helperId === crew.id)
                                 );
                                 if (crew.status === 'Bertugas' || hasFutureTrip) {
                                   alert("Dilarang menghapus kru yang sedang bertugas atau memiliki jadwal di masa depan!");
                                   return;
                                 }
                                 if (window.confirm('Hapus kru ini?')) {
                                   onDeleteCrew(item.id);
                                 }
                               }}
                               className="p-2 text-slate-300 hover:text-red-600 transition-colors"
                              ><Trash2 size={16} /></button>
                           </div>
                    </div>
                   <div className="space-y-4">
                      <div>
                         <h4 className="text-lg font-black text-slate-800 leading-tight">{item.name}</h4>
                         <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center">
                           <Phone size={10} className="mr-1" /> {item.phone}
                         </p>
                      </div>
                      <div className="flex items-center space-x-4">
                         <div className="flex items-center bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                            {item.role}
                         </div>
                         <div className="flex items-center bg-slate-50 text-slate-400 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                            {item.accountStatus}
                         </div>
                         <div className="flex items-center text-slate-500 font-bold text-xs italic">
                            <Zap size={12} className="mr-1 text-amber-500" />
                            {item.totalTrips} Trips • {item.totalKm || 0} Km
                         </div>
                      </div>
                      <div className="flex items-center justify-between pt-2">
                         <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${
                           item.status === 'Ready' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                         }`}>
                           {item.status}
                         </span>
                      </div>
                   </div>
                </div>
                ));
              })()}
           </div>
        </div>
      )}

      {/* MODALS UNTUK TAMBAH/EDIT */}
      {isArmadaModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-10 border border-white shadow-2xl animate-in zoom-in-95 duration-300">
             <h3 className="text-2xl font-black text-slate-800 mb-8 uppercase tracking-tighter italic border-l-4 border-indigo-600 pl-4">{editingArmadaId ? 'Edit Armada' : 'Tambah Armada Baru'}</h3>
             <form onSubmit={handleArmadaSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">Nama Bus</label>
                     <input required className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={armadaForm.name} onChange={e => setArmadaForm({...armadaForm, name: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">Plat Nomor</label>
                     <input required className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600 uppercase" value={armadaForm.plateNumber} onChange={e => setArmadaForm({...armadaForm, plateNumber: e.target.value})} />
                  </div>
                </div>
                 <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">Tipe</label>
                     <select className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={armadaForm.type} onChange={e => setArmadaForm({...armadaForm, type: e.target.value})}>
                       <option>Big Bus</option>
                       <option>Medium Bus</option>
                       <option>Micro Bus</option>
                       <option>Van</option>
                     </select>
                  </div>
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">Kapasitas (Seat)</label>
                     <input type="number" required className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={armadaForm.capacity} onChange={e => setArmadaForm({...armadaForm, capacity: parseInt(e.target.value)})} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 font-bold">Fasilitas (Pisahkan dengan koma)</label>
                    <input className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={armadaForm.facilities?.join(', ')} onChange={e => setArmadaForm({...armadaForm, facilities: e.target.value.split(',').map(s => s.trim()).filter(s => s !== '')})} placeholder="AC, TV, Karaoke, USB Charger..." />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 font-bold">Status</label>
                    <select className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={armadaForm.status} onChange={e => setArmadaForm({...armadaForm, status: e.target.value as any})}>
                      <option value="Ready">Ready</option>
                      <option value="Service">Service</option>
                      <option value="Perjalanan">Perjalanan</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-4 pt-6">
                   <button type="button" onClick={() => setIsArmadaModalOpen(false)} className="flex-1 bg-slate-100 text-slate-400 py-4 rounded-2xl font-black uppercase tracking-widest text-xs">Batal</button>
                   <button type="submit" className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-indigo-100">Simpan</button>
                </div>
             </form>
          </div>
        </div>
      )}

      {isCrewModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-10 border border-white shadow-2xl animate-in zoom-in-95 duration-300">
             <h3 className="text-2xl font-black text-slate-800 mb-8 uppercase tracking-tighter italic border-l-4 border-indigo-600 pl-4">{editingCrewId ? 'Edit Kru' : 'Tambah Kru Baru'}</h3>
             <form onSubmit={handleCrewSubmit} className="space-y-6">
                <div className="space-y-1">
                   <label className="text-[10px] font-black uppercase text-slate-400">Nama Lengkap</label>
                   <input required className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={crewForm.name} onChange={e => setCrewForm({...crewForm, name: e.target.value})} />
                </div>
                 <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">Peran</label>
                     <select className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={crewForm.role} onChange={e => setCrewForm({...crewForm, role: e.target.value as any})}>
                       <option value="Driver">Driver</option>
                       <option value="Helper">Helper</option>
                     </select>
                  </div>
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">No Telepon</label>
                     <input required className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={crewForm.phone} onChange={e => setCrewForm({...crewForm, phone: e.target.value})} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">Status Akun</label>
                     <select className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={crewForm.accountStatus} onChange={e => setCrewForm({...crewForm, accountStatus: e.target.value as any})}>
                       <option value="Aktif">Aktif</option>
                       <option value="Tidak Aktif">Tidak Aktif</option>
                     </select>
                  </div>
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">Status Tugas</label>
                     <select className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={crewForm.status} onChange={e => setCrewForm({...crewForm, status: e.target.value as any})}>
                       <option value="Ready">Ready</option>
                       <option value="Bertugas">Bertugas</option>
                     </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">Total Perjalanan (Trips)</label>
                     <input type="number" min="0" required className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={crewForm.totalTrips || 0} onChange={e => setCrewForm({...crewForm, totalTrips: parseInt(e.target.value) || 0})} />
                  </div>
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase text-slate-400">Total Jarak (Km)</label>
                     <input type="number" min="0" required className="w-full bg-slate-50 border-none px-5 py-4 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-indigo-600" value={crewForm.totalKm || 0} onChange={e => setCrewForm({...crewForm, totalKm: parseInt(e.target.value) || 0})} />
                  </div>
                </div>
                <div className="flex gap-4 pt-6">
                   <button type="button" onClick={() => setIsCrewModalOpen(false)} className="flex-1 bg-slate-100 text-slate-400 py-4 rounded-2xl font-black uppercase tracking-widest text-xs">Batal</button>
                   <button type="submit" className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-indigo-100">Simpan</button>
                </div>
             </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MasterData;
