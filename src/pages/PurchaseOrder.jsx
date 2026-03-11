import React, { useState, useMemo } from 'react';
import {
    Plus, Trash2, Download, Search, Package,
    User, Calendar, FileText, ChevronRight,
    Printer, Filter, AlertCircle, CheckCircle2,
    ShoppingCart, ArrowLeft, MoreVertical
} from 'lucide-react';
import { generatePOPDF } from '../services/pdfService';

const PurchaseOrder = ({ items, vendors, companyProfile, purchaseOrders, onSavePurchaseOrders, onStockIn }) => {
    const [view, setView] = useState('list'); // 'list' or 'create'
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('All');

    // Create PO Form State
    const [selectedVendor, setSelectedVendor] = useState(null);
    const [orderId, setOrderId] = useState('');
    const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
    const [poItems, setPoItems] = useState([]);
    const [taxPercent, setTaxPercent] = useState('18');
    const [discountPercent, setDiscountPercent] = useState('0');
    const [shipping, setShipping] = useState('0');
    const [notes, setNotes] = useState('');

    // Item Search in Create Form
    const [itemSearch, setItemSearch] = useState('');
    const filteredGlobalItems = items.filter(i =>
        (i.name || '').toLowerCase().includes(itemSearch.toLowerCase()) ||
        (i.partNumber || '').toLowerCase().includes(itemSearch.toLowerCase())
    ).slice(0, 5);

    // Calculations
    const subtotal = useMemo(() => poItems.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.price)), 0), [poItems]);
    const taxAmount = (subtotal * Number(taxPercent)) / 100;
    const discountAmount = (subtotal * Number(discountPercent)) / 100;
    const total = subtotal + taxAmount - discountAmount + Number(shipping);

    const handleAddItem = (item) => {
        const existing = poItems.find(pi => pi.itemId === item.id);
        if (existing) {
            setPoItems(poItems.map(pi => pi.itemId === item.id ? { ...pi, quantity: pi.quantity + 1 } : pi));
        } else {
            setPoItems([...poItems, {
                id: Date.now() + Math.random(),
                itemId: item.id,
                name: item.name || item.Name,
                partNumber: item.partNumber || item['Part Number'],
                quantity: 1,
                unit: item.unit || 'pcs',
                price: item.price || 0
            }]);
        }
        setItemSearch('');
    };

    const handleAddManualItem = () => {
        setPoItems([...poItems, {
            id: Date.now() + Math.random(),
            itemId: null,
            name: 'New Custom Item',
            partNumber: 'N/A',
            quantity: 1,
            unit: 'pcs',
            price: 0
        }]);
    };

    const handleRemoveItem = (id) => {
        setPoItems(poItems.filter(i => i.id !== id));
    };

    const handleUpdateItem = (id, field, value) => {
        setPoItems(poItems.map(i => i.id === id ? { ...i, [field]: value } : i));
    };

    const handleCreatePO = () => {
        if (!selectedVendor) {
            alert('Please select a vendor');
            return;
        }
        if (poItems.length === 0) {
            alert('Please add at least one item');
            return;
        }

        const newPO = {
            id: Date.now(),
            orderId,
            date: orderDate,
            vendorId: selectedVendor.id,
            vendorName: selectedVendor.name,
            items: poItems.map(item => ({
                ...item,
                quantity: Number(item.quantity),
                price: Number(item.price)
            })),
            subtotal,
            taxPercent: Number(taxPercent),
            taxAmount,
            discountPercent: Number(discountPercent),
            discountAmount,
            shipping: Number(shipping),
            total,
            status: 'Issued',
            notes
        };

        onSavePurchaseOrders([...purchaseOrders, newPO]);
        setView('list');
        resetForm();
    };

    const resetForm = () => {
        setSelectedVendor(null);
        setPoItems([]);
        setNotes('');
        setOrderId(`PO-${new Date().getFullYear()}-${(purchaseOrders.length + 1).toString().padStart(3, '0')}`);
    };

    // Auto-generate PO ID when entering create view
    React.useEffect(() => {
        if (view === 'create') {
            setOrderId(`PO-${new Date().getFullYear()}-${(purchaseOrders.length + 1).toString().padStart(3, '0')}`);
        }
    }, [view, purchaseOrders.length]);

    const handleDownloadPDF = (po) => {
        const vendor = vendors.find(v => v.id === po.vendorId) || { name: po.vendorName };
        generatePOPDF(po, vendor, companyProfile);
    };

    const handleMarkReceived = (po) => {
        if (window.confirm('Mark this PO as Received and update inventory?')) {
            // Update items quantity in inventory
            po.items.forEach(item => {
                if (item.itemId) {
                    onStockIn(item.itemId, item.quantity);
                }
            });

            // Update PO status
            const updatedOrders = purchaseOrders.map(o =>
                o.id === po.id ? { ...o, status: 'Completed' } : o
            );
            onSavePurchaseOrders(updatedOrders);
        }
    };

    const filteredPOs = purchaseOrders.filter(po => {
        const matchesSearch = po.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
            po.vendorName.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = filterStatus === 'All' || po.status === filterStatus;
        return matchesSearch && matchesStatus;
    });

    if (view === 'create') {
        return (
            <div className="p-8 bg-slate-50 min-h-screen">
                <button onClick={() => setView('list')} className="mb-6 flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors font-bold text-sm">
                    <ArrowLeft size={16} /> BACK TO ORDERS
                </button>

                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column: Form Details */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Header Section */}
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                            <div className="flex justify-between items-start mb-8">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-800 tracking-tighter">NEW PURCHASE ORDER</h2>
                                    <p className="text-slate-400 text-sm">Fill in details to generate a professional PO.</p>
                                </div>
                                <div className="text-right">
                                    <input
                                        type="text"
                                        className="text-right font-black text-blue-600 outline-none hover:bg-slate-50 p-1 rounded transition-colors"
                                        value={orderId}
                                        onChange={e => setOrderId(e.target.value)}
                                    />
                                    <p className="text-[10px] text-slate-400 font-bold uppercase">ORDER ID</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-6 pb-6 border-b border-slate-50">
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Select Vendor</label>
                                    <select
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                                        onChange={e => setSelectedVendor(vendors.find(v => v.id == e.target.value))}
                                        value={selectedVendor?.id || ''}
                                    >
                                        <option value="">Choose a vendor...</option>
                                        {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                                    </select>
                                    {selectedVendor && (
                                        <div className="mt-2 text-xs text-slate-400 p-3 bg-slate-50 rounded-lg">
                                            <p className="font-bold text-slate-600">{selectedVendor.address}</p>
                                            <p>{selectedVendor.phone} | {selectedVendor.email}</p>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Order Date</label>
                                    <input
                                        type="date"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                                        value={orderDate}
                                        onChange={e => setOrderDate(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Item Adder */}
                            <div className="mt-8">
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-4">Add Items to Order</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                                        <Search size={18} />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search by name or part number..."
                                        className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                        value={itemSearch}
                                        onChange={e => setItemSearch(e.target.value)}
                                    />
                                    {itemSearch && (
                                        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden">
                                            {filteredGlobalItems.length > 0 ? (
                                                filteredGlobalItems.map(item => (
                                                    <button
                                                        key={item.id}
                                                        onClick={() => handleAddItem(item)}
                                                        className="w-full p-4 flex items-center justify-between hover:bg-slate-50 border-b last:border-0 transition-colors"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Package size={16} /></div>
                                                            <div className="text-left">
                                                                <p className="font-bold text-slate-700 text-sm">{item.name || item.Name}</p>
                                                                <p className="text-[10px] text-slate-400 uppercase font-bold">{item.partNumber || item['Part Number']}</p>
                                                            </div>
                                                        </div>
                                                        <Plus size={16} className="text-blue-500" />
                                                    </button>
                                                ))
                                            ) : (
                                                <div className="p-4 text-center text-slate-400 text-sm italic">No items found.</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <div className="flex justify-end mt-4">
                                    <button onClick={handleAddManualItem} className="text-blue-600 text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-all">
                                        <Plus size={14} /> Add Custom Item
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Items Table Section */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                            <div className="p-4 bg-slate-50 border-b flex items-center justify-between">
                                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                                    <ShoppingCart size={14} /> Order Items ({poItems.length})
                                </h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-white border-b">
                                        <tr>
                                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase">Item Description</th>
                                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase text-center w-24">Qty</th>
                                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase text-center w-24">Unit</th>
                                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase text-right w-32">Price</th>
                                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase text-right w-32">Total</th>
                                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase text-right w-16"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {poItems.length === 0 ? (
                                            <tr>
                                                <td colSpan="6" className="p-12 text-center text-slate-400 italic">No items added to the order yet.</td>
                                            </tr>
                                        ) : (
                                            poItems.map((item) => (
                                                <tr key={item.id} className="border-b last:border-0 group hover:bg-slate-50 transition-colors">
                                                    <td className="p-4">
                                                        <input
                                                            className="w-full bg-transparent font-bold text-slate-700 outline-none"
                                                            value={item.name}
                                                            onChange={e => handleUpdateItem(item.id, 'name', e.target.value)}
                                                        />
                                                        <p className="text-[9px] font-mono text-slate-400 uppercase mt-1">{item.partNumber}</p>
                                                    </td>
                                                    <td className="p-4">
                                                        <input
                                                            type="text"
                                                            inputMode="decimal"
                                                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-center font-bold outline-none focus:ring-2 focus:ring-blue-500"
                                                            value={item.quantity}
                                                            onChange={e => {
                                                                const val = e.target.value;
                                                                if (val === '' || /^\d*\.?\d*$/.test(val)) {
                                                                    handleUpdateItem(item.id, 'quantity', val);
                                                                }
                                                            }}
                                                        />
                                                    </td>
                                                    <td className="p-4">
                                                        <input
                                                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-center text-xs font-bold outline-none"
                                                            value={item.unit}
                                                            onChange={e => handleUpdateItem(item.id, 'unit', e.target.value)}
                                                        />
                                                    </td>
                                                    <td className="p-4 text-right">
                                                        <div className="relative">
                                                            <div className="absolute left-1 top-1/2 -translate-y-1/2 text-slate-400 text-xs">$</div>
                                                            <input
                                                                type="text"
                                                                inputMode="decimal"
                                                                className="w-full pl-4 p-2 bg-white border border-slate-200 rounded-lg text-right font-bold outline-none focus:ring-2 focus:ring-blue-500"
                                                                value={item.price}
                                                                onChange={e => {
                                                                    const val = e.target.value;
                                                                    if (val === '' || /^\d*\.?\d*$/.test(val)) {
                                                                        handleUpdateItem(item.id, 'price', val);
                                                                    }
                                                                }}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="p-4 text-right font-black text-slate-800">
                                                        ${(item.quantity * item.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="p-2">
                                                        <button
                                                            onClick={() => handleRemoveItem(item.id)}
                                                            className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-3">Order Notes</label>
                            <textarea
                                placeholder="Terms, shipping instructions, or internal notes..."
                                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none h-24 resize-none"
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Right Column: Summary & Controls */}
                    <div className="space-y-6">
                        <div className="bg-white p-6 rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 sticky top-8">
                            <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 mb-6 flex items-center gap-2">
                                <FileText size={18} className="text-blue-600" /> Order Summary
                            </h3>

                            <div className="space-y-6">
                                <div className="space-y-3">
                                    <div className="flex justify-between text-sm text-slate-500">
                                        <span>Subtotal</span>
                                        <span className="font-bold text-slate-700">${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-2 flex-1">
                                            <span className="text-sm text-slate-500">Tax</span>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                className="w-12 p-1 bg-slate-100 rounded text-center text-xs font-bold outline-none"
                                                value={taxPercent}
                                                onChange={e => {
                                                    const val = e.target.value;
                                                    if (val === '' || /^\d*\.?\d*$/.test(val)) {
                                                        setTaxPercent(val);
                                                    }
                                                }}
                                            />
                                            <span className="text-xs font-bold text-slate-400">%</span>
                                        </div>
                                        <span className="text-sm font-bold text-slate-700">${taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-2 flex-1">
                                            <span className="text-sm text-slate-500">Discount</span>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                className="w-12 p-1 bg-slate-100 rounded text-center text-xs font-bold outline-none"
                                                value={discountPercent}
                                                onChange={e => {
                                                    const val = e.target.value;
                                                    if (val === '' || /^\d*\.?\d*$/.test(val)) {
                                                        setDiscountPercent(val);
                                                    }
                                                }}
                                            />
                                            <span className="text-xs font-bold text-slate-400">%</span>
                                        </div>
                                        <span className="text-sm font-bold text-rose-500">-${discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-4">
                                        <span className="text-sm text-slate-500">Shipping</span>
                                        <div className="relative flex-1 max-w-[100px]">
                                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">$</span>
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                className="w-full pl-4 p-1 bg-slate-100 rounded text-right text-xs font-bold outline-none"
                                                value={shipping}
                                                onChange={e => {
                                                    const val = e.target.value;
                                                    if (val === '' || /^\d*\.?\d*$/.test(val)) {
                                                        setShipping(val);
                                                    }
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-slate-100">
                                    <div className="flex justify-between items-center mb-8">
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Amount</p>
                                            <p className="text-3xl font-black text-slate-800 tracking-tighter">${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <button
                                            onClick={handleCreatePO}
                                            className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-sm tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 active:scale-95"
                                        >
                                            🚀 GENERATE ORDER
                                        </button>
                                        <button
                                            onClick={resetForm}
                                            className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-bold text-sm tracking-widest hover:bg-slate-200 transition-all active:scale-95"
                                        >
                                            DISCARD DRAFT
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-blue-600 p-6 rounded-2xl text-white shadow-xl shadow-blue-200">
                            <h4 className="flex items-center gap-2 font-black text-xs uppercase tracking-widest mb-3">
                                <AlertCircle size={16} /> Pro Tip
                            </h4>
                            <p className="text-xs text-blue-100 leading-relaxed font-medium">
                                Once you generate the order, you can download a professional PDF to send to your vendor.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-8 bg-slate-50 min-h-full">
            <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h2 className="text-3xl font-black text-slate-800 tracking-tighter uppercase">Purchase Orders</h2>
                    <p className="text-slate-400 font-medium">Manage procurement, vendor dispatches, and stock replenishment.</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative group">
                        <div className="absolute inset-y-0 left-3 flex items-center text-slate-400 group-focus-within:text-blue-500 transition-colors">
                            <Search size={18} />
                        </div>
                        <input
                            type="text"
                            placeholder="Find an order..."
                            className="pl-10 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-sm w-full md:w-64 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all shadow-sm"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={() => setView('create')}
                        className="px-6 py-3.5 bg-blue-600 text-white rounded-2xl font-black text-sm tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 flex items-center gap-2 active:scale-95"
                    >
                        <Plus size={20} /> NEW PO
                    </button>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                {[
                    { label: 'Total Orders', value: purchaseOrders.length, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
                    { label: 'Pending Goods', value: purchaseOrders.filter(o => o.status === 'Issued').length, icon: Calendar, color: 'text-amber-600', bg: 'bg-amber-50' },
                    { label: 'Fulfilled', value: purchaseOrders.filter(o => o.status === 'Completed').length, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                    { label: 'Procurement Value', value: '$' + purchaseOrders.reduce((s, o) => s + o.total, 0).toLocaleString(), icon: ShoppingCart, color: 'text-indigo-600', bg: 'bg-indigo-50' }
                ].map((stat, idx) => (
                    <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                            <stat.icon size={24} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
                            <h4 className="text-xl font-black text-slate-800 tracking-tighter">{stat.value}</h4>
                        </div>
                    </div>
                ))}
            </div>

            {/* Orders Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-6 border-b flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-2">
                        <Filter size={16} className="text-slate-400" />
                        <select
                            className="bg-transparent text-xs font-black uppercase text-slate-500 outline-none cursor-pointer tracking-widest"
                            value={filterStatus}
                            onChange={e => setFilterStatus(e.target.value)}
                        >
                            <option value="All">All Transactions</option>
                            <option value="Issued">Issued / Sent</option>
                            <option value="Completed">Received / Completed</option>
                        </select>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{filteredPOs.length} Records found</span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-white">
                            <tr className="border-b">
                                <th className="p-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Order Details</th>
                                <th className="p-5 text-[10px] font-black text-slate-400 uppercase tracking_widest">Vendor Info</th>
                                <th className="p-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Value</th>
                                <th className="p-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Status</th>
                                <th className="p-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredPOs.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="p-20 text-center flex flex-col items-center">
                                        <div className="p-4 bg-slate-50 rounded-full mb-4">
                                            <FileText size={48} className="text-slate-200" />
                                        </div>
                                        <p className="text-slate-400 font-bold">No purchase orders found matching your criteria.</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredPOs.map((po) => (
                                    <tr key={po.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <td className="p-5">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                                                    <FileText size={18} />
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-800 text-sm">{po.orderId}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold">{new Date(po.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-5">
                                            <p className="font-bold text-slate-700 text-sm">{po.vendorName}</p>
                                            <p className="text-[10px] text-slate-400 font-medium">Procurement ID: #{po.vendorId}</p>
                                        </td>
                                        <td className="p-5 text-right">
                                            <p className="font-black text-slate-800 text-sm">${po.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                                            <p className="text-[9px] text-slate-400 font-bold uppercase">{po.items.length} LINE ITEMS</p>
                                        </td>
                                        <td className="p-5 text-center">
                                            <span className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${po.status === 'Completed'
                                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                                : 'bg-amber-50 text-amber-600 border-amber-100'
                                                }`}>
                                                {po.status === 'Completed' ? 'RECEIVED' : 'IN TRANSIT'}
                                            </span>
                                        </td>
                                        <td className="p-5 text-right">
                                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {po.status === 'Issued' && (
                                                    <button
                                                        onClick={() => handleMarkReceived(po)}
                                                        className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                                                        title="Mark as Received"
                                                    >
                                                        <CheckCircle2 size={18} />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleDownloadPDF(po)}
                                                    className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                                    title="Download PDF"
                                                >
                                                    <Printer size={18} />
                                                </button>
                                                <button className="p-2.5 bg-slate-50 text-slate-400 rounded-xl hover:bg-slate-200 hover:text-slate-600 transition-all shadow-sm">
                                                    <ChevronRight size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PurchaseOrder;
