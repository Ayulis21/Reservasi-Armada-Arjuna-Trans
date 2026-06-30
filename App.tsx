
import React, { useState, useEffect, useRef } from 'react';
import { HashRouter, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Bus, 
  ClipboardList, 
  FileText, 
  PlusCircle,
  BarChart3,
  Search,
  Bell,
  Settings,
  LogOut,
  User,
  X,
  Calendar as CalendarIcon,
  Map,
  Palmtree
} from 'lucide-react';
import { 
  MOCK_ARMADA, 
  MOCK_CREW, 
  MOCK_ORDERS 
} from './constants';
import { AppState, Order, Armada, Crew } from './types';
import Dashboard from './views/Dashboard';
import MasterData from './views/MasterData';
import Orders from './views/Orders';
import Plotting from './views/Plotting';
import Reports from './views/Reports';
import Schedule from './views/Schedule';
import Catalog from './views/Catalog';
import CustomerOrder from './views/CustomerOrder';
import OrderStatus from './views/OrderStatus';
import Login from './views/Login';
import Landing from './views/Landing';

const NavItemDesktop = ({ to, icon: Icon, label, active }: { to: string, icon: any, label: string, active: boolean }) => (
  <Link
    to={to}
    className={`group relative flex items-center px-4 py-3 rounded-2xl transition-all duration-300 w-full mb-1 ${
      active 
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 translate-x-1' 
        : 'text-slate-400 hover:bg-slate-50 hover:text-indigo-600'
    }`}
  >
    <Icon size={18} strokeWidth={active ? 2.5 : 2} className="shrink-0" />
    <span className={`ml-3 text-[9px] font-black uppercase tracking-[0.1em] whitespace-nowrap overflow-hidden transition-all ${
      active ? 'opacity-100' : 'opacity-80'
    }`}>
      {label}
    </span>
  </Link>
);

const NavItemMobile = ({ to, icon: Icon, active }: { to: string, icon: any, active: boolean }) => (
  <Link
    to={to}
    className={`relative flex items-center justify-center transition-all duration-500 ${
      active 
        ? 'w-12 h-12 bg-indigo-600 text-white rounded-2xl -translate-y-4 shadow-[0_12px_24px_rgba(79,70,229,0.4)] border-4 border-[#F8FAFC]' 
        : 'w-10 h-10 text-slate-400'
    }`}
  >
    <Icon size={active ? 22 : 20} strokeWidth={active ? 2.5 : 2} />
  </Link>
);

