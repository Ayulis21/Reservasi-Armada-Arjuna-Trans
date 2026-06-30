
import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { AppState, Order } from '../types';
import { Search, Info, CheckCircle2, Clock, XCircle, MapPin, Receipt, Phone, ArrowLeft, Download, Bus, Upload, Eye, Calendar } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const OrderStatus: React.FC<{ state: AppState, onUpdateOrders?: (orders: Order[]) => void }> = ({ state, onUpdateOrders }) => {
  const [searchParams] = useSearchParams();
  const [isUploading, setIsUploading] = useState(false);
  const [showProofPreview, setShowProofPreview] = useState(false);
  const [orderIdSearch, setOrderIdSearch] = useState(() => {
    return searchParams.get('id') || '';
  });
  const [foundOrder, setFoundOrder] = useState<Order | null>(null);
  const [waOrders, setWaOrders] = useState<Order[]>([]);
  const [searched, setSearched] = useState(false);
  const [searchMode, setSearchMode] = useState<'ID' | 'WA'>('ID');
  const [uploadType, setUploadType] = useState<'DP' | 'Cicilan' | 'Pelunasan'>('DP');
  const [uploadAmount, setUploadAmount] = useState<string>('');
  const [uploadDate, setUploadDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  React.useEffect(() => {
    const syncFromUrl = () => {
      const hash = window.location.hash;
      const params = new URLSearchParams(hash.split('?')[1]);
      const id = params.get('id');
      if (id) {
        setOrderIdSearch(id);
        const order = state.orders.find(o => o.id === id);
        if (order) {
          setFoundOrder(order);
          setSearched(true);
        } else {
          setFoundOrder(null);
          setSearched(true);
        }
      }
    };

    syncFromUrl();
    window.addEventListener('hashchange', syncFromUrl);
    return () => window.removeEventListener('hashchange', syncFromUrl);
  }, [state.orders]);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSearched(true);
    
    if (searchMode === 'ID') {
      const order = state.orders.find(o => o.id.toUpperCase() === orderIdSearch.toUpperCase());
      setFoundOrder(order || null);
      setWaOrders([]);
    } else {
      const cleanWA = orderIdSearch.replace(/\D/g, '');
      const orders = state.orders.filter(o => o.whatsapp.replace(/\D/g, '') === cleanWA);
      setWaOrders(orders);
      setFoundOrder(null);
    }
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
    pdf.save(`Confirm-ArjunaTrans-${foundOrder?.id}.pdf`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && foundOrder) {
      setIsUploading(true);
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        
        const newPaymentHistory = [...(foundOrder.paymentHistory || [])];
        const newPayment = {
          id: `pay-${Date.now()}`,
          amount: parseInt(uploadAmount.replace(/\D/g, '')) || 0,
          date: new Date(uploadDate).toISOString(),
          type: uploadType,
          proofUrl: dataUrl,
          proofStatus: 'Pending Review' as const,
          note: `Uploaded by customer as ${uploadType}`
        };
        
        newPaymentHistory.push(newPayment);

        const updatedOrder = { 
          ...foundOrder, 
          paymentHistory: newPaymentHistory,
          paymentProofUrl: dataUrl, 
          paymentProofStatus: 'Pending Review' as const 
        } as Order;

        setFoundOrder(updatedOrder);
        setIsUploading(false);
        setUploadAmount('');
        
        // Update global state if callback exists
        if (onUpdateOrders) {
           const updatedAllOrders = state.orders.map(o => o.id === updatedOrder.id ? updatedOrder : o);
           onUpdateOrders(updatedAllOrders);
        }
        
        const savedOrders = JSON.parse(localStorage.getItem('arjuna_orders') || '[]');
        const existingIdx = savedOrders.findIndex((o: any) => o.id === foundOrder.id);
        if (existingIdx >= 0) {
          savedOrders[existingIdx] = updatedOrder;
        } else {
          savedOrders.push(updatedOrder);
        }
        localStorage.setItem('arjuna_orders', JSON.stringify(savedOrders));
      };
      setTimeout(() => {
        reader.readAsDataURL(file);
      }, 1000);
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'Approved': 
      case 'Scheduled': 
      case 'On Trip': 
        return <CheckCircle2 className="text-emerald-500" />;
      case 'Pending': return <Clock className="text-amber-500" />;
      case 'Completed': return <CheckCircle2 className="text-indigo-500" />;
      case 'Cancelled': return <XCircle className="text-red-500" />;
      default: return <Info className="text-slate-400" />;
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex items-center justify-between px-6 py-5 border-b border-slate-50 mb-6 sticky top-0 bg-white/80 backdrop-blur-md z-30">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">
            <ArrowLeft size={16} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-indigo-600 transition-colors">Kembali</span>
        </Link>
        <span className="text-xl font-black text-slate-800 italic">ArjunaTrans</span>
        <div className="w-10"></div>
      </div>

      <div className="text-center space-y-1 px-6">
        <h2 className="text-3xl font-black text-slate-800 tracking-tight leading-none">Cek Pesanan</h2>
        <p className="text-slate-500 text-sm font-medium italic">Masukkan ID atau nomor WhatsApp Anda.</p>
      </div>

      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl">
        <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100 mb-5 flex items-center gap-3">
           <div className="bg-indigo-600 text-white p-1.5 rounded-lg shrink-0">
              <Info size={14} />
           </div>
           <p className="text-[10px] text-indigo-700 font-bold uppercase tracking-tight">
              Lupa ID? Gunakan fitur <b>Cek via WhatsApp</b> menggunakan nomor terdaftar.
           </p>
        </div>

        <div className="flex gap-4 mb-6">
          <button 
            onClick={() => setSearchMode('ID')}
            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${searchMode === 'ID' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
          >
            Cek via ID Pesanan
          </button>
          <button 
            onClick={() => setSearchMode('WA')}
            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${searchMode === 'WA' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
          >
            Cek via WhatsApp
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex gap-3">
           <div className="relative flex-1">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
              <input 
                autoFocus
                className="w-full bg-slate-50 border-none rounded-xl py-4 pl-12 pr-6 text-sm font-bold focus:ring-2 focus:ring-indigo-500 transition-all uppercase tracking-tighter"
                placeholder={searchMode === 'ID' ? "ID: ORD-1234" : "NOMOR WA ANDA"}
                value={orderIdSearch}
                onChange={e => setOrderIdSearch(e.target.value)}
              />
           </div>
           <button type="submit" className="bg-indigo-600 text-white px-8 rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 uppercase">Cari</button>
        </form>

        {searched && !foundOrder && waOrders.length === 0 && (
           <div className="mt-8 p-12 text-center bg-red-50/50 rounded-[2rem] border border-red-50">
              <XCircle className="mx-auto text-red-300 mb-4" size={48} />
              <p className="text-red-600 font-black uppercase tracking-widest text-xs">Data Tidak Ditemukan</p>
              <p className="text-slate-400 text-sm mt-2">Mohon periksa kembali {searchMode === 'ID' ? 'ID Pesanan' : 'Nomor WhatsApp'} Anda.</p>
           </div>
        )}

        {searched && waOrders.length > 0 && (
           <div className="mt-12 space-y-4 animate-in slide-in-from-top-4 duration-500">
              <p className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.2em] mb-4">Daftar Pesanan Anda ({waOrders.length})</p>
              {waOrders.map((order, idx) => (
                <div 
                  key={idx} 
                  onClick={() => {
                    setFoundOrder(order);
                    setWaOrders([]);
                  }}
                  className="bg-slate-50 border border-slate-100 p-6 rounded-3xl flex justify-between items-center hover:bg-white hover:border-indigo-200 hover:shadow-lg transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-indigo-600 font-black text-sm border border-slate-100 shadow-sm">
                       {order.id.split('-')[0]}
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-800">{order.destination}</p>
                      <p className="text-[10px] font-bold text-slate-400">{order.id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                      (order.status === 'Approved' || order.status === 'Scheduled' || order.status === 'On Trip') ? 'bg-emerald-100 text-emerald-700' :
                      order.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                      order.status === 'Completed' ? 'bg-indigo-100 text-indigo-700' :
                      'bg-slate-200 text-slate-600'
                    }`}>
                      {order.status === 'Approved' ? 'Disetujui' :
                       order.status === 'Scheduled' ? 'Dijadwalkan' :
                       order.status === 'On Trip' ? 'Jalan' :
                       order.status === 'Completed' ? 'Selesai' :
                       order.status === 'Cancelled' ? 'Dibatalkan' :
                       order.status === 'Pending' ? 'Baru' :
                       order.status}
                    </span>
                    <ArrowLeft size={16} className="rotate-180 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              ))}
           </div>
        )}

        {searched && foundOrder && (
           <div className="mt-12 space-y-8 animate-in slide-in-from-top-4 duration-500">
              <div id="invoice-content" className="fixed -left-[2000px] bg-white p-12 w-[800px] text-left border border-slate-200">
                <div className="flex justify-between items-start mb-12 pb-8 border-b-4 border-indigo-600">
                    <div>
                      <h1 className="text-5xl font-black text-indigo-600 italic tracking-tighter">ArjunaTrans</h1>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="bg-indigo-600 w-3 h-3 rounded-full"></span>
                        <p className="text-sm font-bold text-slate-600 uppercase tracking-widest">Invoice Pemesanan Armada</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black text-slate-400 mb-1">ID INVOICE</p>
                      <p className="text-3xl font-black text-indigo-950">{foundOrder.id}</p>
                    </div>
                </div>
                
                <div className="grid grid-cols-2 gap-12 mb-12">
                    <div className="space-y-6">
                      <div className="space-y-1">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ditujukan Kepada:</p>
                          <p className="text-xl font-black text-slate-800">{foundOrder.customerName}</p>
                          <p className="text-base font-bold text-slate-500">{foundOrder.whatsapp}</p>
                      </div>
                      <div className="space-y-1">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Titik Penjemputan:</p>
                          <p className="text-base font-bold text-slate-600 leading-relaxed">{foundOrder.pickupAddress}</p>
                      </div>
                    </div>
                    <div className="space-y-6">
                      <div className="space-y-1">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tujuan Perjalanan:</p>
                          <p className="text-xl font-black text-indigo-600 underline decoration-indigo-200 underline-offset-4">{foundOrder.destination}</p>
                      </div>
                      <div className="space-y-1">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Detail Waktu:</p>
                          <p className="text-base font-black text-slate-800">
                            {new Date(foundOrder.departureTime).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                          </p>
                          <p className="text-sm font-bold text-slate-400">Hingga: {new Date(foundOrder.returnTime).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                      </div>
                    </div>
                </div>

                <div className="bg-slate-50 p-8 rounded-3xl mb-12 border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-6 border-b border-slate-200 pb-2 inline-block">Rincian Armada</p>
                    <div className="space-y-4">
                      {foundOrder.fleetRequirements.map((req, i) => (
                          <div key={i} className="flex justify-between items-center py-3 border-b border-white last:border-0">
                            <div className="flex items-center gap-3">
                                <Bus className="text-indigo-400" size={18} />
                                <span className="font-bold text-slate-700 text-lg">{req.type === 'Bus' ? 'Bus Pariwisata Full AC' : req.type === 'Elf' ? 'Elf Long Pariwisata' : 'Hiace / Premio Luxury'}</span>
                            </div>
                            <span className="bg-white px-4 py-1.5 rounded-full font-black text-indigo-600 border border-slate-100 shadow-sm">{req.count} Unit</span>
                          </div>
                      ))}
                    </div>
                </div>

                <div className="flex flex-col items-center pt-10 border-t-2 border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4 text-emerald-500">
                      <CheckCircle2 size={32} />
                    </div>
                    <p className="text-xs font-bold text-slate-400 leading-relaxed italic max-w-md text-center">
                      "Invoice ini merupakan bukti pemesanan yang sah dan telah tervalidasi oleh sistem Arjuna Trans. Harap simpan dokumen ini sebagai referensi pembayaran dan keberangkatan."
                    </p>
                </div>
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-slate-50">
                 <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-indigo-600 border border-slate-100 shadow-sm font-black text-xl italic">
                       {foundOrder.id.split('-')[0]}
                    </div>
                    <div>
                       <h3 className="text-2xl font-black text-slate-800 leading-none mb-2">{foundOrder.customerName}</h3>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{foundOrder.id}</p>
                    </div>
                 </div>
                 <div className={`flex items-center px-6 py-2.5 rounded-2xl border font-black uppercase tracking-widest text-xs ${
                   (foundOrder.status === 'Approved' || foundOrder.status === 'Scheduled' || foundOrder.status === 'On Trip') ? 'bg-emerald-50 border-emerald-100 text-emerald-600' :
                   foundOrder.status === 'Pending' ? 'bg-amber-50 border-amber-100 text-amber-600' :
                   foundOrder.status === 'Cancelled' ? 'bg-red-50 border-red-100 text-red-600' :
                   foundOrder.status === 'Completed' ? 'bg-indigo-50 border-indigo-100 text-indigo-600' :
                   'bg-slate-50 border-slate-100 text-slate-600'
                 }`}>
                    <span className="mr-2">{getStatusIcon(foundOrder.status)}</span>
                    {foundOrder.status === 'Cancelled' ? 'Dibatalkan' : 
                     foundOrder.status === 'Approved' ? 'Disetujui' :
                     foundOrder.status === 'Scheduled' ? 'Dijadwalkan' :
                     foundOrder.status === 'On Trip' ? 'Dalam Perjalanan' :
                     foundOrder.status === 'Completed' ? 'Selesai' : 
                     foundOrder.status === 'Pending' ? 'Baru' :
                     foundOrder.status}
                 </div>
                 
                 {(foundOrder.status === 'Approved' || foundOrder.status === 'Scheduled' || foundOrder.status === 'On Trip' || foundOrder.status === 'Completed') && (
                    <button 
                      onClick={handleDownloadPDF}
                      className="flex items-center gap-3 bg-emerald-500 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-emerald-600 transition-all shadow-xl shadow-emerald-100 active:scale-95 animate-in zoom-in duration-300"
                    >
                      <Download size={18} />
                      Unduh Invoice PDF
                    </button>
                 )}
              </div>

              {foundOrder.status === 'Cancelled' && (
                 <div className="bg-red-50 border border-red-100 p-8 rounded-[2rem] text-center space-y-3 animate-in zoom-in duration-300">
                    <div className="w-16 h-16 bg-red-500 text-white rounded-full flex items-center justify-center mx-auto shadow-lg shadow-red-100">
                       <XCircle size={32} />
                    </div>
                    <h3 className="text-xl font-black text-red-600 uppercase tracking-tight">Pesanan Dibatalkan</h3>
                    <p className="text-slate-500 text-sm font-medium leading-relaxed max-w-md mx-auto">
                       Mohon maaf, pesanan Anda tidak dapat kami proses karena ketersediaan unit sudah penuh atau kendala operasional lainnya. Silakan hubungi Admin Arjuna Trans untuk informasi lebih lanjut.
                    </p>
                 </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.2em] mb-4">Informasi Perjalanan</h4>
                    <div className="space-y-4">
                       <div className="flex items-start space-x-4 text-sm font-bold text-slate-600">
                          <MapPin size={18} className="text-slate-300 shrink-0" />
                          <span>{foundOrder.destination}</span>
                       </div>
                       <div className="flex items-start space-x-4 text-sm font-bold text-slate-600">
                          <Clock size={18} className="text-slate-300 shrink-0" />
                          <div>
                             <p>Berangkat: {new Date(foundOrder.departureTime).toLocaleString('id-ID')}</p>
                             <p>Pulang: {new Date(foundOrder.returnTime).toLocaleString('id-ID')}</p>
                          </div>
                       </div>
                       <div className="flex items-start space-x-4 text-sm font-bold text-slate-600">
                          <Phone size={18} className="text-slate-300 shrink-0" />
                          <span>{foundOrder.whatsapp}</span>
                       </div>
                    </div>
                 </div>

                 <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-6 flex items-center">
                       <Receipt size={14} className="mr-2" /> Detail Pembayaran
                    </h4>
                    <div className="space-y-4">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-400">Total Sewa</span>
                          <span className="text-slate-800">Rp {foundOrder.totalPrice.toLocaleString('en-US')}</span>
                       </div>
                       <div className="flex justify-between text-xs font-bold pb-4 border-b border-slate-200">
                          <span className="text-slate-400">DP Dibayar</span>
                          <span className="text-indigo-600">Rp {foundOrder.downPayment.toLocaleString('en-US')}</span>
                       </div>
                       <div className="flex justify-between items-center pt-2">
                          <span className="text-xs font-black uppercase text-slate-800 tracking-tighter">Sisa Piutang</span>
                          <span className={`text-xl font-black ${foundOrder.totalPrice > 0 && foundOrder.remainingBalance === 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                             {foundOrder.totalPrice === 0 ? 'MENUNGGU KONFIRMASI' : (foundOrder.remainingBalance === 0 ? 'LUNAS' : `Rp ${foundOrder.remainingBalance.toLocaleString('en-US')}`)}
                          </span>
                       </div>
                    </div>
                 </div>
              </div>

               {foundOrder.status === 'Approved' && (
                  <div className="mt-8 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-100/50 animate-in slide-in-from-bottom-4 duration-700">
                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                        <div>
                           <h4 className="text-xl font-black text-slate-800 tracking-tight leading-none mb-1">Aksi Pembayaran</h4>
                           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Unggah bukti transfer Anda di bawah ini</p>
                        </div>
                        <div className="flex gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
                           {(['DP', 'Cicilan', 'Pelunasan'] as const).map(type => (
                              <button
                                 key={type}
                                 type="button"
                                 onClick={() => setUploadType(type)}
                                 className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${uploadType === type ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-indigo-600 hover:bg-white'}`}
                              >
                                 {type}
                              </button>
                           ))}
                        </div>
                     </div>

                     <div className="flex flex-col gap-10">
                        <div className="space-y-6">
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="relative group">
                                 <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={18} />
                                 <input 
                                    type="date"
                                    className="w-full bg-slate-50 border-2 border-transparent rounded-[1.5rem] py-5 pl-12 pr-6 text-sm font-black text-slate-700 focus:bg-white focus:border-indigo-100 focus:ring-0 transition-all"
                                    value={uploadDate}
                                    onChange={e => setUploadDate(e.target.value)}
                                 />
                              </div>
                              <div className="relative group">
                                 <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-black text-sm group-focus-within:text-indigo-600 transition-colors">Rp</div>
                                 <input 
                                    type="text"
                                    placeholder="Nominal..."
                                    className="w-full bg-slate-50 border-2 border-transparent rounded-[1.5rem] py-5 pl-12 pr-6 text-base font-black text-indigo-600 focus:bg-white focus:border-indigo-100 focus:ring-0 transition-all placeholder:text-slate-300"
                                    value={uploadAmount ? new Intl.NumberFormat('en-US').format(parseInt(uploadAmount.replace(/\D/g, ''))) : ''}
                                    onChange={e => {
                                       const val = e.target.value.replace(/\D/g, '');
                                       setUploadAmount(val);
                                    }}
                                 />
                              </div>
                           </div>

                           <label className={`w-full flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-[2rem] transition-all relative overflow-hidden ${!uploadAmount ? 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200' : isUploading ? 'bg-indigo-50 border-indigo-200 animate-pulse cursor-wait' : 'bg-white border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/5 cursor-pointer group'}`}>
                              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 transition-all ${!uploadAmount ? 'bg-slate-100 text-slate-300' : 'bg-indigo-100 text-indigo-600 group-hover:scale-110'}`}>
                                 <Upload size={28} />
                              </div>
                              <span className="text-[11px] font-black text-slate-800 uppercase tracking-widest leading-none mb-2">
                                 {isUploading ? 'Sedang Mengunggah...' : !uploadAmount ? 'Isi Nominal Dahulu' : `Lampirkan Bukti ${uploadType}`}
                              </span>
                              <p className="text-[9px] text-slate-400 font-medium">{!uploadAmount ? 'Ketikkan jumlah uang yang Anda transfer' : 'Format: JPG, PNG (Maks 5MB)'}</p>
                              <input 
                                 type="file" 
                                 className="hidden" 
                                 accept="image/*" 
                                 onChange={handleFileUpload} 
                                 disabled={isUploading || !uploadAmount} 
                              />
                              {isUploading && (
                                 <div className="absolute bottom-0 left-0 h-1 bg-indigo-600 animate-[loading_2s_ease-in-out_infinite]" style={{ width: '100%' }}></div>
                              )}
                           </label>
                        </div>

                        <div className="space-y-4">
                           <div className="flex items-center justify-between mb-2">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Riwayat Pembayaran</p>
                              <span className="text-[9px] font-bold text-slate-300 italic">Total {foundOrder.paymentHistory?.length || 0} Record</span>
                           </div>
                           
                           {foundOrder.paymentHistory && foundOrder.paymentHistory.length > 0 ? (
                              <div className="space-y-3 max-h-[320px] overflow-y-auto pr-2 custom-scrollbar">
                                 {[...foundOrder.paymentHistory].reverse().map((pm, idx) => (
                                    <div key={idx} className="bg-slate-50/50 border border-slate-100 p-4 rounded-2xl flex items-center justify-between group hover:bg-white hover:border-indigo-100 transition-all">
                                       <div className="flex items-center gap-4">
                                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-colors ${pm.proofStatus === 'Verified' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : pm.proofStatus === 'Rejected' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-white text-indigo-600 border-slate-100'}`}>
                                             <Receipt size={20} />
                                          </div>
                                          <div>
                                             <div className="flex items-center gap-3 mb-1">
                                                <p className="text-[11px] font-black text-slate-800 uppercase tracking-tight">{pm.type}</p>
                                                <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                                <span className="text-sm font-black text-indigo-600 leading-none">Rp {pm.amount?.toLocaleString('en-US')}</span>
                                             </div>
                                             <div className="flex items-center gap-2">
                                                <div className="flex items-center gap-1.5">
                                                   <span className={`w-1.5 h-1.5 rounded-full ${pm.proofStatus === 'Verified' ? 'bg-emerald-500' : pm.proofStatus === 'Rejected' ? 'bg-red-500' : 'bg-amber-500 animate-pulse'}`}></span>
                                                   <p className={`text-[8px] font-black uppercase tracking-[0.15em] ${pm.proofStatus === 'Verified' ? 'text-emerald-600' : pm.proofStatus === 'Rejected' ? 'text-red-600' : 'text-amber-600'}`}>
                                                      {pm.proofStatus || 'Pending'}
                                                   </p>
                                                </div>
                                                <span className="text-[8px] text-slate-400 font-bold">• {new Date(pm.date).toLocaleDateString('id-ID')}</span>
                                             </div>
                                          </div>
                                       </div>
                                       {pm.proofUrl && (
                                          <button 
                                             onClick={() => {
                                                setPreviewImageUrl(pm.proofUrl!);
                                                setShowProofPreview(true);
                                             }}
                                             className="flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm"
                                          >
                                             <Eye size={18} />
                                          </button>
                                       )}
                                    </div>
                                 ))}
                              </div>
                           ) : (
                              <div className="bg-slate-50 border border-slate-100 border-dashed p-10 rounded-3xl text-center">
                                 <p className="text-[10px] font-bold text-slate-400 uppercase">Belum Ada Riwayat Pembayaran</p>
                              </div>
                           )}
                        </div>
                     </div>
                  </div>
               )}

               {foundOrder.status === 'Approved' && foundOrder.assignments.length > 0 && (
                  <div className="mt-8 p-6 bg-indigo-600 rounded-[2rem] text-white shadow-xl shadow-indigo-100">
                     <h4 className="text-[10px] font-black uppercase tracking-[0.2em] mb-4 opacity-70">Armada & Supir Ditugaskan</h4>
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {foundOrder.assignments.map((as, i) => (
                           <div key={i} className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/20">
                              <p className="text-xs font-black">{as.armadaId ? state.armada.find(a => a.id === as.armadaId)?.name : as.poLuar || 'Unit Luar'}</p>
                              <p className="text-[10px] opacity-70">{as.armadaId ? state.armada.find(a => a.id === as.armadaId)?.plateNumber : as.platLuar}</p>
                           </div>
                        ))}
                     </div>
                  </div>
               )}
           </div>
        )}
      </div>

      {showProofPreview && foundOrder?.paymentProofUrl && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/90 backdrop-blur-sm p-6" onClick={() => setShowProofPreview(false)}>
          <div className="max-w-4xl w-full bg-white rounded-[2rem] overflow-hidden shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowProofPreview(false)} className="absolute top-6 right-6 w-10 h-10 bg-black/20 text-white rounded-full flex items-center justify-center hover:bg-black/40 transition-all">
              <XCircle size={24} />
            </button>
            <div className="p-8 border-b border-slate-100">
               <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter">Pratinjau Bukti Transfer</h3>
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">ID: {foundOrder.id}</p>
            </div>
            <div className="p-4 bg-slate-50 flex items-center justify-center max-h-[70vh] overflow-hidden">
               <img src={previewImageUrl || foundOrder.paymentProofUrl} alt="Bukti Pembayaran" className="max-w-full max-h-full object-contain rounded-xl shadow-lg" />
            </div>
            <div className="p-8 text-center bg-white">
               <p className="text-xs font-medium text-slate-500 italic">"Gunakan hasil upload foto yang jelas agar tim administrasi Arjuna Trans dapat memvalidasi pembayaran Anda dengan cepat."</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderStatus;
