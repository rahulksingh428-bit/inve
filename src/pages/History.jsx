import React, { useState } from 'react';
import { History as HistoryIcon, ArrowDownLeft, ArrowUpRight, FileSpreadsheet, Search } from 'lucide-react';

const History = ({ history, onExport }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredHistory = history.filter(entry =>
        (entry.itemName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.itemPartNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.type || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.details || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sort by date descending (newest first)
    const sortedHistory = [...filteredHistory].sort((a, b) => new Date(b.date) - new Date(a.date));

    return (
        <div className="p-8 bg-slate-50 h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <HistoryIcon className="text-blue-500" /> Transaction History
                    </h2>
                    <p className="text-slate-500">Audit trail of all inventory movements.</p>
                </div>
                <button
                    onClick={onExport}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-sm"
                >
                    <FileSpreadsheet size={20} />
                    Export to Excel
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                {/* Toolbar */}
                <div className="p-4 border-b border-slate-200 flex items-center gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search History..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="flex-1 overflow-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 sticky top-0 z-10">
                            <tr>
                                <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Date/Time</th>
                                <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">User</th>
                                <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Type</th>
                                <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Item Name</th>
                                <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Part Number</th>
                                <th className="p-4 font-semibold text-slate-600 border-b border-slate-200 text-right">Qty</th>
                                <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedHistory.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="p-12 text-center text-slate-400">
                                        No transactions recorded yet.
                                    </td>
                                </tr>
                            ) : (
                                sortedHistory.map((entry) => (
                                    <tr key={entry.id} className="hover:bg-slate-50 border-b border-slate-100 last:border-0">
                                        <td className="p-4 text-slate-600 text-sm">
                                            {new Date(entry.date).toLocaleString()}
                                        </td>
                                        <td className="p-4 text-slate-800 font-medium text-sm">
                                            {entry.user || 'System'}
                                        </td>
                                        <td className="p-4">
                                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${entry.type === 'IN' || entry.type === 'IMPORT' ? 'bg-emerald-100 text-emerald-700' :
                                                    entry.type === 'OUT' ? 'bg-rose-100 text-rose-700' :
                                                        entry.type === 'TRANSFER' ? 'bg-blue-100 text-blue-700' :
                                                            entry.type === 'CREATE' ? 'bg-green-100 text-green-700' :
                                                                entry.type === 'DELETE' ? 'bg-red-100 text-red-700' :
                                                                    'bg-slate-100 text-slate-700'
                                                }`}>
                                                {entry.type === 'IN' ? <ArrowDownLeft size={12} /> :
                                                    entry.type === 'OUT' ? <ArrowUpRight size={12} /> : null}
                                                {entry.type}
                                            </span>
                                        </td>
                                        <td className="p-4 font-medium text-slate-800">{entry.itemName}</td>
                                        <td className="p-4 text-slate-600 font-mono text-sm">{entry.itemPartNumber}</td>
                                        <td className="p-4 text-right text-slate-800 font-bold whitespace-nowrap">
                                            {(entry.type === 'IN' || entry.type === 'IMPORT') ? '+' : (entry.type === 'OUT' || entry.type === 'TRANSFER' || entry.type === 'DELETE') ? '-' : ''}{entry.quantity}
                                        </td>
                                        <td className="p-4 text-xs text-slate-500 italic max-w-xs truncate" title={entry.details}>
                                            {entry.details || '-'}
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

export default History;