const AppContent = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('arjuna_logged_in') === 'true');
  const [state, setState] = useState<AppState>(() => {
    const savedOrders = localStorage.getItem('arjuna_orders');
    return {
      armada: MOCK_ARMADA,
      crew: MOCK_CREW,
      orders: savedOrders ? JSON.parse(savedOrders) : MOCK_ORDERS,
    };
  });

  // Persist state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('arjuna_orders', JSON.stringify(state.orders));
  }, [state.orders]);

  // Cross-tab sync listener
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'arjuna_orders' && e.newValue) {
        setState(prev => ({
          ...prev,
          orders: JSON.parse(e.newValue!)
        }));
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
  
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogin = () => {
    setIsLoggedIn(true);
    localStorage.setItem('arjuna_logged_in', 'true');
    navigate('/admin');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('arjuna_logged_in');
    navigate('/');
  };

  const isAdminRoute = location.pathname.startsWith('/admin');

  const handleUpdateOrders = (newOrders: Order[]) => {
    setState(prev => {
      // Create a copy of crew to modify
      const updatedCrew = [...prev.crew];
      
      newOrders.forEach(newOrder => {
        const oldOrder = prev.orders.find(o => o.id === newOrder.id);
        
        // Logic: Sistem Tambah +1 Total Trip & Jarak Tempuh Sopir saat status menjadi 'Completed'
        if (newOrder.status === 'Completed' && oldOrder?.status !== 'Completed') {
          const tripKm = newOrder.distanceKm || 0;
          (newOrder.assignments || []).forEach(asgn => {
            if (asgn.crewId) {
              const crewIdx = updatedCrew.findIndex(c => c.id === asgn.crewId);
              if (crewIdx !== -1) {
                // Increment trip count and km for driver
                updatedCrew[crewIdx] = {
                  ...updatedCrew[crewIdx],
                  totalTrips: (updatedCrew[crewIdx].totalTrips || 0) + 1,
                  totalKm: (updatedCrew[crewIdx].totalKm || 0) + tripKm
                };
              }
            }
            if (asgn.helperId) {
              const helperIdx = updatedCrew.findIndex(c => c.id === asgn.helperId);
              if (helperIdx !== -1) {
                // Increment trip count and km for helper
                updatedCrew[helperIdx] = {
                  ...updatedCrew[helperIdx],
                  totalTrips: (updatedCrew[helperIdx].totalTrips || 0) + 1,
                  totalKm: (updatedCrew[helperIdx].totalKm || 0) + tripKm
                };
              }
            }
          });
        }
      });

      return { ...prev, orders: newOrders, crew: updatedCrew };
    });
  };
  const handleAddOrder = (order: Order) => setState(prev => ({ ...prev, orders: [order, ...prev.orders] }));
  const handleUpdateArmada = (updatedArmada: Armada) => setState(prev => ({ ...prev, armada: prev.armada.map(a => a.id === updatedArmada.id ? updatedArmada : a) }));
  const handleUpdateCrew = (updatedCrew: Crew) => setState(prev => ({ ...prev, crew: prev.crew.map(c => c.id === updatedCrew.id ? updatedCrew : c) }));

  const handleResetData = () => {
    localStorage.setItem('arjuna_orders', JSON.stringify(MOCK_ORDERS));
    setState({
      armada: MOCK_ARMADA,
      crew: MOCK_CREW,
      orders: MOCK_ORDERS,
    });
    alert('Seluruh data berhasil di-reset ke data demo bawaan terbaru dengan data yang sangat lengkap!');
  };

  // Protection for admin routes
  useEffect(() => {
    if (isAdminRoute && !isLoggedIn) {
      navigate('/login');
    }
  }, [isAdminRoute, isLoggedIn, navigate]);

  return (
    <div className={`flex w-full animate-in fade-in duration-700 ${isAdminRoute ? 'h-screen bg-[#F8FAFC] overflow-hidden' : 'min-h-screen bg-white'}`}>
      
      {/* DESKTOP NAV - Only for Admin */}
      {isAdminRoute && isLoggedIn && (
        <nav className="hidden lg:flex flex-col items-center py-6 w-64 shrink-0 z-40 no-print">
          <div className="flex flex-col items-start justify-between h-full bg-white/60 backdrop-blur-3xl border border-white shadow-[0_4px_24px_rgba(0,0,0,0.03)] rounded-[2.5rem] w-full py-8 px-4">
            <div className="flex flex-col w-full">
              <div className="flex items-center space-x-3 mb-10 px-4">
                <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
                  <Map size={20} />
                </div>
                <span className="font-black italic text-xl tracking-tighter text-slate-800">Arjuna<span className="text-indigo-600">Trans</span></span>
              </div>
              <div className="space-y-1">
                <NavItemDesktop to="/admin" icon={LayoutDashboard} label="Dashboard" active={location.pathname === '/admin'} />
                <NavItemDesktop to="/admin/orders" icon={ClipboardList} label="Kelola Pesanan" active={location.pathname === '/admin/orders'} />
                <NavItemDesktop to="/admin/plotting" icon={Map} label="Plotting Armada & Kru" active={location.pathname === '/admin/plotting'} />
                <NavItemDesktop to="/admin/schedule" icon={CalendarIcon} label="Kalender Jalan" active={location.pathname === '/admin/schedule'} />
                <NavItemDesktop to="/admin/master" icon={Bus} label="Data Master" active={location.pathname === '/admin/master'} />
                <NavItemDesktop to="/admin/reports" icon={FileText} label="Laporan" active={location.pathname === '/admin/reports'} />
              </div>
            </div>
            <div className="w-full flex flex-col items-center space-y-3 px-4">
              <div className="w-full flex items-center space-x-3 p-3 bg-white rounded-2xl border border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-[10px] font-black text-white shadow-lg shadow-indigo-50">TR</div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-800 uppercase tracking-tight leading-none">Administrator</span>
                  <span className="text-[8px] font-medium text-slate-400 mt-1">Sistem Management</span>
                </div>
              </div>
            </div>
          </div>
        </nav>
      )}

      {/* MOBILE NAV - Only for Admin */}
      {isAdminRoute && isLoggedIn && (
        <nav className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[92%] h-16 bg-white/90 backdrop-blur-3xl border border-white shadow-[0_15px_45px_rgba(0,0,0,0.1)] rounded-full z-50 flex items-center justify-around px-4 no-print">
          <NavItemMobile to="/admin" icon={LayoutDashboard} active={location.pathname === '/admin'} />
          <NavItemMobile to="/admin/orders" icon={ClipboardList} active={location.pathname === '/admin/orders'} />
          <NavItemMobile to="/admin/plotting" icon={Map} active={location.pathname === '/admin/plotting'} />
          <NavItemMobile to="/admin/schedule" icon={CalendarIcon} active={location.pathname === '/admin/schedule'} />
          <NavItemMobile to="/admin/master" icon={Bus} active={location.pathname === '/admin/master'} />
          <NavItemMobile to="/admin/reports" icon={FileText} active={location.pathname === '/admin/reports'} />
        </nav>
      )}

      {/* MAIN CONTENT */}
      <main className={`flex-1 flex flex-col min-w-0 ${isAdminRoute ? 'overflow-hidden lg:pr-6 lg:py-6' : ''}`}>
        {isAdminRoute && isLoggedIn && (
          <header className="h-14 lg:h-12 flex items-center justify-between px-6 lg:px-2 mb-4 shrink-0 no-print">
            <div className="flex items-center">
              <h1 className="text-lg font-black tracking-tight text-slate-800 lg:hidden text-indigo-600 italic">ArjunaTrans</h1>
              <div className="hidden lg:flex items-center space-x-2 bg-white/40 backdrop-blur-md border border-white px-4 py-1.5 rounded-full shadow-sm">
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></span>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.15em]">Admin Management System</span>
              </div>
            </div>
            <div className="flex items-center space-x-2">
                <div className="flex items-center bg-white/60 backdrop-blur-md border border-white px-2 py-1.5 rounded-full shadow-md hover:shadow-lg transition-all">
                  <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white border border-indigo-100 shadow-sm"><User size={16} /></div>
                  <div className="flex flex-col ml-3 mr-4 hidden md:block">
                    <span className="text-[9px] font-black text-slate-800 uppercase tracking-tight leading-none">Administrator</span>
                    <span className="text-[7px] font-bold text-emerald-500 uppercase tracking-widest mt-0.5">Online</span>
                  </div>
                  <button 
                    onClick={handleLogout} 
                    title="Logout dari Sistem"
                    className="w-8 h-8 flex items-center justify-center bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-full transition-all cursor-pointer border border-red-100"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
            </div>
          </header>
        )}

        <section className={`flex-1 ${isAdminRoute ? 'overflow-y-auto px-6 lg:px-2 pb-24 lg:pb-0 scroll-smooth custom-scrollbar' : ''}`}>
          <div className={isAdminRoute ? "max-w-[1400px] mx-auto" : ""}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Landing state={state} isLoggedIn={isLoggedIn} onLogout={handleLogout} />} />
              <Route path="/catalog" element={<Catalog state={state} />} />
              <Route path="/booking" element={<CustomerOrder state={state} onAddOrder={handleAddOrder} />} />
              <Route path="/order-status" element={<OrderStatus state={state} onUpdateOrders={handleUpdateOrders} />} />
              <Route path="/schedule" element={<Schedule state={state} />} />
              <Route path="/login" element={<Login onLogin={handleLogin} />} />

              {/* Admin Protected Routes */}
              <Route path="/admin" element={<Dashboard state={state} onResetData={handleResetData} />} />
              <Route path="/admin/orders" element={<Orders state={state} onAddOrder={handleAddOrder} onUpdateOrders={handleUpdateOrders} />} />
              <Route path="/admin/plotting" element={<Plotting state={state} onUpdateOrders={handleUpdateOrders} />} />
              <Route path="/admin/schedule" element={<Schedule state={state} />} />
              <Route path="/admin/master" element={<MasterData state={state} onAddArmada={a => setState(p => ({...p, armada: [...p.armada, a]}))} onUpdateArmada={handleUpdateArmada} onDeleteArmada={id => setState(p => ({...p, armada: p.armada.filter(x => x.id !== id)}))} onAddCrew={c => setState(p => ({...p, crew: [...p.crew, c]}))} onUpdateCrew={handleUpdateCrew} onDeleteCrew={id => setState(p => ({...p, crew: p.crew.filter(x => x.id !== id)}))} />} />
              <Route path="/admin/reports" element={<Reports state={state} />} />
            </Routes>
          </div>
        </section>
      </main>
    </div>
  );
};

const App = () => (
  <HashRouter>
    <AppContent />
  </HashRouter>
);

export default App;
