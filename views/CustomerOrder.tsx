
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppState, Order } from '../types';
import { Send, Calendar, MapPin, Users, Phone, User, CheckCircle2, Search, ArrowLeft, XCircle, AlertCircle, Loader2, Download, MessageCircle } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const CustomerOrder: React.FC<{ state: AppState, onAddOrder: (o: Order) => void }> = ({ state, onAddOrder }) => {
  const [formData, setFormData] = useState({
    customerName: '',
    whatsapp: '',
    customerAddress: '',
    departureTime: '',
    returnTime: '',
    pickupAddress: '',
    destination: '',
    route: '',
    fleetRequirements: [{ type: 'Bus', count: 1 }] as { type: 'Bus' | 'Elf' | 'Mobil', count: number }[],
  });

  const [error, setError] = useState<string | null>(null);
  const [showPartnerConfirm, setShowPartnerConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [orderId, setOrderId] = useState('');

  const checkAvailability = () => {
    const depDate = new Date(formData.departureTime);
    const retDate = new Date(formData.returnTime);
    const orderStart = depDate.getTime();
    const orderEnd = retDate.getTime();

    // Count busy units on these dates
    const overlappingOrders = state.orders.filter(o => {
      if (o.status === 'Cancelled') return false;
      const s = new Date(o.departureTime).getTime();
      const e = new Date(o.returnTime).getTime();
      return (orderStart <= e && orderEnd >= s);
    });

    const busyUnits = overlappingOrders.reduce((sum, o) => 
      sum + (o.fleetRequirements || []).reduce((s, r) => s + r.count, 0), 0
    );
    
    const availableInternal = state.armada.length - busyUnits;
    const requestedUnits = formData.fleetRequirements.reduce((sum, r) => sum + r.count, 0);

    return {
      available: availableInternal,
      requested: requestedUnits,
      isPartnerNeeded: requestedUnits > availableInternal
    };
  };

  const processSubmit = () => {
    setIsSubmitting(true);
    const newOrder: Order = {
      ...formData,
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}-WEB`,
      distanceKm: 0,
      status: 'Pending',
      totalPrice: 0,
      downPayment: 0,
      remainingBalance: 0,
      paymentHistory: [],
      assignments: [],
    };

    onAddOrder(newOrder);
    setOrderId(newOrder.id);
    
    // Auto WhatsApp Redirect
    const waMessage = encodeURIComponent(`Halo Admin Arjuna Trans, saya telah melakukan pemesanan dengan ID: ${newOrder.id}. Mohon diverifikasi.`);
    const waLink = `https://wa.me/6281234567890?text=${waMessage}`; // Placeholder admin number
    
    setTimeout(() => {
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      // We don't automatically open to avoid popup blockers if user hasn't clicked, 
      // but we will provide the button clearly.
    }, 800);
  };

  const handleDownloadPDF = async () => {
    const element = document.getElementById('invoice-content');
    if (!element) return;
    
    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Invoice-ArjunaTrans-${orderId}.pdf`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // Validasi Logika
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (!formData.departureTime || !formData.returnTime) {
      setError("Mohon isi tanggal keberangkatan dan kepulangan!");
      return;
    }

    const depDate = new Date(formData.departureTime);
    const retDate = new Date(formData.returnTime);

    if (depDate < today) {
      setError("Tanggal Berangkat tidak boleh tanggal yang sudah lewat!");
      return;
    }

    if (retDate < depDate) {
      setError("Tanggal Pulang tidak boleh lebih awal dari Tanggal Berangkat!");
      return;
    }

    // WhatsApp clean up
    const cleanWA = formData.whatsapp.replace(/\D/g, '');
    if (cleanWA.length < 10 || cleanWA.length > 14) {
      setError("Nomor WhatsApp wajib berupa angka (10-14 digit)!");
      return;
    }

    const availability = checkAvailability();
    
    if (availability.isPartnerNeeded) {
      setShowPartnerConfirm(true);
    } else {
      processSubmit();
    }
  };

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto py-10 px-6 animate-in zoom-in duration-500 pb-20">
        <div className="bg-white rounded-[2.5rem] p-8 md:p-10 text-center border border-slate-100 shadow-2xl space-y-6 relative overflow-hidden" id="success-container">
           {/* Decorative background circle */}
           <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-50 rounded-full opacity-50 blur-3xl"></div>
           
           <div className="relative">
              <div className="w-20 h-20 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-xl shadow-emerald-100 mb-4 scale-110">
                 <CheckCircle2 size={40} />
              </div>
              <h2 className="text-3xl font-black text-slate-800 tracking-tight leading-tight mb-2">Pesanan Terkirim!</h2>
              <p className="text-slate-500 text-sm font-medium italic">Data reservasi Anda telah kami terima dan sedang diproses oleh tim admin.</p>
           </div>

           {/* Hidden Invoice Template for PDF */}
           <div id="invoice-content" className="fixed -left-[2000px] bg-white p-10 w-[800px] text-left border border-slate-200">
              <div className="flex justify-between items-start mb-10 pb-6 border-b-4 border-slate-900">
                 <div>
                    <h1 className="text-4xl font-black text-slate-900 italic">ArjunaTrans</h1>
                    <p className="text-sm font-bold text-slate-500 mt-1 uppercase tracking-widest">Bukti Pemesanan Web</p>
                 </div>
                 <div className="text-right">
                    <p className="text-xs font-black text-slate-400">ID PESANAN</p>
                    <p className="text-2xl font-black text-slate-900">{orderId}</p>
                 </div>
              </div>
              
              <div className="grid grid-cols-2 gap-12 mb-10">
                 <div className="space-y-4">
                    <div className="space-y-1">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-xs">Pelanggan</p>
                       <p className="text-lg font-black text-slate-800">{formData.customerName}</p>
                       <p className="text-sm font-bold text-slate-500">{formData.whatsapp}</p>
                    </div>
                    <div className="space-y-1">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-xs">Penjemputan</p>
                       <p className="text-sm font-bold text-slate-600">{formData.pickupAddress}</p>
                    </div>
                 </div>
                 <div className="space-y-4">
                    <div className="space-y-1">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-xs">Tujuan</p>
                       <p className="text-lg font-black text-indigo-600">{formData.destination}</p>
                    </div>
                    <div className="space-y-1">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-xs">Durasi</p>
                       <p className="text-sm font-bold text-slate-600">
                          {new Date(formData.departureTime).toLocaleDateString('id-ID')} s/d {new Date(formData.returnTime).toLocaleDateString('id-ID')}
                       </p>
                    </div>
                 </div>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl mb-10">
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Unit Yang Dipesan</p>
                 <div className="space-y-2">
                    {formData.fleetRequirements.map((req, i) => (
                       <div key={i} className="flex justify-between items-center py-2 border-b border-slate-200 last:border-0">
                          <span className="font-bold text-slate-700">{req.type === 'Bus' ? 'Bus Pariwisata' : req.type === 'Elf' ? 'Elf Long' : 'Mobil (Hiace/Premio)'}</span>
                          <span className="font-black text-slate-900">{req.count} Unit</span>
                       </div>
                    ))}
                 </div>
              </div>

              <div className="text-center pt-10 border-t border-slate-100">
                 <p className="text-xs font-bold text-slate-400 leading-relaxed italic">
                    "Terima kasih telah mempercayakan perjalanan Anda kepada Arjuna Trans. Simpan bukti ini untuk proses verifikasi oleh Admin."
                 </p>
              </div>
           </div>

           <div className="bg-indigo-600 p-6 rounded-[2rem] border border-indigo-500 shadow-2xl relative group">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Search size={64} className="text-white" />
              </div>
              <p className="text-[10px] font-black uppercase text-indigo-400 tracking-[0.3em] mb-2">ID PESANAN ANDA</p>
              <p className="text-3xl font-black text-white tracking-tighter mb-4 select-all selection:bg-indigo-500">{orderId}</p>
              <div className="flex flex-col items-center gap-4">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(orderId);
                    alert("ID Pesanan disalin ke clipboard!");
                  }}
                  className="text-[9px] font-black uppercase text-slate-400 hover:text-indigo-400 tracking-widest transition-colors flex items-center gap-2"
                >
                  <div className="w-6 h-6 bg-white/5 rounded-lg flex items-center justify-center"><Search size={12} /></div>
                  Klik untuk Salin Kode
                </button>
              </div>
           </div>
           
           <div className="flex flex-col gap-4 pt-2">
              <a 
                href={`https://wa.me/6281234567890?text=${encodeURIComponent(`Halo Admin Arjuna Trans, saya telah melakukan pemesanan dengan ID: ${orderId}. Saya ingin menanyakan harga dan detail pembayarannya.`)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full bg-emerald-500 text-white font-black uppercase tracking-[0.2em] text-xs py-6 rounded-2xl shadow-[0_15px_40px_-5px_rgba(16,185,129,0.3)] hover:bg-emerald-600 hover:scale-[1.02] transition-all flex items-center justify-center gap-4 group"
              >
                <div className="bg-white/20 p-2 rounded-lg group-hover:rotate-12 transition-transform">
                  <MessageCircle size={20} />
                </div>
                <span>KONFIRMASI SEKARANG (WAJIB)</span>
              </a>

              <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-200 border-l-[4px] border-l-amber-500 text-left animate-in fade-in slide-in-from-top-2 duration-700 delay-300">
                <p className="text-[10px] text-amber-900 font-black uppercase tracking-widest mb-1 flex items-center gap-2">
                  <AlertCircle size={12} className="text-amber-600" />
                  PERHATIAN PENTING
                </p>
                <p className="text-[11px] text-amber-800 font-medium leading-relaxed italic">
                  Status: <b>PENDING</b>. Anda <b>WAJIB</b> klik WhatsApp di atas untuk negosiasi harga. Pesanan otomatis batal jika tidak ada konfirmasi dalam 1x24 jam.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-2">
                <Link 
                  to={`/order-status?id=${orderId}`}
                  className="bg-indigo-50 text-indigo-700 font-black uppercase tracking-widest text-[9px] py-3 rounded-xl border border-indigo-100 hover:bg-indigo-100 transition-all flex items-center justify-center gap-1.5"
                >
                  <span>Cek Progres</span>
                  <ArrowLeft size={12} className="rotate-180" />
                </Link>
                
                <Link 
                  to="/"
                  className="bg-slate-50 text-slate-500 font-black uppercase tracking-widest text-[9px] py-3 rounded-xl border border-slate-100 hover:bg-slate-100 transition-all flex items-center justify-center"
                >
                  Ke Beranda
                </Link>
              </div>
           </div>

        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 pb-20">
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

      <div className="text-center space-y-2 px-6">
        <h2 className="text-4xl font-black text-slate-800 tracking-tight">Booking Perjalanan</h2>
        <p className="text-slate-500 font-medium italic">Isi form di bawah untuk mendapatkan penawaran harga terbaik.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-[3rem] p-8 md:p-12 border border-slate-100 shadow-xl space-y-10 relative overflow-hidden">
        {/* REKANAN CONFIRMATION OVERLAY */}
        {showPartnerConfirm && (
          <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-sm flex items-center justify-center p-8 animate-in fade-in zoom-in duration-300">
            <div className="max-w-md text-center space-y-6">
              <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle size={40} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Kapasitas Penuh?</h3>
                <p className="text-slate-500 text-sm font-medium leading-relaxed">
                  Sistem mendeteksi bahwa pada tanggal tersebut, permintaan armada Anda melebihi jumlah unit PO Arjuna Trans yang tersedia. 
                  <br /><br />
                  Pesanan Anda akan tetap kami terima, namun kemungkinan besar akan dialokasikan menggunakan <b>Armada Mitra (Rekanan/Mitra)</b> dengan standar kualitas yang sama.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                 <button 
                  type="button"
                  onClick={() => {
                    setShowPartnerConfirm(false);
                    processSubmit();
                  }}
                  className="w-full bg-indigo-600 text-white font-black uppercase tracking-widest text-xs py-4 rounded-2xl shadow-xl shadow-indigo-100"
                 >
                   Setuju & Kirim Permintaan
                 </button>
                 <button 
                  type="button"
                  onClick={() => setShowPartnerConfirm(false)}
                  className="w-full bg-slate-100 text-slate-400 font-black uppercase tracking-widest text-xs py-4 rounded-2xl"
                 >
                   Cek Tanggal Lain
                 </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-100 p-4 rounded-2xl flex items-center gap-3 animate-in slide-in-from-top-4 duration-300">
            <XCircle className="text-red-500 shrink-0" size={20} />
            <p className="text-xs font-black text-red-600 uppercase tracking-tight">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           {/* Section: Identitas */}
           <div className="space-y-6">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-indigo-600 border-b border-indigo-50 pb-2">Informasi Kontak</h3>
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Nama Lengkap</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                    <input autoFocus required className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-6 text-sm focus:ring-2 focus:ring-indigo-500 transition-all font-bold" value={formData.customerName} onChange={e => setFormData({...formData, customerName: e.target.value})} placeholder="Contoh: Pak Andi" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">WhatsApp (Utama)</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                    <input required className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-6 text-sm focus:ring-2 focus:ring-indigo-500 transition-all font-bold" value={formData.whatsapp} onChange={e => setFormData({...formData, whatsapp: e.target.value})} placeholder="Contoh: 081234567890" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Alamat Domisili</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-4 text-slate-300" size={18} />
                    <textarea rows={3} required className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-6 text-sm focus:ring-2 focus:ring-indigo-500 transition-all font-bold" value={formData.customerAddress} onChange={e => setFormData({...formData, customerAddress: e.target.value})} placeholder="Alamat penagihan..." />
                  </div>
                </div>
              </div>
           </div>

           {/* Section: Rute & Waktu */}
           <div className="space-y-6">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-indigo-600 border-b border-indigo-50 pb-2">Detail Perjalanan</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Keberangkatan</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                      <input type="datetime-local" required className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-4 text-[11px] focus:ring-2 focus:ring-indigo-500 transition-all font-bold" value={formData.departureTime} onChange={e => setFormData({...formData, departureTime: e.target.value})} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Pulang</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                      <input type="datetime-local" required className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-4 text-[11px] focus:ring-2 focus:ring-indigo-500 transition-all font-bold" value={formData.returnTime} onChange={e => setFormData({...formData, returnTime: e.target.value})} />
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Titik Jemput</label>
                  <input required className="w-full bg-slate-50 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-indigo-500 transition-all font-bold" value={formData.pickupAddress} onChange={e => setFormData({...formData, pickupAddress: e.target.value})} placeholder="Jl. Raya No. 123..." />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Tujuan Utama</label>
                  <input required className="w-full bg-slate-50 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-indigo-500 transition-all font-bold" value={formData.destination} onChange={e => setFormData({...formData, destination: e.target.value})} placeholder="Contoh: Pantai Pangandaran" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Rute Perjalanan</label>
                  <textarea rows={3} required className="w-full bg-slate-50 border-none rounded-2xl py-4 px-6 text-sm focus:ring-2 focus:ring-indigo-500 transition-all font-bold" value={formData.route} onChange={e => setFormData({...formData, route: e.target.value})} placeholder="Sebutkan rute yang akan dilewati (Contoh: Cilacap - Bandung - Lembang - Cilacap)" />
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center px-1">
                    <label className="text-[10px] font-black uppercase text-slate-400">Kebutuhan Armada</label>
                    <button type="button" onClick={() => setFormData({...formData, fleetRequirements: [...formData.fleetRequirements, { type: 'Bus', count: 1 }]})} className="text-[8px] font-black uppercase text-indigo-600 bg-indigo-50 px-2 py-1 rounded">Tambah +</button>
                  </div>
                  <div className="space-y-3">
                     {formData.fleetRequirements.map((req, rIdx) => (
                       <div key={rIdx} className="grid grid-cols-12 gap-2 bg-slate-50 p-3 rounded-2xl items-center border border-slate-100 shadow-sm animate-in slide-in-from-right-4 duration-300">
                          <div className="col-span-7 space-y-1">
                            <label className="text-[8px] font-black uppercase text-slate-300">Tipe</label>
                            <select className="w-full bg-transparent border-none p-0 text-sm font-bold focus:ring-0" value={req.type} onChange={e => {
                               const updated = [...formData.fleetRequirements];
                               updated[rIdx].type = e.target.value as any;
                               setFormData({...formData, fleetRequirements: updated});
                            }}>
                               <option value="Bus">Bus Pariwisata</option>
                               <option value="Elf">Elf Long</option>
                               <option value="Mobil">Mobil (Hiace/Premio)</option>
                            </select>
                          </div>
                          <div className="col-span-3 space-y-1">
                             <label className="text-[8px] font-black uppercase text-slate-300 text-center block">Unit</label>
                             <input type="number" min={1} className="w-full bg-white border border-slate-100 rounded-xl px-2 py-1 text-sm font-black text-center focus:ring-2 focus:ring-indigo-500" value={req.count} onChange={e => {
                               const updated = [...formData.fleetRequirements];
                               updated[rIdx].count = parseInt(e.target.value) || 1;
                               setFormData({...formData, fleetRequirements: updated});
                            }} />
                          </div>
                          <div className="col-span-2 flex justify-center pt-3">
                             <button type="button" onClick={() => {
                               if (formData.fleetRequirements.length === 1) return;
                               setFormData({...formData, fleetRequirements: formData.fleetRequirements.filter((_, i) => i !== rIdx)});
                            }} className="text-red-400 hover:text-red-600 transition-colors"><XCircle size={20} /></button>
                          </div>
                       </div>
                     ))}
                  </div>
                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 italic">
                    <p className="text-[10px] text-amber-700 font-bold">* Estimasi harga akan dikalkulasi oleh Admin Arjuna Trans berdasarkan rute dan ketersediaan unit. Konfirmasi final akan dikirim melalui WhatsApp.</p>
                  </div>
                </div>
              </div>
           </div>
        </div>

        <button 
          type="submit" 
          disabled={isSubmitting}
          className={`w-full ${isSubmitting ? 'bg-slate-800' : 'bg-indigo-600'} text-white font-black uppercase tracking-widest text-xs py-6 rounded-[2rem] shadow-2xl shadow-indigo-200 hover:bg-slate-900 transition-all flex items-center justify-center space-x-3 disabled:opacity-70`}
        >
          {isSubmitting ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <Send size={18} />
          )}
          <span>{isSubmitting ? 'Sedang Mengirim...' : 'Kirim Permintaan Booking Sekarang'}</span>
        </button>
      </form>
    </div>
  );
};

export default CustomerOrder;
