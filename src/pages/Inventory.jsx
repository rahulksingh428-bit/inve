import React, { useState, useEffect, useRef } from 'react';
import { Plus, Search, Trash2, Edit2, Save, X, FileUp, Tags, ChevronUp, ChevronDown, ArrowUpDown, FileDown, RefreshCw, Settings, Layout, QrCode, Printer, Truck, AlertTriangle, ArrowRightCircle, Globe, Grid2X2 } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

const Inventory = ({ items, onAddItem, onUpdateItem, onDeleteItem, onImport, onExport, onClearAll, onAddHeader, onDeleteHeader, categories, setCategories, measureUnits = [], headers, warehouseStock, setActiveModule, setActiveTransferItem }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);
    const [qrItem, setQrItem] = useState(null);


    const renderStockBreakdown = (item) => {
        const qtyHeader = headers.find(h => h.toLowerCase().includes('qty') || h.toLowerCase().includes('quantity')) || 'Quantity';
        const mainQty = Number(item[qtyHeader] || 0);

        const inTransitQty = (warehouseStock || [])
            .filter(s => s.itemId === item.id && s.status === 'In Transit')
            .reduce((acc, s) => acc + s.quantity, 0);

        const fieldQty = (warehouseStock || [])
            .filter(s => s.itemId === item.id && s.status === 'Received' && s.location !== 'Main')
            .reduce((acc, s) => acc + s.quantity, 0);

        return (
            <div className="flex flex-col items-end">
                <div className="flex items-baseline gap-1">
                    <span className="text-slate-900 font-black text-base">{mainQty}</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Main</span>
                </div>
                {(inTransitQty > 0 || fieldQty > 0) && (
                    <div className="flex items-center gap-1.5 text-[9px] font-black tracking-tighter mt-1">
                        {inTransitQty > 0 && (
                            <div className="flex items-center gap-0.5 text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100" title={`${inTransitQty} units moving between units`}>
                                <div className="w-1 h-1 bg-indigo-500 rounded-full animate-pulse" /> {inTransitQty} MOVING
                            </div>
                        )}
                        {fieldQty > 0 && (
                            <div className="flex items-center gap-0.5 text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100" title={`${fieldQty} units active in field units`}>
                                <Globe size={8} /> {fieldQty} FIELD
                            </div>
                        )}
                    </div>
                )}
                {mainQty < 5 && fieldQty > 10 && (
                    <div className="flex items-center gap-1 text-[8px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full mt-1 border border-amber-100 animate-pulse">
                        <AlertTriangle size={8} /> REPLENISH FROM FIELD
                    </div>
                )}
            </div>
        );
    };

    const renderStatusBadge = (item) => {
        const qtyHeader = headers.find(h => h.toLowerCase().includes('qty') || h.toLowerCase().includes('quantity'));
        const quantity = Number(item[qtyHeader] || 0);
        const isInTransit = (warehouseStock || []).some(s => s.itemId === item.id && s.status === 'In Transit');

        // Manual Staging takes priority
        if (item.status === 'Pending') {
            return <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-full text-xs font-bold shadow-sm border border-slate-200">Pending</span>;
        }
        if (item.status === 'QA Passed') {
            return <span className="px-2 py-1 bg-cyan-100 text-cyan-700 rounded-full text-xs font-bold shadow-sm border border-cyan-200">QA Passed</span>;
        }
        if (item.status === 'Rejected') {
            return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold shadow-sm border border-red-200">Rejected</span>;
        }

        // Automated alerts for Verified items
        if (isInTransit) {
            return <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-bold shadow-sm border border-indigo-200 flex items-center gap-1"><Truck size={12} /> In Transit</span>;
        }
        if (quantity === 0) {
            const fieldQty = (warehouseStock || []).filter(s => s.itemId === item.id && s.status === 'Received' && s.location !== 'Main').reduce((acc, s) => acc + s.quantity, 0);
            if (fieldQty > 0) return <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold shadow-sm border border-blue-200">Field Available</span>;
            return <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold shadow-sm border border-orange-200">Out of Stock</span>;
        }
        if (quantity < 10) {
            return <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold shadow-sm border border-amber-200 uppercase tracking-tighter">Low Main Stock</span>;
        }

        return <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold shadow-sm border border-emerald-200">Verified</span>;
    };
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [editingItem, setEditingItem] = useState(null);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: headers[0] || 'name', direction: 'asc' });
    const fileInputRef = useRef(null);

    // Form State (All as strings to avoid input jumping)
    const [formData, setFormData] = useState(() => {
        const initial = {};
        headers.forEach(h => initial[h] = '');
        return initial;
    });

    // Keyboard Shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            // Do not trigger shortcuts if user is typing in any input field
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            // Ctrl/Cmd + I: Import
            if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
                e.preventDefault();
                fileInputRef.current?.click();
            }
            // Ctrl/Cmd + N: New Item
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                handleOpenModal();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const resetForm = () => {
        const emptyData = {};
        headers.forEach(h => emptyData[h] = '');
        setFormData(emptyData);
        setEditingItem(null);
    };

    const handleOpenModal = (item = null) => {
        if (item) {
            setEditingItem(item);
            // Ensure all values are strings for the form
            const stringified = { ...item };
            Object.keys(stringified).forEach(k => {
                if (typeof stringified[k] === 'number') stringified[k] = String(stringified[k]);
            });
            setFormData(stringified);
        } else {
            resetForm();
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        resetForm();
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Convert numeric fields back to Numbers for the API
        const submitData = { ...formData };
        headers.forEach(h => {
            const isNumeric = h.toLowerCase().includes('qty') || h.toLowerCase().includes('price') || h.toLowerCase().includes('rate');
            if (isNumeric && submitData[h]) {
                submitData[h] = Number(submitData[h]);
            }
        });

        if (editingItem) {
            onUpdateItem({ ...submitData, id: editingItem.id });
        } else {
            onAddItem({ ...submitData, id: Date.now() });
        }
        handleCloseModal();
    };

    const handleFileImport = (e) => {
        const file = e.target.files[0];
        if (file) {
            onImport(file);
            e.target.value = ''; // Reset input
        }
    };

    const requestSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const getSortIcon = (key) => {
        if (sortConfig.key !== key) return <ArrowUpDown size={14} className="text-slate-300" />;
        return sortConfig.direction === 'asc' ? <ChevronUp size={14} className="text-blue-600" /> : <ChevronDown size={14} className="text-blue-600" />;
    };

    const getCategoryKey = () => {
        return headers.find(h => h.toLowerCase().includes('category')) || null;
    };

    const filteredItems = items
        .filter(item => {
            const matchesSearch = headers.some(header =>
                String(item[header] || '').toLowerCase().includes(searchTerm.toLowerCase())
            );

            const categoryKey = getCategoryKey();
            const matchesCategory = !categoryKey || categoryFilter === '' || item[categoryKey] === categoryFilter;

            return matchesSearch && matchesCategory;
        })
        .sort((a, b) => {
            const currentSortingKey = sortConfig.key || headers[0];
            if (!currentSortingKey) return 0;

            const aValue = a[currentSortingKey] || '';
            const bValue = b[currentSortingKey] || '';

            if (aValue < bValue) {
                return sortConfig.direction === 'asc' ? -1 : 1;
            }
            if (aValue > bValue) {
                return sortConfig.direction === 'asc' ? 1 : -1;
            }
            return 0;
        });

    return (
        <div className="p-8 bg-slate-50 h-full flex flex-col">
            <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 mb-8">
                <div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Inventory Engine</h2>
                    <p className="text-slate-500 font-medium">Control and monitor your asset ecosystem.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileImport}
                        accept=".xlsx, .xls, .csv"
                        className="hidden"
                    />
                    <button
                        onClick={onClearAll}
                        className="bg-white hover:bg-rose-50 text-rose-600 px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all border border-slate-200 shadow-sm active:scale-95"
                        title="Clear all inventory and headers"
                    >
                        <RefreshCw size={20} />
                        <span className="font-bold text-sm">Reset</span>
                    </button>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
                        title="Import Excel (Ctrl+I)"
                    >
                        <FileUp size={20} />
                        <span className="font-bold text-sm">Bulk Import</span>
                    </button>

                    <button
                        onClick={onExport}
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all border border-blue-100 active:scale-95"
                        title="Export Current Inventory"
                    >
                        <FileDown size={20} />
                        <span className="font-bold text-sm">Export</span>
                    </button>
                    <button
                        onClick={() => setIsColumnModalOpen(true)}
                        className="bg-slate-800 hover:bg-slate-900 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-lg active:scale-95"
                        title="Manage Table Columns"
                    >
                        <Settings size={20} />
                        <span className="font-bold text-sm">Columns</span>
                    </button>
                    <button
                        onClick={() => handleOpenModal()}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-blue-600/20 active:scale-95"
                        title="Add Item (Ctrl+N)"
                    >
                        <Plus size={20} />
                        <span className="font-bold text-sm">Add Strategic Item</span>
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                {/* Toolbar */}
                <div className="p-4 border-b border-slate-200 flex items-center gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search by Name, Part Number, or User..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                    <div>
                        <select
                            className="p-2 border border-slate-300 rounded-lg text-sm focus:ring-blue-500 outline-none"
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                        >
                            <option value="">All Categories</option>
                            {categories.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                    <div className="text-sm text-slate-400 hidden lg:block">
                        <span className="bg-slate-100 border border-slate-200 px-2 py-1 rounded text-xs mr-2">Ctrl + N</span> New Item
                        <span className="bg-slate-100 border border-slate-200 px-2 py-1 rounded text-xs ml-4 mr-2">Ctrl + I</span> Import
                    </div>
                </div>

                {/* Table */}
                <div className="flex-1 overflow-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 sticky top-0 z-10">
                            <tr>
                                {headers.map(header => (
                                    <th
                                        key={header}
                                        className="p-4 font-semibold text-slate-600 border-b border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors"
                                        onClick={() => requestSort(header)}
                                    >
                                        <div className="flex items-center gap-1">
                                            {header} {getSortIcon(header)}
                                        </div>
                                    </th>
                                ))}
                                <th className="p-4 font-semibold text-slate-600 border-b border-slate-200 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredItems.length === 0 ? (
                                <tr>
                                    <td colSpan={headers.length + 1} className="p-12 text-center text-slate-400">
                                        No items found. Add some inventory to get started.
                                    </td>
                                </tr>
                            ) : (
                                filteredItems.map((item) => (
                                    <tr key={item.id} className="hover:bg-blue-50/30 border-b border-slate-100 last:border-0 transition-all group">
                                        {headers.map(header => {
                                            const val = item[header];
                                            const isPartNumber = header.toLowerCase().includes('part') || header.toLowerCase() === 'pn' || header.toLowerCase() === 'sku';
                                            const isPrice = header.toLowerCase().includes('price') || header.toLowerCase().includes('rate');
                                            const isQty = header.toLowerCase().includes('qty') || header.toLowerCase().includes('quantity');
                                            const isStatus = header.toLowerCase() === 'status';

                                            let className = "p-5 text-slate-600 font-medium whitespace-nowrap";
                                            if (isPartNumber) className = "p-5 font-mono text-xs text-blue-600 bg-blue-50/50 uppercase tracking-wider";
                                            if (isPrice || isQty) className = "p-5 text-right text-slate-900 font-black";

                                            return (
                                                <td key={header} className={className}>
                                                    {isStatus ? renderStatusBadge(item) : (isQty ? renderStockBreakdown(item) : (isPrice && !isNaN(val) ? `$${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2 })}` : val))}
                                                </td>
                                            );
                                        })}
                                        <td className="p-5 flex justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => {
                                                    setActiveTransferItem(item);
                                                    setActiveModule('warehouse');
                                                }}
                                                className="p-2 text-indigo-500 hover:bg-indigo-50 rounded-lg transition-all"
                                                title="Quick Transfer to Unit"
                                            >
                                                <Truck size={20} />
                                            </button>
                                            <button
                                                onClick={() => setQrItem(item)}
                                                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                                title="Generate Asset Label"
                                            >
                                                <Printer size={18} />
                                            </button>
                                            <button
                                                onClick={() => handleOpenModal(item)}
                                                className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-all active:scale-90"
                                                title="Edit Instance"
                                            >
                                                <Edit2 size={18} />
                                            </button>
                                            <button
                                                onClick={() => onDeleteItem(item.id)}
                                                className="p-2 text-rose-500 hover:bg-rose-100 rounded-lg transition-all active:scale-90"
                                                title="Hard Delete"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
                            <h3 className="text-xl font-bold text-slate-800">
                                {editingItem ? 'Edit Item' : 'Add New Item'}
                            </h3>
                            <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                {headers.length === 0 ? (
                                    <div className="col-span-2 py-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-lg">
                                        <p className="text-slate-500 mb-2">No columns defined.</p>
                                        <button
                                            type="button"
                                            onClick={onClearAll}
                                            className="text-blue-600 font-bold hover:underline"
                                        >
                                            Reset to Default Columns
                                        </button>
                                    </div>
                                ) : (
                                    headers.map(header => {
                                        const isPrice = header.toLowerCase().includes('price') || header.toLowerCase().includes('rate');
                                        const isQty = header.toLowerCase().includes('qty') || header.toLowerCase().includes('quantity');
                                        const isCategory = header.toLowerCase().includes('category');
                                        const isUnit = header.toLowerCase().includes('unit') || header.toLowerCase() === 'uom';
                                        const isStatus = header.toLowerCase() === 'status';

                                        if (isStatus) return null;

                                        return (
                                            <div key={header} className={(isCategory || isUnit) ? 'col-span-1' : ''}>
                                                <label className="block text-sm font-medium text-slate-700 mb-1">{header}</label>
                                                {isCategory ? (
                                                    <select
                                                        className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                                                        value={formData[header] || ''}
                                                        onChange={e => setFormData({ ...formData, [header]: e.target.value })}
                                                    >
                                                        <option value="">Select Category</option>
                                                        {categories.map(cat => (
                                                            <option key={cat} value={cat}>{cat}</option>
                                                        ))}
                                                    </select>
                                                ) : isUnit ? (
                                                    <select
                                                        className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                                                        value={formData[header] || ''}
                                                        onChange={e => setFormData({ ...formData, [header]: e.target.value })}
                                                    >
                                                        <option value="">Select Unit</option>
                                                        {measureUnits.map(unit => (
                                                            <option key={unit} value={unit}>{unit}</option>
                                                        ))}
                                                    </select>
                                                ) : (
                                                    <input
                                                        required
                                                        type="text"
                                                        inputMode={isPrice || isQty ? "decimal" : "text"}
                                                        className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                                                        value={formData[header] || ''}
                                                        onChange={e => {
                                                            const val = e.target.value;
                                                            // For numeric fields, only allow numbers and decimals
                                                            if (isPrice || isQty) {
                                                                if (val === '' || /^\d*\.?\d*$/.test(val)) {
                                                                    setFormData({ ...formData, [header]: val });
                                                                }
                                                            } else {
                                                                setFormData({ ...formData, [header]: val });
                                                            }
                                                        }}
                                                    />
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={handleCloseModal}
                                    className="flex-1 py-2 border border-slate-300 text-slate-700 rounded hover:bg-slate-50 font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium shadow-sm flex justify-center items-center gap-2"
                                >
                                    <Save size={18} />
                                    Save Item
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Category Management Modal */}
            {isCategoryModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
                            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                <Tags className="text-blue-600" /> Manage Categories
                            </h3>
                            <button onClick={() => setIsCategoryModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="New category name..."
                                    className="flex-1 p-2 border border-slate-300 rounded outline-none focus:ring-2 focus:ring-blue-500"
                                    value={newCategoryName}
                                    onChange={e => setNewCategoryName(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            if (newCategoryName.trim() && !categories.includes(newCategoryName.trim())) {
                                                setCategories([...categories, newCategoryName.trim()]);
                                                setNewCategoryName('');
                                            }
                                        }
                                    }}
                                />
                                <button
                                    onClick={() => {
                                        if (newCategoryName.trim() && !categories.includes(newCategoryName.trim())) {
                                            setCategories([...categories, newCategoryName.trim()]);
                                            setNewCategoryName('');
                                        }
                                    }}
                                    className="bg-blue-600 text-white px-4 py-2 rounded font-bold hover:bg-blue-700"
                                >
                                    Add
                                </button>
                            </div>

                            <div className="max-h-60 overflow-y-auto border border-slate-100 rounded-lg">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase">
                                        <tr>
                                            <th className="p-3">Category Name</th>
                                            <th className="p-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {categories.map(cat => (
                                            <tr key={cat} className="border-t border-slate-100">
                                                <td className="p-3 text-slate-700 font-medium">{cat}</td>
                                                <td className="p-3 text-right">
                                                    <button
                                                        onClick={() => {
                                                            if (window.confirm(`Delete category "${cat}"? This won't delete items already in this category but will remove it from the selection list.`)) {
                                                                setCategories(categories.filter(c => c !== cat));
                                                            }
                                                        }}
                                                        className="text-red-400 hover:text-red-600 p-1"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {categories.length === 0 && (
                                            <tr>
                                                <td colSpan="2" className="p-8 text-center text-slate-400 italic">No categories added yet.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="mt-6">
                            <button
                                onClick={() => setIsCategoryModalOpen(false)}
                                className="w-full py-2 bg-slate-100 text-slate-700 rounded font-bold hover:bg-slate-200"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Column Management Modal */}
            {isColumnModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70]">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                                <Layout className="text-blue-600" /> Header Manager
                            </h3>
                            <button onClick={() => setIsColumnModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-2">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 pl-1">Add New Heading</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="e.g. Manufacturer, Lead Time"
                                        className="flex-1 p-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                        value={newHeaderName}
                                        onChange={e => setNewHeaderName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && newHeaderName.trim()) {
                                                onAddHeader(newHeaderName.trim());
                                                setNewHeaderName('');
                                            }
                                        }}
                                    />
                                    <button
                                        onClick={() => {
                                            if (newHeaderName.trim()) {
                                                onAddHeader(newHeaderName.trim());
                                                setNewHeaderName('');
                                            }
                                        }}
                                        className="bg-blue-600 text-white px-5 py-3 rounded-xl font-black hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all active:scale-95"
                                    >
                                        Add
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 pl-1">Active Headings</label>
                                <div className="max-h-64 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                                    {headers.map(header => {
                                        const isProtected = ['status', 'part number', 'pn', 'sku', 'name', 'quantity', 'qty'].includes(header.toLowerCase());
                                        return (
                                            <div key={header} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl hover:border-blue-100 transition-colors">
                                                <span className={`font-bold ${isProtected ? 'text-slate-400' : 'text-slate-700'}`}>
                                                    {header}
                                                    {isProtected && <span className="ml-2 text-[8px] bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded-full uppercase tracking-tighter">System</span>}
                                                </span>
                                                {!isProtected && (
                                                    <button
                                                        onClick={() => onDeleteHeader(header)}
                                                        className="p-1.5 text-rose-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => setIsColumnModalOpen(false)}
                            className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-black hover:bg-black transition-all shadow-xl active:scale-[0.98]"
                        >
                            Sync & Close
                        </button>
                    </div>
                </div>
            )}

            {/* QR Label Modal */}
            {qrItem && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 animate-in zoom-in-95 duration-200 text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 to-purple-500"></div>

                        <button
                            onClick={() => setQrItem(null)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2"
                        >
                            <X size={20} />
                        </button>

                        <h3 className="text-xl font-black text-slate-900 mb-2 mt-2">Smart Asset Label</h3>
                        <p className="text-slate-500 text-sm mb-8">Scan this code for instant stock identification.</p>

                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex flex-col items-center mb-8 mx-auto w-fit" id="qr-label-to-print">
                            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-4">
                                {(() => {
                                    const pnHeader = headers.find(h => h.toLowerCase().includes('part') || h.toLowerCase() === 'pn' || h.toLowerCase() === 'sku');
                                    const nameHeader = headers.find(h => h.toLowerCase().includes('name') || h.toLowerCase().includes('desc'));
                                    const pnValue = String(qrItem[pnHeader] || '').trim();
                                    const qrValue = pnValue && pnValue !== 'undefined' ? pnValue : String(qrItem.id);

                                    return (
                                        <>
                                            <QRCodeCanvas
                                                value={qrValue}
                                                size={160}
                                                level="H"
                                                includeMargin={false}
                                            />
                                            <div className="hidden">QR_DATA:{qrValue}</div>
                                        </>
                                    );
                                })()}
                            </div>
                            <h4 className="font-black text-slate-800 text-lg leading-tight uppercase tracking-tight">
                                {qrItem[headers.find(h => h.toLowerCase().includes('name') || h.toLowerCase().includes('desc'))] || 'Item'}
                            </h4>
                            <p className="text-indigo-600 font-mono text-xs mt-1 font-bold">
                                {(() => {
                                    const pnHeader = headers.find(h => h.toLowerCase().includes('part') || h.toLowerCase() === 'pn' || h.toLowerCase() === 'sku');
                                    const pnValue = qrItem[pnHeader];
                                    return pnValue && pnValue !== 'undefined' ? pnValue : `ID: ${qrItem.id}`;
                                })()}
                            </p>
                        </div>

                        <div className="flex gap-4">
                            <button
                                onClick={() => setQrItem(null)}
                                className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition-all"
                            >
                                Dismiss
                            </button>
                            <button
                                onClick={() => window.print()}
                                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 transition-all active:scale-95"
                            >
                                <Printer size={18} /> Print Label
                            </button>
                        </div>


                        <p className="mt-6 text-[10px] text-slate-400 font-medium">Tip: Stick this label on the inventory box for physical scanning.</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Inventory;
