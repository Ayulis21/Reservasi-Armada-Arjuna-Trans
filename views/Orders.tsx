
import React, { useState } from 'react';
import { AppState, Order } from '../types';
import { Search, Clock, CheckCircle2, XCircle, Edit2, MapPin, Receipt, Phone, ArrowRight, User, Printer, Trash2, Bus, PlusCircle, AlertCircle, Calendar, AlertTriangle, X, ChevronDown, Filter, Eye, MoreVertical, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Documents from './Documents';

const Orders: React.FC<{ state: AppState, onAddOrder: (o: Order) => void, onUpdateOrders: (orders: Order[]) => void }> = ({ state, onAddOrder, onUpdateOrders }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<string>('All');
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [selectedOrderForDoc, setSelectedOrderForDoc] = useState<string | null>(null);
  const navigate = useNavigate();

  const [isPaymentDropdownOpen, setIsPaymentDropdownOpen] = useState(false);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const paymentOptions = [
    { label: 'Semua Bayar', value: 'All', icon: <Receipt size={14} /> },
    { label: 'Lunas', value: 'Lunas', icon: <CheckCircle2 size={14} className="text-emerald-500" /> },
    { label: 'Belum Lunas', value: 'Belum', icon: <Clock size={14} className="text-amber-500" /> },
  ];

  const statusOptions = [
    { label: 'Semua Status', value: 'All', icon: <Filter size={14} /> },
    { label: 'Baru (Pending)', value: 'Pending', icon: <Clock size={14} className="text-amber-500" /> },
    { label: 'Approved', value: 'Approved', icon: <CheckCircle2 size={14} className="text-emerald-500" /> },
    { label: 'Scheduled', value: 'Scheduled', icon: <Calendar size={14} className="text-indigo-500" /> },
    { label: 'On Trip', value: 'On Trip', icon: <ArrowRight size={14} className="text-blue-500" /> },
    { label: 'Completed', value: 'Completed', icon: <CheckCircle2 size={14} className="text-slate-400" /> },
  ];

  const filteredOrders = state.orders.filter(o => {
    const matchesSearch = o.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || o.destination.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'All' || o.status === selectedStatus;
    const matchesPayment = selectedPaymentStatus === 'All' || 
      (selectedPaymentStatus === 'Lunas' ? o.remainingBalance <= 0 : o.remainingBalance > 0);
    return matchesSearch && matchesStatus && matchesPayment;
  });

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    // Priority 1: Payment requires review (PERLU ACC)
    const needsAccA = a.status !== 'Pending' && a.paymentHistory.some(p => p.proofStatus === 'Pending Review');
    const needsAccB = b.status !== 'Pending' && b.paymentHistory.some(p => p.proofStatus === 'Pending Review');
    
    if (needsAccA && !needsAccB) return -1;
    if (!needsAccA && needsAccB) return 1;
    
    // Priority 2: New order pending initial review (BARU)
    const isNewA = a.status === 'Pending';
    const isNewB = b.status === 'Pending';
    
    if (isNewA && !isNewB) return -1;
    if (!isNewA && isNewB) return 1;
    
    // Priority 3: Rest of the orders sorted by ID descending (newest first)
    return b.id.localeCompare(a.id);
  });

  const handleUpdateStatus = (id: string, status: Order['status']) => {
    const order = state.orders.find(o => o.id === id);
    if (!order) return;

    if (status === 'Approved') {
      if (!order.dueDate) {
        alert("Admin tidak bisa memindahkan status ke 'Approved/Disetujui' jika field Jatuh Tempo pembayaran belum diisi.");
        return;
      }
      if (order.totalPrice === 0) {
        alert("Wajib mengisi Total Harga Sewa sebelum menyetujui pesanan.");
        return;
      }
    }

    const updated = state.orders.map(o => o.id === id ? { ...o, status } : o);
    onUpdateOrders(updated);
  };

  // Logical Conflict Detection
  const getConflictWarning = (order: Order) => {
    if (order.status !== 'Pending' && order.status !== 'Approved') return null;

    const orderStart = new Date(order.departureTime).getTime();
    const orderEnd = new Date(order.returnTime).getTime();
    const totalUnitsRequested = (order.fleetRequirements || []).reduce((sum, r) => sum + r.count, 0);

    // Count approved/scheduled units on overlapping dates
    const activeOrders = state.orders.filter(o => 
      o.id !== order.id && 
      (o.status === 'Approved' || o.status === 'Scheduled')
    );

    // Simple check: how many units are busy during this order's window
    const overlapping = activeOrders.filter(o => {
      const s = new Date(o.departureTime).getTime();
      const e = new Date(o.returnTime).getTime();
      return (orderStart <= e && orderEnd >= s);
    });

    const busyUnits = overlapping.reduce((sum, o) => sum + (o.fleetRequirements || []).reduce((s, r) => s + r.count, 0), 0);
    const available = state.armada.length - busyUnits;

    if (totalUnitsRequested > available) {
      return {
        type: 'danger',
        message: `PERINGATAN: Potensi Bentrok! Butuh ${totalUnitsRequested} unit, cuma sisa ${available} unit armada yang tersedia pada rentang tanggal ini.`
      };
    }
    return null;
  };

  const handleAddPayment = () => {
    if (!editingOrder) return;
    const newPayment = {
      id: `PAY-${Date.now()}`,
      amount: 0,
      date: new Date().toISOString().slice(0, 10),
      type: 'Cicilan' as const,
      note: 'Angsuran'
    };
    setEditingOrder({
      ...editingOrder,
      paymentHistory: [...(editingOrder.paymentHistory || []), newPayment]
    });
  };

  const handleUpdatePayment = (index: number, field: string, value: any) => {
    if (!editingOrder) return;
    const updatedHistory = [...editingOrder.paymentHistory];
    updatedHistory[index] = { ...updatedHistory[index], [field]: value };
    setEditingOrder({ ...editingOrder, paymentHistory: updatedHistory });
  };

  const handleRemovePayment = (index: number) => {
    if (!editingOrder) return;
    const updatedHistory = editingOrder.paymentHistory.filter((_, i) => i !== index);
    setEditingOrder({ ...editingOrder, paymentHistory: updatedHistory });
  };

  const handleAdminProofUpload = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingOrder) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const updatedHistory = [...editingOrder.paymentHistory];
      updatedHistory[index] = { 
        ...updatedHistory[index], 
        proofUrl: dataUrl,
        proofStatus: 'Verified' // Admin uploads are auto-verified
      };
      setEditingOrder({ ...editingOrder, paymentHistory: updatedHistory });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    
    const totalPaid = (editingOrder.paymentHistory || [])
      .filter(p => p.proofStatus !== 'Rejected')
      .reduce((acc, p) => acc + (p.amount || 0), 0);
    
    if (totalPaid > editingOrder.totalPrice && editingOrder.totalPrice > 0) {
      alert("Input nominal pembayaran tidak boleh lebih besar dari Total Harga Sewa!");
      return;
    }

    const balance = editingOrder.totalPrice - totalPaid;

    const exists = state.orders.find(o => o.id === editingOrder.id);
    if (!exists) {
      // New Order (Admin Side) - check duplicate ID
      if (state.orders.some(o => o.id === editingOrder.id)) {
        alert("ID Pesanan sudah terdaftar! Gunakan ID lain.");
        return;
      }
    }

    if (exists) {
      const updated = state.orders.map(o => o.id === editingOrder.id ? { 
        ...editingOrder, 
        remainingBalance: balance,
        downPayment: totalPaid
      } : o);
      onUpdateOrders(updated);
    } else {
      onAddOrder({
        ...editingOrder,
        remainingBalance: balance,
        downPayment: totalPaid
      });
    }
    
    setEditingOrder(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Hapus pesanan ini?')) {
      onUpdateOrders(state.orders.filter(o => o.id !== id));
    }
  };

  const currentOrderForDoc = state.orders.find(o => o.id === selectedOrderForDoc);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {selectedOrderForDoc && currentOrderForDoc && (
        <Documents 
          order={currentOrderForDoc} 
          state={state} 
          onClose={() => setSelectedOrderForDoc(null)} 
        />
      )}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Kelola Reservasi</h2>
          <p className="text-slate-500 text-sm italic">Verifikasi pesanan masuk dan atur detail pembayaran.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Pembayaran Kustom */}
          <div className="relative">
             <button 
               onClick={() => {
                 setIsPaymentDropdownOpen(!isPaymentDropdownOpen);
                 setIsStatusDropdownOpen(false);
               }}
               className={`min-w-[160px] bg-white border ${isPaymentDropdownOpen ? 'border-indigo-600 ring-4 ring-indigo-50' : 'border-slate-200'} px-5 py-3 rounded-2xl flex items-center justify-between group transition-all shadow-sm active:scale-95`}
             >
                <div className="flex items-center space-x-3">
                   <div className="text-slate-400 group-hover:text-indigo-600 transition-colors">
                      {paymentOptions.find(opt => opt.value === selectedPaymentStatus)?.icon || <Receipt size={14} />}
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-slate-700">
                      {paymentOptions.find(opt => opt.value === selectedPaymentStatus)?.label}
                   </span>
                </div>
                <ChevronDown className={`text-slate-300 transition-transform duration-300 ${isPaymentDropdownOpen ? 'rotate-180 text-indigo-600' : ''}`} size={14} />
             </button>

             {isPaymentDropdownOpen && (
               <>
                 <div className="fixed inset-0 z-40" onClick={() => setIsPaymentDropdownOpen(false)}></div>
                 <div className="absolute top-full mt-2 left-0 w-full bg-white border border-slate-100 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top">
                    {paymentOptions.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setSelectedPaymentStatus(opt.value);
                          setIsPaymentDropdownOpen(false);
                        }}
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${selectedPaymentStatus === opt.value ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}
                      >
                         {opt.icon}
                         <span className="text-[10px] font-bold uppercase tracking-widest">{opt.label}</span>
                      </button>
                    ))}
                 </div>
               </>
             )}
          </div>

          {/* Filter Status Kustom */}
          <div className="relative">
             <button 
               onClick={() => {
                 setIsStatusDropdownOpen(!isStatusDropdownOpen);
                 setIsPaymentDropdownOpen(false);
               }}
               className={`min-w-[160px] bg-white border ${isStatusDropdownOpen ? 'border-indigo-600 ring-4 ring-indigo-50' : 'border-slate-200'} px-5 py-3 rounded-2xl flex items-center justify-between group transition-all shadow-sm active:scale-95`}
             >
                <div className="flex items-center space-x-3">
                   <div className="text-slate-400 group-hover:text-indigo-600 transition-colors">
                      {statusOptions.find(opt => opt.value === selectedStatus)?.icon || <Filter size={14} />}
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-slate-700">
                      {statusOptions.find(opt => opt.value === selectedStatus)?.label}
                   </span>
                </div>
                <ChevronDown className={`text-slate-300 transition-transform duration-300 ${isStatusDropdownOpen ? 'rotate-180 text-indigo-600' : ''}`} size={14} />
             </button>

             {isStatusDropdownOpen && (
               <>
                 <div className="fixed inset-0 z-40" onClick={() => setIsStatusDropdownOpen(false)}></div>
                 <div className="absolute top-full mt-2 left-0 w-full min-w-[200px] bg-white border border-slate-100 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top">
                    {statusOptions.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setSelectedStatus(opt.value);
                          setIsStatusDropdownOpen(false);
                        }}
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${selectedStatus === opt.value ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}
                      >
                         {opt.icon}
                         <span className="text-[10px] font-bold uppercase tracking-widest">{opt.label}</span>
                      </button>
                    ))}
                 </div>
               </>
             )}
          </div>

          <button 
            onClick={() => setEditingOrder({
              id: `ORD-${Date.now()}`,
              customerName: '',
              whatsapp: '',
              customerAddress: '',
              departureTime: new Date().toISOString().slice(0, 16),
              returnTime: new Date().toISOString().slice(0, 16),
              dueDate: '',
              pickupAddress: '',
              destination: '',
              route: '',
              distanceKm: 0,
              fleetRequirements: [{ type: 'Bus', count: 1 }],
              status: 'Pending',
              totalPrice: 0,
              downPayment: 0,
              remainingBalance: 0,
              paymentHistory: [],
              assignments: [],
            })}
            className="bg-slate-900 text-white px-6 py-4 rounded-2xl flex items-center space-x-3 text-[10px] font-black uppercase tracking-widest shadow-xl hover:bg-indigo-600 transition-all active:scale-95 group"
          >
            <PlusCircle size={16} className="group-hover:rotate-90 transition-transform" />
            <span>Tambah</span>
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-[1.5rem] border border-slate-100 shadow-sm mb-6">
         <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
            <input 
              className="w-full bg-slate-50 border-none rounded-xl py-3 pl-12 pr-6 text-sm font-bold focus:ring-2 focus:ring-indigo-500 transition-all" 
              placeholder="Cari pelanggan atau tujuan..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
         </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {sortedOrders.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-[2rem] border border-dashed border-slate-200">
             <Clock className="mx-auto text-slate-200 mb-4" size={48} />
             <p className="text-slate-400 font-bold italic">Belum ada pesanan di kategori ini.</p>
          </div>
        ) : (
          sortedOrders.map(order => (
            <div key={order.id} className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all group flex flex-col md:flex-row md:items-center justify-between gap-6">
               <div className="flex items-center space-x-6">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border transition-all ${
                    order.status === 'Pending' ? 'bg-amber-50 border-amber-100 text-amber-500' :
                    order.status === 'Approved' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' :
                    order.status === 'Scheduled' ? 'bg-indigo-50 border-indigo-100 text-indigo-600' :
                    order.status === 'On Trip' ? 'bg-blue-50 border-blue-100 text-blue-600' :
                    'bg-slate-50 border-slate-100 text-slate-400'
                  }`}>
                    {order.status === 'Pending' ? <Clock size={24} /> : (order.status === 'Approved' || order.status === 'Scheduled' || order.status === 'On Trip' || order.status === 'Completed') ? <CheckCircle2 size={24} /> : <XCircle size={24} />}
                  </div>
                  <div>
                     <div className="flex items-center space-x-2">
                        <h4 className="text-xl font-black text-slate-800 leading-tight">{order.customerName}</h4>
                        <span className="text-[9px] font-black text-slate-300 bg-slate-50 px-2 py-0.5 rounded border border-slate-100 uppercase tracking-widest">{order.id}</span>
                        {(order.status === 'Pending' || order.totalPrice === 0) && <span className="bg-red-500 text-white px-2 py-0.5 rounded text-[8px] font-black uppercase animate-pulse">BARU</span>}
                        {order.remainingBalance <= 0 && order.totalPrice > 0 && <span className="bg-emerald-500 text-white px-2 py-0.5 rounded text-[8px] font-black uppercase">LUNAS</span>}
                        {order.status !== 'Pending' && order.paymentHistory.some(p => p.proofStatus === 'Pending Review') && (
                           <span className="bg-amber-500 text-white px-2 py-0.5 rounded text-[8px] font-black uppercase animate-pulse flex items-center">
                              <AlertCircle size={10} className="mr-1" />
                              PERLU ACC
                           </span>
                        )}
                        {getConflictWarning(order) && (
                           <span className="ml-2 bg-red-50 text-red-600 px-2 py-0.5 rounded border border-red-100 text-[8px] font-black uppercase flex items-center animate-pulse">
                              <AlertTriangle size={10} className="mr-1" />
                              BENTROK
                           </span>
                        )}
                     </div>
                     <div className="flex items-center text-xs font-bold text-slate-400 mt-1 uppercase tracking-tight">
                        <MapPin size={12} className="mr-1" />
                        {order.destination}
                        <span className="mx-3 text-slate-200">|</span>
                        <Clock size={12} className="mr-1" />
                        {new Date(order.departureTime).toLocaleDateString('id-ID')}
                     </div>
                  </div>
               </div>

               <div className="flex flex-wrap items-center gap-6">
                  <div className="text-right">
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Total Sewa</p>
                     <p className="text-lg font-black text-slate-800 tracking-tighter">Rp {order.totalPrice.toLocaleString('en-US')}</p>
                  </div>
                  <div className="h-10 w-px bg-slate-50 hidden md:block"></div>
                  <div className="flex space-x-2">
                     <button 
                      onClick={() => window.open(`https://wa.me/${order.whatsapp.replace(/\D/g, '')}`, '_blank')}
                      className="p-3 bg-slate-50 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 rounded-xl transition-all"
                      title="Hubungi Pelanggan"
                     >
                        <Phone size={18} />
                     </button>
                     <button 
                      onClick={() => setEditingOrder(order)}
                      className="p-3 bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 rounded-xl transition-all"
                     >
                        <Edit2 size={18} />
                     </button>
                     <button 
                      onClick={() => handleDelete(order.id)}
                      className="p-3 bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-red-500 rounded-xl transition-all"
                     >
                        <Trash2 size={18} />
                     </button>
                     <button 
                      onClick={() => setSelectedOrderForDoc(order.id)}
                      className="p-3 bg-slate-900 text-white hover:bg-indigo-600 rounded-xl transition-all"
                     >
                        <Printer size={18} />
                     </button>
                      {order.status === 'Pending' && (
                        <div className="flex gap-2">
                           <button 
                             onClick={() => {
                               if (order.totalPrice <= 0) {
                                 alert("Mohon isi Harga Sewa & Detail Pesanan (Klik Edit) terlebih dahulu sebelum menyetujui!");
                                 return;
                               }
                               handleUpdateStatus(order.id, 'Approved');
                               if (window.confirm("Pesanan disetujui! Lanjut ke halaman Plotting?")) {
                                 navigate(`/admin/plotting?orderId=${order.id}`);
                               }
                             }}
                             className={`px-6 py-3 ${order.totalPrice > 0 ? 'bg-emerald-600 shadow-emerald-100' : 'bg-slate-300'} text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg transition-all flex items-center`}
                           >
                              <CheckCircle2 size={14} className="mr-2" />
                              <span>Setujui</span>
                           </button>
                           <button 
                             onClick={() => {
                               if (window.confirm("Yakin ingin menolak pesanan ini? Status akan menjadi Cancelled.")) {
                                 handleUpdateStatus(order.id, 'Cancelled');
                               }
                             }}
                             className="px-6 py-3 bg-red-100 text-red-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-200 transition-all flex items-center"
                           >
                              <X size={14} className="mr-2" />
                              <span>Tolak</span>
                           </button>
                        </div>
                     )}
                     {order.status === 'Approved' && (
                        <button 
                          onClick={() => navigate(`/admin/plotting?orderId=${order.id}`)}
                          className="px-6 py-3 bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-100 hover:bg-slate-900 transition-all flex items-center"
                        >
                           <Calendar size={14} className="mr-2" />
                           <span>Plotting</span>
                        </button>
                     )}
                     {order.status === 'Scheduled' && (
                        <div className="flex gap-2">
                           <button 
                             onClick={() => handleUpdateStatus(order.id, 'On Trip')}
                             className="px-6 py-3 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-100 hover:bg-slate-900 transition-all flex items-center"
                           >
                              <ArrowRight size={14} className="mr-2" />
                              <span>Jalan</span>
                           </button>
                           <button 
                             onClick={() => navigate(`/admin/plotting?orderId=${order.id}`)}
                             className="px-4 py-3 bg-slate-50 text-slate-400 rounded-xl text-[10px] font-black hover:text-indigo-600 transition-all"
                           >
                             Ubah Plot
                           </button>
                        </div>
                     )}
                     {order.status === 'On Trip' && (
                        <button 
                          onClick={() => {
                            if (order.remainingBalance > 0) {
                              if (!window.confirm("Pelanggan belum lunas! Tetap tandai sebagai Selesai?")) return;
                            }
                            handleUpdateStatus(order.id, 'Completed');
                          }}
                          className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-slate-900 transition-all flex items-center"
                        >
                           <CheckCircle2 size={14} className="mr-2" />
                           <span>Selesai</span>
                        </button>
                     )}
                     {order.status === 'Completed' && (
                        <div className="flex items-center text-emerald-600 bg-emerald-50 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border border-emerald-100">
                           <CheckCircle2 size={14} className="mr-2" />
                           Selesai
                        </div>
                     )}
                  </div>
               </div>
            </div>
          ))
        )}
      </div>

      {/* Edit Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-6xl rounded-[2.5rem] p-10 border border-white shadow-2xl animate-in zoom-in-95 duration-300 max-h-[95vh] overflow-y-auto">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter italic border-l-4 border-indigo-600 pl-4 mb-1">
                    {state.orders.some(o => o.id === editingOrder.id) ? "Edit Detail Pesanan" : "Tambah Pesanan Baru"}
                  </h3>
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest pl-5">{editingOrder.id}</p>
                </div>
                <button onClick={() => setEditingOrder(null)} className="p-2 text-slate-300 hover:text-slate-600"><XCircle size={24} /></button>
              </div>

              {editingOrder.remainingBalance <= 0 && editingOrder.totalPrice > 0 && (
                <div className="mb-8 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-4">
                   <div className="bg-emerald-500 p-2 rounded-xl text-white">
                      <CheckCircle2 size={20} />
                   </div>
                   <div>
                      <p className="text-xs font-black text-emerald-600 uppercase tracking-tight">Status: LUNAS & TERKUNCI</p>
                      <p className="text-[10px] font-bold text-emerald-500/80 uppercase">Pesanan sudah lunas. Input pembayaran dikunci.</p>
                   </div>
                </div>
              )}

              {getConflictWarning(editingOrder) && (
                <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-4 animate-bounce">
                   <div className="bg-red-500 p-2 rounded-xl text-white">
                      <AlertTriangle size={20} />
                   </div>
                   <p className="text-xs font-black text-red-600 uppercase tracking-tight">{getConflictWarning(editingOrder)?.message}</p>
                </div>
              )}

              <form onSubmit={handleSaveEdit} className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* KOLOM 1: PELANGGAN & TUJUAN */}
                  <div className="space-y-6">
                    <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 flex items-center">
                      <User size={14} className="mr-2" /> Data Utama
                    </h5>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400 ml-1">ID Pesanan</label>
                        <input className="w-full bg-slate-50 border-none px-5 py-3 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.id} onChange={e => setEditingOrder({...editingOrder, id: e.target.value})} placeholder="CONTOH: ORD001" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nama Pelanggan</label>
                        <input className="w-full bg-slate-50 border-none px-5 py-3 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.customerName} onChange={e => setEditingOrder({...editingOrder, customerName: e.target.value})} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400 ml-1">WhatsApp</label>
                        <div className="relative">
                          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                          <input className="w-full bg-slate-50 border-none px-5 py-3 pl-12 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.whatsapp} onChange={e => setEditingOrder({...editingOrder, whatsapp: e.target.value})} />
                        </div>
                      </div>
                      <div className="pt-4 border-t border-slate-100">
                        <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4 flex items-center">
                          <MapPin size={14} className="mr-2" /> Lokasi
                        </h5>
                        <div className="space-y-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Tujuan Utama</label>
                            <input className="w-full bg-slate-50 border-none px-5 py-3 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.destination} onChange={e => setEditingOrder({...editingOrder, destination: e.target.value})} placeholder="Contoh: Yogyakarta" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Titik Jemput</label>
                            <input className="w-full bg-slate-50 border-none px-5 py-3 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.pickupAddress || ''} onChange={e => setEditingOrder({...editingOrder, pickupAddress: e.target.value})} />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Jarak Tempuh (Kilometer - Km)</label>
                            <input type="number" min="0" className="w-full bg-slate-50 border-none px-5 py-3 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.distanceKm || ''} onChange={e => setEditingOrder({...editingOrder, distanceKm: parseInt(e.target.value) || 0})} placeholder="Contoh: 150" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* KOLOM 2: LOGISTIK & WAKTU */}
                  <div className="space-y-6">
                    <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 flex items-center">
                      <Bus size={14} className="mr-2" /> Logistik Perjalanan
                    </h5>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between items-center px-1">
                          <label className="text-[10px] font-black uppercase text-slate-400">Kebutuhan Armada</label>
                          <button type="button" onClick={() => setEditingOrder({...editingOrder, fleetRequirements: [...editingOrder.fleetRequirements, { type: 'Bus', count: 1 }]})} className="text-[8px] font-black uppercase text-indigo-600 bg-indigo-50 px-2 py-1 rounded">Tambah +</button>
                        </div>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                           {editingOrder.fleetRequirements.map((req, rIdx) => (
                             <div key={rIdx} className="grid grid-cols-12 gap-2 bg-slate-50 p-2 rounded-xl">
                                <select className="col-span-7 bg-transparent border-none text-xs font-bold" value={req.type} onChange={e => {
                                   const updated = [...editingOrder.fleetRequirements];
                                   updated[rIdx].type = e.target.value as any;
                                   setEditingOrder({...editingOrder, fleetRequirements: updated});
                                }}>
                                   <option value="Bus">Bus</option>
                                   <option value="Elf">Elf</option>
                                   <option value="Mobil">Mobil</option>
                                </select>
                                <input type="number" className="col-span-3 bg-white border-none rounded-lg px-2 py-1 text-xs font-black text-center" value={req.count} onChange={e => {
                                   const updated = [...editingOrder.fleetRequirements];
                                   updated[rIdx].count = parseInt(e.target.value) || 1;
                                   setEditingOrder({...editingOrder, fleetRequirements: updated});
                                }} />
                                <button type="button" onClick={() => {
                                   if (editingOrder.fleetRequirements.length === 1) return;
                                   setEditingOrder({...editingOrder, fleetRequirements: editingOrder.fleetRequirements.filter((_, i) => i !== rIdx)});
                                }} className="col-span-2 text-red-400 hover:text-red-600 flex items-center justify-center"><XCircle size={14} /></button>
                             </div>
                           ))}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Waktu Berangkat</label>
                        <input type="datetime-local" className="w-full bg-slate-50 border-none px-5 py-3 rounded-2xl text-xs font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.departureTime} onChange={e => setEditingOrder({...editingOrder, departureTime: e.target.value})} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Waktu Pulang</label>
                        <input type="datetime-local" className="w-full bg-slate-50 border-none px-5 py-3 rounded-2xl text-xs font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.returnTime} onChange={e => setEditingOrder({...editingOrder, returnTime: e.target.value})} />
                      </div>
                    </div>
                  </div>

                  {/* KOLOM 3: KEUANGAN */}
                  <div className="space-y-6">
                    <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 flex items-center">
                      <Receipt size={14} className="mr-2" /> Keuangan
                    </h5>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Total Sewa (Rp)</label>
                        <input type="number" className="w-full bg-indigo-50 text-indigo-600 border-none px-5 py-3 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.totalPrice} onChange={e => setEditingOrder({...editingOrder, totalPrice: parseInt(e.target.value) || 0})} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Jatuh Tempo</label>
                        <input type="date" className="w-full bg-slate-50 border-none px-5 py-3 rounded-2xl text-xs font-black focus:ring-2 focus:ring-indigo-500" value={editingOrder.dueDate || ''} onChange={e => setEditingOrder({...editingOrder, dueDate: e.target.value})} />
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between items-center px-1">
                           <label className="text-[10px] font-black uppercase text-slate-400">Pembayaran</label>
                           {(editingOrder.totalPrice - editingOrder.paymentHistory.filter(p => p.proofStatus !== 'Rejected').reduce((a,c) => a+c.amount, 0)) > 0 ? (
                             <button type="button" onClick={handleAddPayment} className="text-[8px] font-black uppercase text-indigo-600 bg-indigo-50 px-2 py-1 rounded">Update +</button>
                           ) : (
                             <span className="text-[8px] font-black uppercase text-emerald-600 bg-emerald-50 px-2 py-1 rounded">LUNAS</span>
                           )}
                        </div>
                          <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                           {editingOrder.paymentHistory.map((pay, pIdx) => (
                             <div key={pay.id} className={`p-4 rounded-2xl border space-y-3 animate-in slide-in-from-top-2 ${pay.proofUrl && pay.proofStatus === 'Pending Review' ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                                <div className="flex justify-between items-center">
                                   <div className="flex items-center gap-2">
                                     <select className="bg-white border text-indigo-600 border-slate-200 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-widest focus:ring-2 focus:ring-indigo-500" value={pay.type} onChange={e => handleUpdatePayment(pIdx, 'type', e.target.value)}>
                                        <option value="DP">DP</option>
                                        <option value="Cicilan">Cicilan</option>
                                        <option value="Pelunasan">Pelunasan</option>
                                     </select>
                                     {!pay.proofUrl && (
                                       <label className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-slate-900 cursor-pointer transition-all active:scale-95">
                                          <Upload size={12} />
                                          <span>Upload Bukti</span>
                                          <input 
                                             type="file" 
                                             className="hidden" 
                                             accept="image/*"
                                             onChange={(e) => handleAdminProofUpload(pIdx, e)}
                                          />
                                       </label>
                                     )}
                                   </div>
                                   <button type="button" onClick={() => handleRemovePayment(pIdx)} className="text-red-400 hover:text-red-600 transition-colors"><XCircle size={18} /></button>
                                </div>
                                <div className="space-y-2">
                                   <div className="flex gap-2">
                                     <div className="space-y-1 flex-1">
                                        <label className="text-[8px] font-black uppercase text-slate-400">Tanggal Bayar</label>
                                        <input type="date" className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2 text-xs font-bold" value={pay.date} onChange={e => handleUpdatePayment(pIdx, 'date', e.target.value)} />
                                     </div>
                                     <div className="space-y-1 flex-1">
                                        <label className="text-[8px] font-black uppercase text-slate-400">Nominal (Rp)</label>
                                        <input type="number" className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2 text-xs font-black text-indigo-600" placeholder="0" value={pay.amount} onChange={e => handleUpdatePayment(pIdx, 'amount', parseInt(e.target.value) || 0)} />
                                     </div>
                                   </div>
                                    {pay.proofUrl && (
                                     <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                                       <div className="flex items-center gap-2">
                                          <span className="text-[8px] font-black uppercase text-slate-400">Status Bukti:</span>
                                          <button 
                                            type="button"
                                            onClick={() => setPreviewImage(pay.proofUrl || null)}
                                            className="p-1.5 text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                                            title="Pratinjau Bukti"
                                          >
                                            <Eye size={12} />
                                          </button>
                                       </div>
                                       <div className="flex gap-2 items-center">
                                          <button 
                                             type="button"
                                             onClick={() => handleUpdatePayment(pIdx, 'proofStatus', 'Verified')}
                                             className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all ${pay.proofStatus === 'Verified' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-100' : 'bg-white border border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-200 shadow-sm'}`}
                                          >
                                             <CheckCircle2 size={10} className="inline mr-1" />
                                             Sesuai
                                          </button>
                                          <button 
                                             type="button"
                                             onClick={() => handleUpdatePayment(pIdx, 'proofStatus', 'Rejected')}
                                             className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all ${pay.proofStatus === 'Rejected' ? 'bg-red-500 text-white shadow-lg shadow-red-100' : 'bg-white border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 shadow-sm'}`}
                                          >
                                             <XCircle size={10} className="inline mr-1" />
                                             Tolak
                                          </button>
                                       </div>
                                     </div>
                                   )}
                                </div>
                             </div>
                           ))}
                           {editingOrder.paymentHistory.length === 0 && (
                             <div className="text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                               <Receipt className="mx-auto text-slate-200 mb-2" size={24} />
                               <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Belum ada riwayat pembayaran</p>
                             </div>
                           )}
                        </div>
                      </div>

                      <div className="bg-slate-900 p-4 rounded-2xl flex justify-between items-center">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-tighter">Sisa:</span>
                        <span className={`text-sm font-black ${(editingOrder.totalPrice - editingOrder.paymentHistory.filter(p => p.proofStatus !== 'Rejected').reduce((a,c) => a+c.amount, 0)) <= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {(editingOrder.totalPrice - editingOrder.paymentHistory.filter(p => p.proofStatus !== 'Rejected').reduce((a,c) => a+c.amount, 0)) <= 0 ? 'LUNAS' : `Rp ${(editingOrder.totalPrice - editingOrder.paymentHistory.filter(p => p.proofStatus !== 'Rejected').reduce((a,c) => a+c.amount, 0)).toLocaleString('en-US')}`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-8">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Rute Perjalanan & Keterangan</label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-4 text-slate-300" size={16} />
                      <textarea 
                        rows={3} 
                        className="w-full bg-slate-50 border-none px-5 py-4 pl-12 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500 transition-all font-bold" 
                        value={editingOrder.route} 
                        onChange={e => setEditingOrder({...editingOrder, route: e.target.value})} 
                        placeholder="Ketik rute lengkap..." 
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button type="button" onClick={() => setEditingOrder(null)} className="px-8 bg-slate-100 text-slate-400 py-4 rounded-2xl font-black uppercase tracking-widest text-xs">Batal</button>
                  <button type="submit" className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-indigo-100">Simpan Detail Pesanan</button>
                </div>
              </form>
           </div>
        </div>
      )}

      {/* Proof Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="relative max-w-full max-h-full">
              <button 
                onClick={() => setPreviewImage(null)}
                className="absolute -top-12 right-0 text-white hover:text-red-400 transition-colors flex items-center gap-2 font-black uppercase text-xs"
              >
                Tutup <X size={24} />
              </button>
              <img 
                src={previewImage} 
                alt="Bukti Pembayaran" 
                className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl object-contain border-4 border-white/10"
              />
           </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
