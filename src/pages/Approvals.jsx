import React from 'react';
import { ClipboardCheck, CheckCircle, XCircle, AlertCircle, FlaskConical } from 'lucide-react';

const Approvals = ({ items, onApprove, onReject, currentUser, headers, users }) => {
    // Filter for items not yet verified
    const pendingItems = items.filter(item => item.status !== 'Verified');

    // Dynamic key identification
    const findKey = (keywords) => (headers || []).find(h => keywords.some(k => h.toLowerCase().includes(k))) || (headers?.[0] || 'name');
    const nameKey = findKey(['name', 'desc', 'item', 'title']);
    const pnKey = findKey(['part', 'pn', 'sku', 'code']);

    const handleWhatsAppNotify = (item, action) => {
        // In a real app, items would track who created them. 
        // For this demo, we'll notify the first Admin or QA who has a phone number.
        const recipient = users?.find(u => (u.role === 'Admin' || u.role === 'QA Specialist') && u.phone);
        if (!recipient) {
            alert("No user with a phone number found to notify.");
            return;
        }

        const message = `*🔔 APPROVAL ALERT*\n\n` +
            `*Status update for:* ${item[nameKey] || 'N/A'}\n` +
            `*P/N:* ${item[pnKey] || 'N/A'}\n` +
            `*Decision:* ${action === 'approve' ? '✅ QA PASSED' : '❌ REJECTED'}\n\n` +
            `*Reviewed By:* ${currentUser.username}\n` +
            `*Time:* ${new Date().toLocaleTimeString()}\n\n` +
            `_Sent via EF-VMS System_`;

        const encodedMessage = encodeURIComponent(message);
        window.open(`https://wa.me/${recipient.phone.replace(/[^0-9]/g, '')}?text=${encodedMessage}`, '_blank');
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'Pending': return <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold">Pending QA</span>;
            case 'QA Passed': return <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold">Pending R&D</span>;
            case 'Rejected': return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold">Rejected</span>;
            default: return <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">Unknown</span>;
        }
    };

    const role = currentUser?.role;

    return (
        <div className="p-8 bg-slate-50 min-h-full">
            <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <ClipboardCheck className="text-blue-600" /> QA & R&D Approvals
                </h2>
                <p className="text-slate-500">
                    Verify items before they enter active inventory.
                </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Item Name</th>
                            <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Part Number</th>
                            <th className="p-4 font-semibold text-slate-600 border-b border-slate-200">Current Stage</th>
                            <th className="p-4 font-semibold text-slate-600 border-b border-slate-200 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pendingItems.length === 0 ? (
                            <tr>
                                <td colSpan="4" className="p-12 text-center text-slate-400">
                                    No items pending approval.
                                </td>
                            </tr>
                        ) : (
                            pendingItems.map((item) => {
                                const canQA = role === 'Admin' || role === 'QA Specialist';
                                const canRND = role === 'Admin' || role === 'R&D Engineer';
                                const canReject = role === 'Admin' || role === 'QA Specialist' || role === 'R&D Engineer';

                                return (
                                    <tr key={item.id} className="hover:bg-slate-50 border-b border-slate-100 last:border-0">
                                        <td className="p-4 font-medium text-slate-800">{item[nameKey] || 'New Item'}</td>
                                        <td className="p-4 text-slate-500 font-mono text-sm">{item[pnKey] || 'N/A'}</td>
                                        <td className="p-4">{getStatusBadge(item.status)}</td>
                                        <td className="p-4 flex justify-center gap-3">
                                            {item.status === 'Pending' && (
                                                <>
                                                    <button
                                                        onClick={() => { onApprove(item.id, 'QA Passed'); handleWhatsAppNotify(item, 'approve'); }}
                                                        disabled={!canQA}
                                                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${canQA ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-50'
                                                            }`}
                                                        title={!canQA ? "Requires QA Specialist Role" : "QA Pass & Notify"}
                                                    >
                                                        <CheckCircle size={16} /> QA Pass
                                                    </button>
                                                    <button
                                                        onClick={() => { onReject(item.id); handleWhatsAppNotify(item, 'reject'); }}
                                                        disabled={!canReject}
                                                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${canReject ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-50'
                                                            }`}
                                                        title={!canReject ? "Requires Admin, QA, or R&D Role" : "Reject & Notify"}
                                                    >
                                                        <XCircle size={16} /> Reject
                                                    </button>
                                                </>
                                            )}

                                            {item.status === 'QA Passed' && (
                                                <>
                                                    <button
                                                        onClick={() => onApprove(item.id, 'Verified')}
                                                        disabled={!canRND}
                                                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${canRND ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-50'
                                                            }`}
                                                        title={!canRND ? "Requires R&D Engineer Role" : ""}
                                                    >
                                                        <FlaskConical size={16} /> R&D Pass
                                                    </button>
                                                    <button
                                                        onClick={() => onReject(item.id)}
                                                        disabled={!canReject}
                                                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${canReject ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-50'
                                                            }`}
                                                    >
                                                        <XCircle size={16} /> Reject
                                                    </button>
                                                </>
                                            )}

                                            {item.status === 'Rejected' && (
                                                <span className="text-red-500 text-sm flex items-center gap-1">
                                                    <AlertCircle size={14} /> Item Rejected
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default Approvals;
