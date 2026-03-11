import React from 'react';
import { TrendingUp, Package, DollarSign, AlertTriangle, Truck, BarChart3, X, ArrowRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const StatCard = ({ title, value, icon: Icon, color, subtext }) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-4">
            <div>
                <p className="text-slate-500 text-sm font-medium mb-1">{title}</p>
                <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
            </div>
            <div className={`p-3 rounded-lg ${color}`}>
                <Icon size={24} className="text-white" />
            </div>
        </div>
        <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-500 text-xs">
                {subtext}
            </span>
        </div>
    </div>
);

const Dashboard = ({ items = [], history = [], warehouseStock = [], headers = [], onUpdateShipment, courierApiKey, trackingHistory = {}, onSaveTrackingCheck }) => {
    const [isTransitModalOpen, setIsTransitModalOpen] = React.useState(false);
    const [isTrackingLoading, setIsTrackingLoading] = React.useState(null);
    const [manualTrackingId, setManualTrackingId] = React.useState('');
    const [manualCourier, setManualCourier] = React.useState('dhl');

    // Simple courier tracking URL generator - No API needed!
    const getTrackingUrl = (trackingId, courierCode) => {
        const urls = {
            'dhl': `https://www.dhl.com/en/express/tracking.html?AWB=${trackingId}`,
            'fedex': `https://www.fedex.com/fedextrack/?trknbr=${trackingId}`,
            'ups': `https://www.ups.com/track?tracknum=${trackingId}`,
            'usps': `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingId}`,
            'aramex': `https://www.aramex.com/track/results?ShipmentNumber=${trackingId}`,
            'delhivery': `https://www.delhivery.com/track/package/${trackingId}`,
            'bluedart': `https://www.bluedart.com/tracking/${trackingId}`,
            'dtdc': `https://www.dtdc.in/tracking.asp?Ttype=awb&strCnno=${trackingId}`,
            'indiapost': `https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx?consignmentnumber=${trackingId}`,
            'ecom': `https://ecomexpress.in/tracking/?ecmawb=${trackingId}`,
        };
        return urls[courierCode] || `https://www.google.com/search?q=track+${trackingId}`;
    };

    const openTracking = (trackingId, courierCode, shipmentId) => {
        if (!trackingId) {
            alert("No tracking ID available for this shipment.");
            return;
        }

        // Save tracking check if shipmentId is provided
        if (shipmentId && onSaveTrackingCheck) {
            onSaveTrackingCheck(shipmentId, trackingId, courierCode, 'checked');
        }

        const url = getTrackingUrl(trackingId, courierCode || 'dhl');
        window.open(url, '_blank');
    };

    const handleManualTrack = () => {
        if (!manualTrackingId.trim()) {
            alert("Please enter a tracking number.");
            return;
        }
        openTracking(manualTrackingId.trim(), manualCourier);
    };


    // Dynamic key identification
    const findKey = (keywords) => headers.find(h => keywords.some(k => h.toLowerCase().includes(k))) || headers[0];
    const qtyKey = findKey(['qty', 'quantity', 'stock', 'count', 'balance']);
    const priceKey = findKey(['price', 'rate', 'cost', 'value']);
    const nameKey = findKey(['name', 'desc', 'item', 'title']);
    const pnKey = findKey(['part', 'pn', 'sku', 'code']);

    // 1. Calculate Core Stats
    const totalItems = items.length;
    const totalQuantity = items.reduce((acc, item) => acc + Number(item[qtyKey] || 0), 0);
    const stockValue = items.reduce((acc, item) => acc + (Number(item[priceKey] || 0) * Number(item[qtyKey] || 0)), 0);
    const lowStockItems = items.filter(item => Number(item[qtyKey] || 0) < 10).length;

    // 2. Calculate In-Transit (External) Stock (Only count 'In Transit' status)
    const inTransitShipments = (warehouseStock || []).filter(s => s.status === 'In Transit');
    const totalInTransit = inTransitShipments.reduce((acc, item) => acc + Number(item.quantity || 0), 0);

    // 3. Process History for Monthly Trends (Last 6 Months)
    const monthlyData = (history || []).reduce((acc, entry) => {
        const date = new Date(entry.date);
        const monthKey = date.toLocaleString('default', { month: 'short' });

        if (!acc[monthKey]) {
            acc[monthKey] = { name: monthKey, incoming: 0, outgoing: 0 };
        }

        if (entry.type === 'IN' || entry.type === 'IMPORT') {
            acc[monthKey].incoming += Number(entry.quantity || 0);
        } else if (entry.type === 'OUT') {
            acc[monthKey].outgoing += Number(entry.quantity || 0);
        }

        return acc;
    }, {});

    const chartData = Object.values(monthlyData).reverse().slice(0, 6);

    // 4. AI Smart Advisor Logic (Burn Rate & Prediction)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const burnRates = (history || [])
        .filter(entry => entry.type === 'OUT' && new Date(entry.date) > thirtyDaysAgo)
        .reduce((acc, entry) => {
            acc[entry.itemPartNumber] = (acc[entry.itemPartNumber] || 0) + Number(entry.quantity || 0);
            return acc;
        }, {});

    const predictions = items.map(item => {
        const pn = item[pnKey];
        const currentQty = Number(item[qtyKey] || 0);
        const monthlyOut = burnRates[pn] || 0;
        const dailyBurn = monthlyOut / 30;
        const daysLeft = dailyBurn > 0 ? Math.floor(currentQty / dailyBurn) : Infinity;

        return {
            name: item[nameKey],
            pn: pn,
            daysLeft,
            dailyBurn: dailyBurn.toFixed(1),
            status: daysLeft < 7 ? 'Critical' : daysLeft < 14 ? 'Warning' : 'Healthy'
        };
    }).filter(p => p.daysLeft !== Infinity).sort((a, b) => a.daysLeft - b.daysLeft);

    return (
        <div className="p-8 bg-slate-50 min-h-full relative transition-all">
            <div className="mb-8 flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Dashboard Overview</h2>
                    <p className="text-slate-500">Real-time inventory statistics and transit monitoring.</p>
                </div>
                <div className="text-right text-xs text-slate-400">
                    Last updated: {new Date().toLocaleTimeString()}
                </div>
            </div>

            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-10">
                <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-6 rounded-2xl shadow-xl shadow-blue-500/20 text-white">
                    <div className="flex justify-between items-start mb-4">
                        <p className="text-blue-100 text-xs font-bold uppercase tracking-wider">Total SKUs</p>
                        <Package size={20} className="text-blue-200" />
                    </div>
                    <h3 className="text-3xl font-black mb-1">{totalItems}</h3>
                    <p className="text-blue-200 text-[10px] font-medium">Distinct items registered</p>
                </div>

                <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 p-6 rounded-2xl shadow-xl shadow-indigo-500/20 text-white">
                    <div className="flex justify-between items-start mb-4">
                        <p className="text-indigo-100 text-xs font-bold uppercase tracking-wider">Global Stock</p>
                        <TrendingUp size={20} className="text-indigo-200" />
                    </div>
                    <h3 className="text-3xl font-black mb-1">{totalQuantity.toLocaleString()}</h3>
                    <p className="text-indigo-200 text-[10px] font-medium">Main warehouse volume</p>
                </div>

                <div
                    onClick={() => setIsTransitModalOpen(true)}
                    className="bg-gradient-to-br from-amber-500 to-amber-600 p-6 rounded-2xl shadow-xl shadow-amber-500/20 text-white cursor-pointer hover:scale-[1.03] transition-transform active:scale-95"
                >
                    <div className="flex justify-between items-start mb-4">
                        <p className="text-amber-100 text-xs font-bold uppercase tracking-wider">Flowing Stock</p>
                        <Truck size={20} className="text-amber-100" />
                    </div>
                    <h3 className="text-3xl font-black mb-1">{totalInTransit}</h3>
                    <p className="text-amber-100 text-[10px] font-medium">Click to track shipments</p>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-b-4 border-b-emerald-500">
                    <div className="flex justify-between items-start mb-4">
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Asset Value</p>
                        <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                            <DollarSign size={18} />
                        </div>
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 mb-1">${stockValue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</h3>
                    <p className="text-slate-400 text-[10px] font-medium">Estimated valuation</p>
                </div>

                <div className={`p-6 rounded-2xl shadow-xl transition-all ${lowStockItems > 0 ? 'bg-rose-600 shadow-rose-500/20 text-white animate-pulse' : 'bg-slate-100 text-slate-400'}`}>
                    <div className="flex justify-between items-start mb-4">
                        <p className={`text-xs font-bold uppercase tracking-wider ${lowStockItems > 0 ? 'text-rose-100' : 'text-slate-400'}`}>Alerts</p>
                        <AlertTriangle size={20} className={lowStockItems > 0 ? 'text-rose-100' : 'text-slate-300'} />
                    </div>
                    <h3 className="text-3xl font-black mb-1">{lowStockItems}</h3>
                    <p className={`text-[10px] font-medium ${lowStockItems > 0 ? 'text-rose-200' : 'text-slate-400'}`}>Critical stock points</p>
                </div>
            </div>

            {/* Delay Alert Banner */}
            {(() => {
                const delayedShipments = inTransitShipments.filter(s => {
                    const tracking = trackingHistory[s.id];
                    return tracking && tracking.delayStatus === 'delayed';
                });

                if (delayedShipments.length === 0) return null;

                return (
                    <div className="mb-6 bg-gradient-to-r from-red-600 to-rose-600 rounded-2xl shadow-xl shadow-red-500/20 p-6 text-white animate-in fade-in slide-in-from-top-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white/20 rounded-xl">
                                    <AlertTriangle size={28} className="text-white" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black uppercase tracking-wide">⚠️ Shipment Delay Alert</h3>
                                    <p className="text-red-100 text-sm mt-1">
                                        {delayedShipments.length} {delayedShipments.length === 1 ? 'shipment has' : 'shipments have'} been in transit for 7+ days
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsTransitModalOpen(true)}
                                className="px-6 py-3 bg-white text-red-600 rounded-xl font-black text-sm hover:bg-red-50 transition-all shadow-lg"
                            >
                                VIEW DETAILS
                            </button>
                        </div>
                    </div>
                );
            })()}

            {/* Charts & AI Row */}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                {/* Monthly Trend Chart */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 lg:col-span-2 h-[410px]">
                    <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                        <BarChart3 size={20} className="text-blue-600" /> Monthly Inventory Flow
                    </h3>
                    <div className="h-[310px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Legend />
                                <Bar dataKey="incoming" fill="#10b981" name="Stock In" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="outgoing" fill="#f43f5e" name="Stock Out" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* AI Smart Advisor */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-[410px] flex flex-col relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <TrendingUp size={120} className="text-blue-600" />
                    </div>

                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-blue-600 shadow-lg shadow-blue-200 text-white rounded-xl">
                                <TrendingUp size={20} />
                            </div>
                            <div>
                                <h3 className="text-lg font-black text-slate-800 tracking-tight">AI Smart Advisor</h3>
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Predictive Intelligence</p>
                                </div>
                            </div>
                        </div>
                        <span className="bg-slate-100 text-slate-500 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">Beta</span>
                    </div>

                    <div className="flex-1 overflow-auto space-y-3 pr-1 custom-scrollbar">
                        {predictions.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center p-8">
                                <AlertTriangle size={32} className="mb-2 opacity-20" />
                                <p className="text-xs font-bold uppercase tracking-wider">Insufficient Data</p>
                                <p className="text-[10px]">Record more dispatches to enable predictive AI insights.</p>
                            </div>
                        ) : (
                            predictions.slice(0, 8).map((p, idx) => (
                                <div key={idx} className="p-3 bg-slate-50 border border-slate-100 rounded-xl hover:border-blue-100 transition-all">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h4 className="font-black text-slate-800 text-xs truncate max-w-[140px]">{p.name}</h4>
                                            <p className="text-[9px] font-mono text-slate-500">{p.pn}</p>
                                        </div>
                                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter ${p.status === 'Critical' ? 'bg-rose-100 text-rose-600 animate-pulse' :
                                            p.status === 'Warning' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
                                            }`}>
                                            {p.status}
                                        </span>
                                    </div>
                                    <div className="flex items-end justify-between">
                                        <div className="flex gap-4">
                                            <div>
                                                <p className="text-[8px] text-slate-400 font-bold uppercase">Run Rate</p>
                                                <p className="text-xs font-black text-slate-700">{p.dailyBurn} <span className="text-[8px] font-normal">pts/day</span></p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">Est. Depletion</p>
                                            <p className={`text-sm font-black ${p.status === 'Critical' ? 'text-rose-600' : 'text-slate-900'}`}>
                                                {p.daysLeft} <span className="text-[10px] font-medium">Days</span>
                                            </p>
                                        </div>
                                    </div>
                                    {/* Progress Bar for Depletion */}
                                    <div className="mt-2 h-1 bg-slate-200 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full transition-all duration-1000 ${p.status === 'Critical' ? 'bg-rose-500' : p.status === 'Warning' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                            style={{ width: `${Math.min(100, (p.daysLeft / 30) * 100)}%` }}
                                        ></div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <button className="mt-4 w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition-all">
                        Full Supply Insights <ArrowRight size={12} />
                    </button>
                </div>
            </div>

            {/* In-Transit Detail Modal / Courier Tracking Portal */}
            {isTransitModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-[100] p-4 text-slate-800 animate-in fade-in zoom-in-95 duration-200">
                    <div className="bg-slate-50 rounded-3xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden border border-white/20">
                        {/* Header */}
                        <div className="p-8 border-b bg-gradient-to-r from-slate-900 to-slate-800 text-white relative">
                            <div className="flex justify-between items-center relative z-10">
                                <div>
                                    <h2 className="text-2xl font-black flex items-center gap-3 tracking-tighter">
                                        <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-500/30">
                                            <Truck size={24} />
                                        </div>
                                        Global Transit Portal
                                    </h2>
                                    <p className="text-slate-400 text-sm mt-1">Real-time logistics monitoring & courier tracking API.</p>
                                </div>
                                <button
                                    onClick={() => setIsTransitModalOpen(false)}
                                    className="p-3 hover:bg-white/10 rounded-2xl transition-all"
                                >
                                    <X size={28} />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row p-6 gap-6">
                            {/* Left Side: Live Inventory Transit */}
                            <div className="flex-[1.5] bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
                                <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
                                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-500">Active Component Movements</h3>
                                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-[10px] font-black">
                                        {inTransitShipments.length} SHIPMENTS
                                    </span>
                                </div>
                                <div className="flex-1 overflow-auto">
                                    {inTransitShipments.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-slate-400 p-12 text-center">
                                            <Truck size={48} className="mb-4 opacity-5" />
                                            <p className="text-sm font-bold uppercase tracking-widest">No Active Flows</p>
                                            <p className="text-xs opacity-60 mt-1">Execute transfers in the Warehouse module to see them here.</p>
                                        </div>
                                    ) : (
                                        <table className="w-full text-left">
                                            <thead className="sticky top-0 bg-white shadow-sm">
                                                <tr className="border-b">
                                                    <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Shipment Info</th>
                                                    <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Quantity</th>
                                                    <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Delay Status</th>
                                                    <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Live Status</th>
                                                    <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {inTransitShipments.map((s) => {
                                                    const item = items.find(i => i.id === s.itemId) || {};
                                                    return (
                                                        <tr key={s.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                                                            <td className="p-4">
                                                                <p className="font-bold text-slate-800 text-sm">{item[nameKey] || 'Unknown'}</p>
                                                                <div className="flex items-center gap-1.5 mt-1">
                                                                    <span className="text-[9px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase">{s.source}</span>
                                                                    <ArrowRight size={10} className="text-slate-300" />
                                                                    <span className="text-[9px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase">{s.location}</span>
                                                                </div>
                                                            </td>
                                                            <td className="p-4 text-right">
                                                                <p className="font-black text-slate-700">{s.quantity}</p>
                                                                <p className="text-[8px] text-slate-400 font-bold uppercase">UNITS</p>
                                                            </td>
                                                            <td className="p-4 text-center">
                                                                {(() => {
                                                                    const tracking = trackingHistory[s.id];
                                                                    if (!tracking) return <span className="text-slate-300 text-[10px] italic">Not Tracked</span>;

                                                                    const statusIcon = tracking.delayStatus === 'delayed' ? '🔴' :
                                                                        tracking.delayStatus === 'at-risk' ? '🟡' : '🟢';
                                                                    const statusText = tracking.delayStatus === 'delayed' ? 'DELAYED' :
                                                                        tracking.delayStatus === 'at-risk' ? 'AT RISK' : 'ON TIME';
                                                                    const statusColor = tracking.delayStatus === 'delayed' ? 'bg-red-100 text-red-700 border-red-200' :
                                                                        tracking.delayStatus === 'at-risk' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                                                                            'bg-emerald-100 text-emerald-700 border-emerald-200';

                                                                    return (
                                                                        <div className="flex flex-col items-center gap-1">
                                                                            <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter border ${statusColor}`}>
                                                                                {statusIcon} {statusText}
                                                                            </span>
                                                                            <span className="text-[9px] text-slate-500 font-bold">
                                                                                {tracking.daysInTransit} {tracking.daysInTransit === 1 ? 'day' : 'days'} in transit
                                                                            </span>
                                                                        </div>
                                                                    );
                                                                })()}
                                                            </td>
                                                            <td className="p-4 text-center">
                                                                {s.trackingId ? (
                                                                    <button
                                                                        onClick={() => openTracking(s.trackingId, s.courierCode, s.id)}
                                                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase rounded-lg transition-all shadow-lg"
                                                                    >
                                                                        🔍 TRACK NOW
                                                                    </button>
                                                                ) : <span className="text-slate-300 text-[10px] italic">Local Move</span>}
                                                            </td>
                                                            <td className="p-4 text-right">
                                                                <button
                                                                    onClick={() => onUpdateShipment(s.id, 'Received')}
                                                                    className="px-3 py-1.5 bg-emerald-600 text-white text-[10px] font-black uppercase rounded-lg hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
                                                                >
                                                                    Receive
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </div>

                            {/* Right Side: Quick Tracking Tool */}
                            <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col">
                                <h3 className="text-sm font-black uppercase tracking-widest text-slate-500 mb-6 flex items-center gap-2">
                                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse" />
                                    Quick Track Any Shipment
                                </h3>

                                <div className="space-y-6">
                                    <div className="p-5 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl text-white shadow-xl">
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-blue-100 mb-3">Enter Tracking Number</label>
                                        <input
                                            type="text"
                                            value={manualTrackingId}
                                            onChange={(e) => setManualTrackingId(e.target.value)}
                                            onKeyPress={(e) => e.key === 'Enter' && handleManualTrack()}
                                            placeholder="e.g., 1234567890"
                                            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm font-mono focus:ring-2 focus:ring-white/50 outline-none transition-all placeholder:text-white/40 mb-3"
                                        />
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-blue-100 mb-2">Select Courier</label>
                                        <select
                                            value={manualCourier}
                                            onChange={(e) => setManualCourier(e.target.value)}
                                            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-white/50 outline-none transition-all mb-4"
                                        >
                                            <option value="dhl">DHL Express</option>
                                            <option value="fedex">FedEx</option>
                                            <option value="ups">UPS</option>
                                            <option value="usps">USPS</option>
                                            <option value="aramex">Aramex</option>
                                            <option value="delhivery">Delhivery</option>
                                            <option value="bluedart">Blue Dart</option>
                                            <option value="dtdc">DTDC</option>
                                            <option value="indiapost">India Post</option>
                                            <option value="ecom">Ecom Express</option>
                                        </select>
                                        <button
                                            onClick={handleManualTrack}
                                            className="w-full bg-white hover:bg-blue-50 text-blue-600 py-3 rounded-xl transition-all font-black text-sm shadow-lg"
                                        >
                                            🚀 TRACK SHIPMENT
                                        </button>
                                    </div>

                                    <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200">
                                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">How It Works</h4>
                                        <div className="space-y-3 text-[11px] text-slate-600">
                                            <div className="flex items-start gap-2">
                                                <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black text-[9px] mt-0.5">1</div>
                                                <p>Enter your tracking number from the courier</p>
                                            </div>
                                            <div className="flex items-start gap-2">
                                                <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black text-[9px] mt-0.5">2</div>
                                                <p>Select the courier service (DHL, FedEx, etc.)</p>
                                            </div>
                                            <div className="flex items-start gap-2">
                                                <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black text-[9px] mt-0.5">3</div>
                                                <p>Click "Track Shipment" to open the courier's tracking page</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="text-center">
                                        <p className="text-[9px] text-slate-400 italic leading-relaxed">
                                            ✨ No API keys required! Direct links to official courier websites for real-time tracking.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="px-8 py-5 border-t bg-white flex justify-end items-center gap-4">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mr-auto">System Operational • v2.0</span>
                            <button
                                onClick={() => setIsTransitModalOpen(false)}
                                className="px-8 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-black text-sm transition-all"
                            >
                                DISMISS
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
