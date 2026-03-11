import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Factory, ArrowRight, Package, MapPin, Plus, MessageCircle, ArrowUpRight, Search, BarChart3, Boxes, History } from 'lucide-react';

const Warehouse = ({ items, warehouseItems, units, onTransfer, onAddUnit, headers, onUpdateShipment, courierApiKey, activeTransferItem, setActiveTransferItem }) => {
    // Dynamic key identification
    const findKey = (keywords) => (headers || []).find(h => keywords.some(k => h.toLowerCase().includes(k))) || (headers?.[0] || 'name');
    const nameKey = findKey(['name', 'desc', 'item', 'title']);
    const pnKey = findKey(['part', 'pn', 'sku', 'code']);
    const qtyKey = findKey(['qty', 'quantity', 'stock', 'count', 'balance']);

    const [viewMode, setViewMode] = useState('visibility'); // 'visibility' or 'transfer' or 'ledger'
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedWarehouseForDetail, setSelectedWarehouseForDetail] = useState(null);

    // Transfer State
    const [newUnitName, setNewUnitName] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [quantity, setQuantity] = useState('');
    const [selectedSource, setSelectedSource] = useState('Main');
    const [targetLocation, setTargetLocation] = useState('');
    const [reference, setReference] = useState('');
    const [trackingId, setTrackingId] = useState('');
    const [courierCode, setCourierCode] = useState('dhl');
    const [whatsappPrompt, setWhatsappPrompt] = useState(null);
    const [trackingResults, setTrackingResults] = useState({});
    const [isTrackingLoading, setIsTrackingLoading] = useState(null);

    const qtyInputRef = useRef(null);

    // --- Stock Calculation Logic ---
    // Calculate current balance in each warehouse
    const globalStock = useMemo(() => {
        const stock = {}; // { 'Warehouse Name': { itemId: { qty: 0, item: {} } } }

        // Add Main Inventory as a "Warehouse" for overview
        stock['Main'] = {};
        items.forEach(item => {
            stock['Main'][item.id] = {
                qty: Number(item[qtyKey] || 0),
                item: item
            };
        });

        // Initialize other units
        units.forEach(unit => {
            stock[unit.name] = {};
        });

        // Process warehouseItems (transfers)
        // A 'Received' shipment means the target warehouse HAS the stock.
        // If it's used as a source in another transfer, it's deducted (already handled in App.jsx logic, but we need to reflect it here)
        warehouseItems.forEach(s => {
            if (s.status === 'Received') {
                const item = items.find(i => i.id === s.itemId);
                if (item) {
                    if (!stock[s.location]) stock[s.location] = {};
                    if (!stock[s.location][s.itemId]) stock[s.location][s.itemId] = { qty: 0, item };
                    stock[s.location][s.itemId].qty += Number(s.quantity);
                }
            }

            // Deduct from Source if source is NOT 'Main'
            // Because Main deduction happens in items list directly
            if (s.source !== 'Main' && stock[s.source]) {
                if (stock[s.source][s.itemId]) {
                    stock[s.source][s.itemId].qty -= Number(s.quantity);
                }
            }
        });

        return stock;
    }, [items, warehouseItems, units, qtyKey]);

    // Handle context transfer from inventory
    useEffect(() => {
        if (activeTransferItem) {
            const freshItem = items.find(i => i.id === activeTransferItem.id);
            if (freshItem) {
                setSelectedItem(freshItem);
                setSelectedSource('Main');
                setQuantity('');
                setViewMode('transfer');
                setTimeout(() => qtyInputRef.current?.focus(), 200);
            }
            setActiveTransferItem(null);
        }
    }, [activeTransferItem, items, setActiveTransferItem]);

    const handleTransferSubmit = (e) => {
        e.preventDefault();
        if (!selectedItem || !targetLocation || !quantity || Number(quantity) <= 0) return;

        const q = Number(quantity);
        if (selectedSource === targetLocation) {
            alert("Source and target units cannot be the same.");
            return;
        }

        // Validation based on source
        if (selectedSource === 'Main') {
            if (q > Number(selectedItem[qtyKey] || 0)) {
                alert(`Error: Insufficient stock in Main Inventory.`);
                return;
            }
        } else {
            const avail = (globalStock[selectedSource]?.[selectedItem.id]?.qty || 0);
            if (q > avail) {
                alert(`Error: Insufficient stock in ${selectedSource}. Available: ${avail}`);
                return;
            }
        }

        onTransfer(selectedItem.id, selectedSource, targetLocation, q, reference, trackingId, courierCode);

        setQuantity('');
        setSelectedItem(null);
        setReference('');
        setTrackingId('');
        setTargetLocation('');
        setViewMode('ledger');
    };

    const handleQuickAction = (shipmentId, action) => {
        onUpdateShipment(shipmentId, action);
    };

    const fetchTrackingStatus = async (shipment) => {
        if (!courierApiKey) { alert("Configure API Key in Settings."); return; }
        setIsTrackingLoading(shipment.id);
        try {
            const response = await fetch(`https://api.trackingmore.com/v3/trackings/get?tracking_numbers=${shipment.trackingId}&courier_code=${shipment.courierCode}`, {
                method: 'GET',
                headers: { 'Tracking-Api-Key': courierApiKey, 'Content-Type': 'application/json' }
            });
            const result = await response.json();
            if (result.code === 200 && result.data?.length > 0) {
                const info = result.data[0];
                setTrackingResults(prev => ({ ...prev, [shipment.id]: { status: info.delivery_status, lastEvent: info.last_event } }));
            }
        } catch (e) { console.error(e); } finally { setIsTrackingLoading(null); }
    };

    return (
        <div className="p-4 md:p-8 bg-slate-50 min-h-screen">
            {/* Header section with Stats */}
            <div className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <Boxes className="text-indigo-600 w-10 h-10" /> Global Inventory Command
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Real-time visibility across all production units & warehouses.</p>
                </div>

                <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-slate-200">
                    <button
                        onClick={() => setViewMode('visibility')}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${viewMode === 'visibility' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        <BarChart3 size={18} /> Overview
                    </button>
                    <button
                        onClick={() => setViewMode('transfer')}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${viewMode === 'transfer' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        <ArrowRight size={18} /> Transfer
                    </button>
                    <button
                        onClick={() => setViewMode('ledger')}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${viewMode === 'ledger' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        <History size={18} /> Ledger
                    </button>
                </div>
            </div>

            {/* --- VIEW: GLOBAL VISIBILITY --- */}
            {viewMode === 'visibility' && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Top Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
                            <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
                                <MapPin size={24} />
                            </div>
                            <div>
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Active Units</p>
                                <p className="text-2xl font-black text-slate-900">{units.length + 1}</p>
                            </div>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
                            <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
                                <Package size={24} />
                            </div>
                            <div>
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">In Transit</p>
                                <p className="text-2xl font-black text-slate-900">
                                    {warehouseItems.filter(i => i.status === 'In Transit').length} Shipments
                                </p>
                            </div>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4 bg-gradient-to-br from-white to-indigo-50/30">
                            <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                                <Factory size={24} />
                            </div>
                            <div>
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Total Valuation</p>
                                <p className="text-2xl font-black text-slate-900">
                                    ₹{items.reduce((acc, item) => acc + (Number(item[qtyKey] || 0) * Number(item.price || 0)), 0).toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Warehouse Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {Object.entries(globalStock).map(([whName, stockData]) => {
                            const totalQty = Object.values(stockData).reduce((sum, s) => sum + s.qty, 0);
                            const inTransitCount = warehouseItems.filter(s => s.location === whName && s.status === 'In Transit').length;
                            const uniqueItems = Object.keys(stockData).length;

                            return (
                                <div key={whName} className="group bg-white rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all overflow-hidden flex flex-col">
                                    <div className="p-6 border-b border-slate-50 bg-slate-50/50 group-hover:bg-indigo-50/30 transition-colors">
                                        <div className="flex justify-between items-start mb-4">
                                            <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${whName === 'Main' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                                {whName === 'Main' ? 'Primary Hub' : 'External Unit'}
                                            </div>
                                            {inTransitCount > 0 && <span className="bg-amber-400 text-white text-[10px] px-2 py-0.5 rounded-full font-black animate-pulse">{inTransitCount} INCOMING</span>}
                                        </div>
                                        <h3 className="text-2xl font-black text-slate-900 truncate flex items-center gap-2">
                                            {whName === 'Main' ? <Boxes size={20} className="text-indigo-600" /> : <MapPin size={20} className="text-slate-400" />}
                                            {whName}
                                        </h3>
                                        <div className="flex gap-4 mt-4">
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase">Components</p>
                                                <p className="text-lg font-black text-slate-700">{uniqueItems}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase">Total Items</p>
                                                <p className="text-lg font-black text-slate-700">{totalQty}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-4 flex-1">
                                        <div className="space-y-3 max-h-[300px] overflow-auto pr-2 custom-scrollbar">
                                            {Object.values(stockData).filter(s => s.qty > 0).length === 0 ? (
                                                <div className="py-10 text-center text-slate-300 italic text-sm">No stock currently held.</div>
                                            ) : (
                                                Object.values(stockData).filter(s => s.qty > 0).map((s, idx) => (
                                                    <div key={idx} className="flex justify-between items-center p-3 rounded-2xl border border-slate-100 bg-white hover:border-indigo-100 transition-all group/item">
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-sm font-black text-slate-800 truncate">{s.item[nameKey]}</p>
                                                            <p className="text-[10px] font-mono text-slate-400 truncate uppercase">{s.item[pnKey]}</p>
                                                        </div>
                                                        <div className="ml-4 flex items-center gap-3">
                                                            <span className="text-sm font-black text-indigo-600 tabular-nums">{s.qty}</span>
                                                            <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedItem(s.item);
                                                                    setSelectedSource(whName);
                                                                    setViewMode('transfer');
                                                                }}
                                                                className="p-2 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                                                title="Transfer from here"
                                                            >
                                                                <ArrowRight size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    <div className="p-6 bg-slate-50/30 border-t border-slate-50">
                                        <button
                                            onClick={() => { setSelectedSource(whName); setViewMode('transfer'); }}
                                            className="w-full py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all flex items-center justify-center gap-2 text-sm shadow-sm"
                                        >
                                            <Package size={16} /> Manage Shipments
                                        </button>
                                    </div>
                                </div>
                            );
                        })}

                        {/* Add New Unit Card */}
                        <div className="bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200 p-8 flex flex-col items-center justify-center text-center group hover:bg-indigo-50/40 hover:border-indigo-300 transition-all min-h-[400px]">
                            <div className="w-20 h-20 bg-white rounded-3xl shadow-lg shadow-indigo-100 flex items-center justify-center text-indigo-600 mb-6 group-hover:scale-110 transition-transform">
                                <Plus size={32} strokeWidth={3} />
                            </div>
                            <h3 className="text-xl font-black text-slate-900 mb-2">New Production Unit</h3>
                            <p className="text-sm text-slate-500 mb-8 px-6">Add an external factory or warehouse to your global visibility network.</p>

                            <form onSubmit={(e) => { e.preventDefault(); if (newUnitName.trim()) { onAddUnit({ name: newUnitName, phone: '' }); setNewUnitName(''); } }} className="w-full space-y-3">
                                <input
                                    type="text"
                                    placeholder="Unit Name (e.g. Unit 3)"
                                    className="w-full p-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-indigo-600 outline-none font-bold text-center"
                                    value={newUnitName}
                                    onChange={(e) => setNewUnitName(e.target.value)}
                                />
                                <button className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black hover:bg-slate-800 transition-all active:scale-95">Register Unit</button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* --- VIEW: TRANSFER FORM --- */}
            {viewMode === 'transfer' && (
                <div className="max-w-4xl mx-auto animate-in slide-in-from-right-8 fade-in duration-400">
                    <div className="bg-white p-8 md:p-12 rounded-[3.5rem] shadow-2xl shadow-indigo-200/40 border border-slate-100 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none transform rotate-12">
                            <ArrowUpRight size={240} strokeWidth={3} />
                        </div>

                        <div className="relative z-10">
                            <h3 className="text-3xl font-black text-slate-900 mb-10 flex items-center gap-4 italic tracking-tight uppercase">
                                <ArrowRight className="text-indigo-600 w-10 h-10" /> Secure Stock Movement
                            </h3>

                            <form onSubmit={handleTransferSubmit} className="space-y-10">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                    <div className="space-y-3">
                                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Dispatch Point</label>
                                        <select
                                            className="w-full p-5 bg-slate-100 border-none rounded-3xl font-black text-slate-800 focus:ring-4 focus:ring-indigo-100 outline-none transition-all appearance-none cursor-pointer"
                                            value={selectedSource}
                                            onChange={e => setSelectedSource(e.target.value)}
                                        >
                                            <option value="Main">Main Inventory Hub</option>
                                            {units.map((unit, idx) => <option key={idx} value={unit.name}>{unit.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Destination Target</label>
                                        <select
                                            className="w-full p-5 bg-slate-100 border-none rounded-3xl font-black text-slate-800 focus:ring-4 focus:ring-indigo-100 outline-none transition-all appearance-none cursor-pointer"
                                            value={targetLocation}
                                            onChange={e => setTargetLocation(e.target.value)}
                                            required
                                        >
                                            <option value="">-- Choose Target --</option>
                                            <option value="Main">Return to Main Hub</option>
                                            {units.map((unit, idx) => <option key={idx} value={unit.name}>{unit.name}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Select Component to Move</label>
                                    <select
                                        className="w-full p-5 bg-white border-2 border-slate-100 rounded-3xl font-bold text-lg text-slate-900 focus:border-indigo-600 outline-none transition-all"
                                        value={selectedItem ? selectedItem.id : ""}
                                        onChange={e => setSelectedItem(items.find(i => i.id === Number(e.target.value)))}
                                        required
                                    >
                                        <option value="">-- Search Item in Source --</option>
                                        {selectedSource === 'Main'
                                            ? items.map(i => <option key={i.id} value={i.id}>{i[nameKey]} (Available: {i[qtyKey]})</option>)
                                            : Object.values(globalStock[selectedSource] || {}).map(s => (
                                                <option key={s.item.id} value={s.item.id}>{s.item[nameKey]} (Held: {s.qty})</option>
                                            ))
                                        }
                                    </select>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                    <div className="space-y-3">
                                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Internal Ref / PO</label>
                                        <input
                                            type="text" placeholder="REF-00X"
                                            className="w-full p-5 border-2 border-slate-100 rounded-3xl font-mono text-slate-600 focus:border-indigo-600 outline-none transition-all"
                                            value={reference} onChange={e => setReference(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Transfer Quantity</label>
                                        <input
                                            ref={qtyInputRef}
                                            type="number" placeholder="0" min="1"
                                            className="w-full p-5 border-2 border-slate-100 rounded-3xl font-black text-2xl text-slate-900 focus:border-indigo-600 outline-none transition-all"
                                            value={quantity} onChange={e => setQuantity(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-slate-100">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-10">
                                        <div className="space-y-3">
                                            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Logistics Provider</label>
                                            <select className="w-full p-5 bg-slate-50 border-none rounded-3xl font-bold text-slate-800 outline-none appearance-none" value={courierCode} onChange={e => setCourierCode(e.target.value)}>
                                                <option value="dhl">DHL Express</option>
                                                <option value="fedex">FedEx Corp</option>
                                                <option value="bluedart">Blue Dart</option>
                                                <option value="dtdc">DTDC</option>
                                            </select>
                                        </div>
                                        <div className="space-y-3">
                                            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Logistics AWB / Tracking</label>
                                            <input
                                                type="text" placeholder="Tracking Number"
                                                className="w-full p-5 border-2 border-slate-100 rounded-3xl font-mono text-slate-600 focus:border-indigo-600 outline-none transition-all"
                                                value={trackingId} onChange={e => setTrackingId(e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <button type="submit" className="w-full py-6 bg-indigo-600 text-white rounded-3xl font-black text-xl hover:bg-indigo-700 shadow-2xl shadow-indigo-100 transition-all flex items-center justify-center gap-4 active:scale-[0.98]">
                                        <Package size={24} /> AUTHORIZE & EXECUTE SHIPMENT
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* --- VIEW: LEDGER --- */}
            {viewMode === 'ledger' && (
                <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-400">
                    <div className="p-10 bg-slate-50 border-b border-slate-200">
                        <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Global Shipment Ledger</h3>
                        <p className="text-sm text-slate-500 font-medium">Audit trail for all cross-warehouse movements.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-white border-b border-slate-100">
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-left">Date / ID</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-left">Movement Path</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-left">Component</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Qty</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Status</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {warehouseItems.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="p-32 text-center text-slate-300">
                                            <Package size={80} className="mx-auto mb-6 opacity-10" />
                                            <p className="font-bold text-lg">No movements recorded yet.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    [...warehouseItems].reverse().map((entry, idx) => {
                                        const mainItem = items.find(i => i.id === entry.itemId) || {};
                                        return (
                                            <tr key={entry.id || idx} className="hover:bg-slate-50/80 transition-colors">
                                                <td className="p-6">
                                                    <p className="text-sm font-black text-slate-700">{new Date(entry.date).toLocaleDateString()}</p>
                                                    <p className="text-[10px] font-mono text-slate-400">ID: {entry.id}</p>
                                                </td>
                                                <td className="p-6">
                                                    <div className="flex items-center gap-3">
                                                        <span className="bg-slate-100 px-3 py-1 rounded-lg text-xs font-black text-slate-500">{entry.source}</span>
                                                        <ArrowRight size={14} className="text-indigo-400" />
                                                        <span className="bg-indigo-50 px-3 py-1 rounded-lg text-xs font-black text-indigo-700">{entry.location}</span>
                                                    </div>
                                                </td>
                                                <td className="p-6">
                                                    <p className="text-sm font-black text-slate-900">{mainItem[nameKey] || 'Deleted Item'}</p>
                                                    <p className="text-[10px] font-mono text-slate-400 uppercase">{mainItem[pnKey] || '-'}</p>
                                                </td>
                                                <td className="p-6 text-right font-black text-slate-900 tabular-nums">{entry.quantity}</td>
                                                <td className="p-6 text-center">
                                                    <span className={`inline-flex px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${entry.status === 'Received' ? 'bg-emerald-100 text-emerald-700' :
                                                            entry.status === 'Cancelled' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700 animate-pulse'
                                                        }`}>
                                                        {entry.status || 'IN TRANSIT'}
                                                    </span>
                                                </td>
                                                <td className="p-6">
                                                    <div className="flex gap-2 justify-center">
                                                        {entry.status === 'In Transit' && (
                                                            <button
                                                                onClick={() => handleQuickAction(entry.id, 'Received')}
                                                                className="bg-slate-900 text-white text-[10px] font-black px-5 py-2.5 rounded-2xl hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-200"
                                                            >
                                                                CONFIRM RECEIPT
                                                            </button>
                                                        )}
                                                        <button
                                                            className="p-2.5 text-slate-300 hover:text-emerald-500 hover:bg-emerald-50 rounded-2xl transition-all"
                                                            onClick={() => {
                                                                const link = `https://wa.me/?text=${encodeURIComponent(`EF-VMS SHIPMENT UPDATE\nItem: ${mainItem[nameKey]}\nQty: ${entry.quantity}\nFrom: ${entry.source} to ${entry.location}\nStatus: ${entry.status}`)}`;
                                                                window.open(link, '_blank');
                                                            }}
                                                        >
                                                            <MessageCircle size={20} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Warehouse;
