import React, { useState, useEffect } from 'react';
import { ArrowUpRight, Search, MinusCircle, QrCode, X, Camera } from 'lucide-react';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';

const StockOut = ({ items, onStockOut, headers, users, currentUser }) => {
    const [selectedItem, setSelectedItem] = useState(null);
    const [quantity, setQuantity] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [whatsappPrompt, setWhatsappPrompt] = useState(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [cameras, setCameras] = useState([]);
    const [selectedCameraId, setSelectedCameraId] = useState(null);

    // Dynamic key identification
    const findKey = (keywords) => headers.find(h => keywords.some(k => h.toLowerCase().includes(k))) || headers[0];
    const nameKey = findKey(['name', 'desc', 'item', 'title']);
    const pnKey = findKey(['part', 'pn', 'sku', 'code']);
    const qtyKey = findKey(['qty', 'quantity', 'stock', 'count', 'balance']);
    const unitKey = findKey(['unit', 'uom', 'measure']);

    const handleWhatsAppNotify = () => {
        const recipient = users?.find(u => u.role === 'Admin' && u.phone);
        if (!recipient) {
            alert("No Administrator with a phone number set.");
            return;
        }

        const message = `*⚠️ STOCK-OUT ALERT*\n\n` +
            `Inventory levels decreased for:\n` +
            `*Item:* ${selectedItem[nameKey]}\n` +
            `*P/N:* ${selectedItem[pnKey]}\n` +
            `*Quantity Removed:* ${quantity} ${selectedItem[unitKey] || 'units'}\n` +
            `*Remaining Balance:* ${Number(selectedItem[qtyKey]) - Number(quantity)} ${selectedItem[unitKey] || 'units'}\n\n` +
            `*Recorded By:* ${currentUser.username}\n` +
            `_Sent via EF-VMS System_`;

        const encodedMessage = encodeURIComponent(message);
        window.open(`https://wa.me/${recipient.phone.replace(/[^0-9]/g, '')}?text=${encodedMessage}`, '_blank');
        setWhatsappPrompt(null);
    };

    const filteredItems = items.filter(item =>
        headers.some(header => String(item[header] || '').toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const handleSubmit = (e) => {
        e.preventDefault();
        const itemQty = selectedItem?.[qtyKey] || 0;
        const numQty = Number(quantity);

        if (selectedItem && numQty > 0) {
            if (numQty > itemQty) {
                alert(`Error: Cannot remove ${numQty} units. Only ${itemQty} in stock.`);
                return;
            }
            onStockOut(selectedItem.id, numQty);
            setWhatsappPrompt(true);
            setQuantity('');
        }
    };

    // Scanner Logic (Camera)
    useEffect(() => {
        let scanner = null;
        if (isScannerOpen) {
            scanner = new Html5QrcodeScanner("reader", {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                rememberLastUsedCamera: true,
                supportedScanTypes: [0] // Camera only
            }, false);

            scanner.render((decodedText) => {
                handleScanSuccess(decodedText);
                scanner.clear();
            }, (error) => { });

            // Fetch available cameras using ESM import
            Html5Qrcode.getCameras().then(devices => {
                setCameras(devices);
                if (devices.length > 1 && !selectedCameraId) {
                    setSelectedCameraId(devices[1].id);
                }
            }).catch(e => console.error("Camera access error:", e));
        }
        return () => {
            if (scanner) scanner.clear().catch(e => { });
        };
    }, [isScannerOpen, items, selectedCameraId]);

    const handleScanSuccess = (decodedText) => {
        const val = String(decodedText).trim().toLowerCase();

        // Full Map Scan: Check every item and every identifying column
        const item = items.find(i => {
            // Check JSON format if applicable
            try {
                const data = JSON.parse(decodedText);
                if (i.id === data.id || String(i[pnKey]).toLowerCase() === String(data.pn).toLowerCase()) return true;
            } catch (e) { }

            // Check hard ID
            if (String(i.id) === val) return true;

            // Check ALL columns that look like identifiers (PN, SKU, Code, etc.)
            return headers.some(h => {
                const hLower = h.toLowerCase();
                const isIdColumn = hLower.includes('part') || hLower.includes('pn') || hLower.includes('sku') || hLower.includes('code');
                return isIdColumn && String(i[h] || '').toLowerCase() === val;
            });
        });

        if (item) {
            setSelectedItem(item);
            setIsScannerOpen(false);
            // If it's a HID scanner, we want to play a success beep or at least show feedback
            console.log("Scan Success:", item[nameKey]);
        } else {
            alert(`No item found for: ${decodedText}\n\nCheck Part Number columns.`);
        }
    };

    // HID / External Barcode Scanner Support (Keyboard Emulation)
    useEffect(() => {
        let buffer = '';
        let lastKeyTime = Date.now();

        const handleGlobalKeyPress = (e) => {
            // If the user is typing in a text input, don't interfere
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

            const currentTime = Date.now();

            // Scanners type very fast (usually < 50ms between keys)
            if (currentTime - lastKeyTime > 100) {
                buffer = ''; // Reset if it's slow (human typing)
            }

            if (e.key === 'Enter') {
                if (buffer.length > 2) {
                    handleScanSuccess(buffer);
                    buffer = '';
                }
            } else {
                if (e.key.length === 1) { // Only capture character keys
                    buffer += e.key;
                }
            }
            lastKeyTime = currentTime;
        };

        window.addEventListener('keypress', handleGlobalKeyPress);
        return () => window.removeEventListener('keypress', handleGlobalKeyPress);
    }, [items, pnKey]);

    return (
        <div className="p-8 bg-slate-50 min-h-full">
            <div className="mb-8 relative">
                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <ArrowUpRight className="text-amber-500" /> Stock Out
                </h2>
                <p className="text-slate-500">Dispatch inventory and reduce stock levels.</p>

                {whatsappPrompt && (
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full border border-amber-100 animate-in zoom-in-95 duration-200">
                            <h3 className="text-2xl font-black text-slate-900 text-center mb-2">Dispatch Recorded!</h3>
                            <p className="text-slate-500 text-center mb-8">
                                Would you like to notify the Inventory Manager about this stock removal?
                            </p>
                            <div className="flex gap-4">
                                <button
                                    onClick={() => { setWhatsappPrompt(null); setSelectedItem(null); }}
                                    className="flex-1 py-3 text-slate-400 font-bold hover:bg-slate-50 rounded-2xl"
                                >
                                    Dismiss
                                </button>
                                <button
                                    onClick={handleWhatsAppNotify}
                                    className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-2xl shadow-lg shadow-amber-200"
                                >
                                    Notify Admin
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Selection Column */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-[600px] flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">1. Select Product</h3>
                        <button
                            onClick={() => setIsScannerOpen(true)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg font-bold text-xs hover:bg-indigo-100 transition-all border border-indigo-100 active:scale-95"
                        >
                            <Camera size={14} /> Scan Label
                        </button>
                    </div>
                    <div className="mb-4 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search Item..."
                            className="w-full pl-10 p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex-1 overflow-auto border rounded-lg border-slate-100">
                        {filteredItems.map(item => (
                            <div
                                key={item.id}
                                onClick={() => setSelectedItem(item)}
                                className={`p-3 border-b border-slate-50 cursor-pointer hover:bg-amber-50 transition-colors flex justify-between items-center ${selectedItem?.id === item.id ? 'bg-amber-50 border-amber-200' : ''
                                    }`}
                            >
                                <div className="flex-1">
                                    <p className="font-medium text-slate-800">{item[nameKey]}</p>
                                    <div className="flex gap-2 items-center">
                                        <p className="text-xs text-slate-500 font-mono">PN: {item[pnKey]}</p>
                                        {item[unitKey] && <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-400 font-bold">{item[unitKey]}</span>}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-bold text-slate-600">{item[qtyKey]} {item[unitKey] || 'units'}</p>
                                    <p className="text-xs text-slate-400">Current Stock</p>
                                </div>
                            </div>
                        ))}
                        {filteredItems.length === 0 && (
                            <div className="p-8 text-center text-slate-400">No items found.</div>
                        )}
                    </div>
                </div>

                {/* Action Column */}
                <div className="flex flex-col gap-6">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                        <h3 className="font-bold text-slate-700 mb-4">2. Enter Quantity</h3>
                        {selectedItem ? (
                            <form onSubmit={handleSubmit}>
                                <div className="p-4 bg-amber-50/50 rounded-lg mb-6 border border-amber-100">
                                    <p className="text-sm text-slate-500 mb-1">Selected Item:</p>
                                    <p className="text-xl font-bold text-slate-800">{selectedItem[nameKey]}</p>
                                    <p className="text-sm text-amber-600 font-medium">Current Stock: {selectedItem[qtyKey]} {selectedItem[unitKey] || 'units'}</p>
                                </div>

                                <div className="mb-6">
                                    <label className="block text-sm font-medium text-slate-700 mb-2">Quantity to Remove</label>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        required
                                        className="w-full p-4 text-2xl font-bold text-center border-2 border-slate-200 rounded-xl focus:border-amber-500 focus:ring-0 outline-none"
                                        value={quantity}
                                        onChange={e => {
                                            const val = e.target.value;
                                            if (val === '' || /^\d*\.?\d*$/.test(val)) {
                                                setQuantity(val);
                                            }
                                        }}
                                        placeholder="0"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                                >
                                    <MinusCircle size={20} />
                                    Confirm Stock Out
                                </button>
                            </form>
                        ) : (
                            <div className="h-40 flex items-center justify-center text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                Select an item from the list to proceed
                            </div>
                        )}
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex-1">
                        <h3 className="font-bold text-slate-700 mb-2">Instructions</h3>
                        <ul className="list-disc list-inside text-sm text-slate-500 space-y-2">
                            <li>Search for the item you want to dispatch.</li>
                            <li>Select the item from the list.</li>
                            <li>Enter the quantity to remove.</li>
                            <li>Click "Confirm" to reduce stock levels.</li>
                            <li className="text-amber-600">Note: You cannot remove more items than available in stock.</li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Scanner Modal */}
            {isScannerOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative">
                        <div className="p-6 border-b flex justify-between items-center bg-slate-50">
                            <h3 className="font-black text-slate-900 flex items-center gap-2">
                                <QrCode className="text-indigo-600" /> System Scanner
                            </h3>
                            <button
                                onClick={() => setIsScannerOpen(false)}
                                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                            >
                                <X size={24} className="text-slate-500" />
                            </button>
                        </div>

                        <div className="p-8">
                            {cameras.length > 1 && (
                                <div className="mb-4">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Select Camera</label>
                                    <select
                                        className="w-full p-2 bg-slate-100 border border-slate-200 rounded-lg text-xs outline-none"
                                        value={selectedCameraId || ''}
                                        onChange={(e) => setSelectedCameraId(e.target.value)}
                                    >
                                        {cameras.map(cam => (
                                            <option key={cam.id} value={cam.id}>{cam.label || `Camera ${cam.id}`}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <div id="reader" className="overflow-hidden rounded-2xl border-4 border-slate-100"></div>
                            <p className="mt-4 text-center text-slate-500 text-sm italic">
                                Align the QR label within the frame to scan.
                            </p>
                        </div>

                        <div className="p-6 bg-slate-50 flex justify-center">
                            <button
                                onClick={() => setIsScannerOpen(false)}
                                className="px-8 py-3 bg-white border border-slate-300 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-all"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StockOut;
