import React from 'react';
import { LayoutDashboard, Package, ArrowUpRight, ArrowDownLeft, Settings, ChevronRight, LogOut, History, PieChart, Factory, ClipboardCheck, ShoppingCart } from 'lucide-react';

const Sidebar = ({ activeModule, setActiveModule, onLogout, isOpen, role, className }) => {
    const menuItems = [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'inventory', label: 'Inventory', icon: Package },
        { id: 'stock-in', label: 'Stock In', icon: ArrowDownLeft },
        { id: 'stock-out', label: 'Stock Out', icon: ArrowUpRight },
        { id: 'history', label: 'Inventory Ledger', icon: History },
        { id: 'analytics', label: 'Visual Analytics', icon: PieChart },
        { id: 'warehouse', label: 'Warehouse Units', icon: Factory },
        { id: 'approvals', label: 'QA & Approvals', icon: ClipboardCheck },
        { id: 'purchase-orders', label: 'Purchase Orders', icon: ShoppingCart },
        { id: 'settings', label: 'System Settings', icon: Settings },
    ];

    return (
        <div className={`h-screen bg-slate-900 text-slate-300 flex flex-col border-r border-slate-700/50 shadow-2xl relative z-20 sidebar-transition gpu-smooth ${className} ${isOpen ? 'w-64' : 'w-20'}`}>
            <div className={`p-6 flex items-center border-b border-white/5 bg-gradient-to-b from-slate-900 to-slate-800/50 overflow-hidden ${isOpen ? 'justify-start px-8' : 'justify-center px-0'}`}>
                <h1 className="text-2xl font-black text-white tracking-tighter flex items-center gap-2 shrink-0">
                    <span className="bg-blue-600 px-2 py-0.5 rounded text-white shadow-lg shadow-blue-500/20">EF</span>
                    {isOpen && <span className="text-slate-100 transition-opacity duration-300">VMS</span>}
                </h1>
            </div>

            <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1 custom-scrollbar">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeModule === item.id;
                    return (
                        <button
                            key={item.id}
                            onClick={() => setActiveModule(item.id)}
                            title={!isOpen ? item.label : ''}
                            className={`w-full flex items-center rounded-xl transition-all duration-300 group ${isActive
                                ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/20 scale-[1.02]'
                                : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                                } ${isOpen ? 'p-3.5 justify-between' : 'p-3 justify-center'}`}
                        >
                            <div className="flex items-center gap-3">
                                <Icon size={20} className={isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300 transition-colors'} />
                                {isOpen && <span className="text-sm font-semibold tracking-tight whitespace-nowrap overflow-hidden transition-all duration-300">{item.label}</span>}
                            </div>
                            {isOpen && isActive && <div className="w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_10px_white]" />}
                        </button>
                    );
                })}
            </nav>

            <div className={`p-6 border-t border-white/5 bg-slate-900/50 backdrop-blur-xl ${!isOpen ? 'flex flex-col items-center' : ''}`}>
                <button
                    onClick={onLogout}
                    title={!isOpen ? "Sign Out" : ""}
                    className={`flex items-center gap-3 rounded-xl text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-all duration-300 font-bold text-sm ${isOpen ? 'w-full p-3.5' : 'p-3'}`}
                >
                    <LogOut size={20} />
                    {isOpen && <span>Sign Out</span>}
                </button>
                {isOpen && (
                    <div className="mt-6 text-[10px] text-slate-600 font-mono tracking-widest text-center uppercase opacity-50">
                        Production v2.0.4
                    </div>
                )}
            </div>
        </div>
    );
};

export default Sidebar;
