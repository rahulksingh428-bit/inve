import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, UserPlus, Trash2, Database, AlertTriangle, Shield, Factory, Phone, Plus, HardDrive, Download, RefreshCw, Tags } from 'lucide-react';
import { adminAPI } from '../services/api';

const Settings = ({
    users, onAddUser, onDeleteUser, onClearData,
    units, onAddUnit, onDeleteUnit,
    courierApiKey, onUpdateApiKey,
    vendors = [], onSaveVendors,
    companyProfile = {}, onSaveCompanyProfile,
    measureUnits = [], onSaveMeasureUnits
}) => {
    const [apiKeyInput, setApiKeyInput] = useState(courierApiKey);
    // User State
    const [newUsername, setNewUsername] = useState('');
    const [newUserPassword, setNewUserPassword] = useState('');
    const [newUserPhone, setNewUserPhone] = useState('');
    const [newUserRole, setNewUserRole] = useState('Viewer');

    // Units State
    const [newUnitName, setNewUnitName] = useState('');
    const [newUnitPhone, setNewUnitPhone] = useState('');

    const [dbStats, setDbStats] = useState(null);
    const [isRefreshingStats, setIsRefreshingStats] = useState(false);

    // Vendor Management State
    const [newVendorName, setNewVendorName] = useState('');
    const [newVendorAddress, setNewVendorAddress] = useState('');
    const [newVendorGstin, setNewVendorGstin] = useState('');
    const [newVendorPhone, setNewVendorPhone] = useState('');
    const [newVendorEmail, setNewVendorEmail] = useState('');

    // Company Profile State
    const [profileData, setProfileData] = useState(companyProfile);

    // Measure Units State
    const [newMeasureUnit, setNewMeasureUnit] = useState('');

    // Sync local state when props change
    useEffect(() => {
        setProfileData(companyProfile);
    }, [companyProfile]);

    const fetchDbStats = async () => {
        setIsRefreshingStats(true);
        try {
            const stats = await adminAPI.getStats();
            setDbStats(stats);
        } catch (error) {
            console.error('Failed to fetch DB stats:', error);
        } finally {
            setIsRefreshingStats(false);
        }
    };

    useEffect(() => {
        fetchDbStats();
    }, []);

    const handleDownloadBackup = () => {
        window.open(adminAPI.getBackupUrl(), '_blank');
    };

    const handleAddUser = (e) => {
        e.preventDefault();
        if (newUsername.trim() && newUserPassword.trim()) {
            onAddUser({
                username: newUsername.trim(),
                password: newUserPassword.trim(),
                phone: newUserPhone.trim(),
                role: newUserRole
            });
            setNewUsername('');
            setNewUserPassword('');
            setNewUserPhone('');
            setNewUserRole('Viewer');
        }
    };

    const handleAddUnit = (e) => {
        e.preventDefault();
        if (newUnitName.trim()) {
            onAddUnit({ name: newUnitName.trim(), phone: newUnitPhone.trim() });
            setNewUnitName('');
            setNewUnitPhone('');
        }
    };

    const handleClearData = () => {
        if (window.confirm('CRITICAL WARNING: This will permanently delete ALL inventory, history, and warehouse data. This action cannot be undone. Are you sure?')) {
            const confirmText = prompt("Type 'DELETE' to confirm data wipe:");
            if (confirmText === 'DELETE') {
                onClearData();
                alert('All data has been wiped.');
            }
        }
    };

    const handleAddVendor = (e) => {
        e.preventDefault();
        if (newVendorName.trim()) {
            const newVendor = {
                id: Date.now(),
                name: newVendorName,
                address: newVendorAddress,
                gstin: newVendorGstin,
                phone: newVendorPhone,
                email: newVendorEmail
            };
            onSaveVendors([...vendors, newVendor]);
            setNewVendorName('');
            setNewVendorAddress('');
            setNewVendorGstin('');
            setNewVendorPhone('');
            setNewVendorEmail('');
        }
    };

    const handleDeleteVendor = (id) => {
        if (window.confirm('Delete this vendor?')) {
            onSaveVendors(vendors.filter(v => v.id !== id));
        }
    };

    const handleUpdateProfile = (e) => {
        e.preventDefault();
        onSaveCompanyProfile(profileData);
        alert('Company profile updated!');
    };

    const handleAddMeasureUnit = (e) => {
        e.preventDefault();
        if (newMeasureUnit.trim() && !measureUnits.includes(newMeasureUnit.trim())) {
            onSaveMeasureUnits([...measureUnits, newMeasureUnit.trim()]);
            setNewMeasureUnit('');
        }
    };

    const handleDeleteMeasureUnit = (unit) => {
        if (window.confirm(`Delete unit "${unit}"?`)) {
            onSaveMeasureUnits(measureUnits.filter(u => u !== unit));
        }
    };

    return (
        <div className="p-8 bg-slate-50 min-h-full">
            <div className="mb-8">
                <h2 className="text-3xl font-black text-slate-800 flex items-center gap-3 tracking-tighter">
                    <div className="p-2.5 bg-slate-800 text-white rounded-2xl shadow-xl shadow-slate-200">
                        <SettingsIcon size={24} />
                    </div>
                    System Settings
                </h2>
                <p className="text-slate-500 mt-1 font-medium">Core application control center & data administration.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {/* User Management */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                                <Shield size={22} className="text-blue-600" /> User Directory
                            </h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Access Control & Security</p>
                        </div>
                    </div>

                    <form onSubmit={handleAddUser} className="mb-8 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <h4 className="text-sm font-bold text-slate-600 mb-4 flex items-center gap-2"><Plus size={16} /> Add New User</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <input
                                required
                                autoFocus
                                type="text"
                                name="username"
                                placeholder="Username"
                                className="p-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all relative z-10"
                                value={newUsername}
                                onChange={e => setNewUsername(e.target.value)}
                            />
                            <input
                                required
                                type="password"
                                placeholder="Password"
                                className="p-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                value={newUserPassword}
                                onChange={e => setNewUserPassword(e.target.value)}
                            />
                            <div className="relative">
                                <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="WhatsApp (Optional - 91...)"
                                    className="w-full pl-9 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono"
                                    value={newUserPhone}
                                    onChange={e => setNewUserPhone(e.target.value)}
                                />
                            </div>
                            <select
                                className="p-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                                value={newUserRole}
                                onChange={e => setNewUserRole(e.target.value)}
                            >
                                <option value="Viewer">Viewer</option>
                                <option value="Editor">Editor</option>
                                <option value="Admin">Admin</option>
                                <option value="QA Specialist">QA Specialist</option>
                                <option value="R&D Engineer">R&D Engineer</option>
                            </select>
                        </div>
                        <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2 active:scale-[0.98]">
                            <UserPlus size={18} /> Create User Account
                        </button>
                    </form>

                    <div className="overflow-hidden border border-slate-100 rounded-2xl">
                        <table className="w-full text-left bg-white">
                            <thead className="bg-slate-50 border-b border-slate-100">
                                <tr>
                                    <th className="p-4 text-xs font-bold text-slate-400 uppercase">Username</th>
                                    <th className="p-4 text-xs font-bold text-slate-400 uppercase">Contact</th>
                                    <th className="p-4 text-xs font-bold text-slate-400 uppercase">Role</th>
                                    <th className="p-4 text-xs font-bold text-slate-400 uppercase text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((user, idx) => (
                                    <tr key={idx} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                                        <td className="p-4">
                                            <span className="font-bold text-slate-700">{user.username}</span>
                                        </td>
                                        <td className="p-4 text-xs font-mono text-slate-500">
                                            {user.phone || <span className="opacity-30 italic">No phone</span>}
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${user.role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                                                user.role === 'QA Specialist' ? 'bg-amber-100 text-amber-700' :
                                                    user.role === 'R&D Engineer' ? 'bg-cyan-100 text-cyan-700' :
                                                        'bg-blue-100 text-blue-700'
                                                }`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="p-4 text-right">
                                            <button
                                                onClick={() => onDeleteUser(user.username)}
                                                className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                disabled={user.username === 'admin'}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Units and Data */}
                <div className="space-y-8">
                    {/* Unit Management */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                        <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2">
                            <Factory size={18} className="text-emerald-600" /> Manufacturing Units
                        </h3>

                        <form onSubmit={handleAddUnit} className="mb-6 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                            <h4 className="text-sm font-bold text-slate-600 mb-4 flex items-center gap-2"><Plus size={16} /> Register New Unit</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <input
                                    required
                                    type="text"
                                    placeholder="Unit Name (e.g. Unit A)"
                                    className="p-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                                    value={newUnitName}
                                    onChange={e => setNewUnitName(e.target.value)}
                                />
                                <div className="relative">
                                    <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="tel"
                                        placeholder="WhatsApp (Optional - 91...)"
                                        className="w-full pl-9 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-mono"
                                        value={newUnitPhone}
                                        onChange={e => setNewUnitPhone(e.target.value)}
                                    />
                                </div>
                            </div>
                            <button type="submit" className="w-full py-3 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all active:scale-[0.98]">
                                Add Manufacturing Unit
                            </button>
                        </form>

                        <div className="overflow-hidden border border-slate-100 rounded-2xl">
                            <table className="w-full text-left bg-white">
                                <thead className="bg-slate-50 border-b border-slate-100">
                                    <tr>
                                        <th className="p-4 text-xs font-bold text-slate-400 uppercase">Unit Name</th>
                                        <th className="p-4 text-xs font-bold text-slate-400 uppercase">WhatsApp</th>
                                        <th className="p-4 text-xs font-bold text-slate-400 uppercase text-right">Delete</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {units.map((unit, idx) => (
                                        <tr key={idx} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                                            <td className="p-4 font-bold text-slate-700">{unit.name}</td>
                                            <td className="p-4 text-xs font-mono text-slate-500">{unit.phone || '---'}</td>
                                            <td className="p-4 text-right">
                                                <button
                                                    onClick={() => onDeleteUnit(unit.name)}
                                                    className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Security & Reset */}
                    <div className="space-y-6">
                        {/* Courier API Key Setup */}
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                            <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                                <Database size={18} className="text-indigo-600" /> Courier Tracking API
                            </h3>
                            <p className="text-[10px] text-slate-400 mb-4 uppercase font-black">Powered by TrackingMore</p>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">API Key</label>
                                    <input
                                        type="password"
                                        placeholder="Paste TrackingMore API Key"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                                        value={apiKeyInput}
                                        onChange={e => setApiKeyInput(e.target.value)}
                                    />
                                </div>
                                <button
                                    onClick={() => {
                                        onUpdateApiKey(apiKeyInput);
                                        alert('API Key updated successfully!');
                                    }}
                                    className="w-full py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                                >
                                    Save API Configuration
                                </button>
                                <p className="text-[9px] text-slate-400 italic">
                                    Don't have a key? Get one for free at <a href="https://www.trackingmore.com/" target="_blank" className="text-indigo-500 underline">trackingmore.com</a>
                                </p>
                            </div>
                        </div>

                        {/* Database Management */}
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-slate-700 flex items-center gap-2">
                                    <HardDrive size={18} className="text-emerald-600" /> Database Management
                                </h3>
                                <button
                                    onClick={fetchDbStats}
                                    className={`p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition-all ${isRefreshingStats ? 'animate-spin' : ''}`}
                                    title="Refresh Stats"
                                >
                                    <RefreshCw size={16} />
                                </button>
                            </div>

                            {dbStats ? (
                                <div className="grid grid-cols-2 gap-3 mb-6">
                                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Inventory Items</p>
                                        <p className="text-lg font-black text-slate-700">{dbStats.inventory}</p>
                                    </div>
                                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">History Events</p>
                                        <p className="text-lg font-black text-slate-700">{dbStats.history}</p>
                                    </div>
                                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Shipments Tracked</p>
                                        <p className="text-lg font-black text-slate-700">{dbStats.tracking}</p>
                                    </div>
                                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Database Size</p>
                                        <p className="text-lg font-black text-slate-700">{(dbStats.size_bytes / 1024).toFixed(1)} KB</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-4 bg-amber-50 text-amber-700 text-xs rounded-xl mb-6 flex items-center gap-2">
                                    <AlertTriangle size={14} /> Backend not connected.
                                </div>
                            )}

                            <div className="flex gap-2">
                                <button
                                    onClick={handleDownloadBackup}
                                    className="flex-1 py-3 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
                                    disabled={!dbStats}
                                >
                                    <Download size={16} /> Backup
                                </button>
                                <button
                                    onClick={() => window.open('http://127.0.0.1:3001/graphql', '_blank')}
                                    className="flex-1 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
                                >
                                    <HardDrive size={16} /> API Tool
                                </button>
                            </div>
                            <p className="text-[10px] text-slate-400 text-center mt-3">
                                Save a copy of your "inventory.db" or explore data with GraphQL.
                            </p>
                        </div>

                        <div className="bg-rose-50 p-6 rounded-2xl border border-rose-100">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-3 bg-rose-100 rounded-xl text-rose-600">
                                    <AlertTriangle size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-rose-800">Danger Zone</h3>
                                    <p className="text-xs text-rose-600">These actions are permanent and cannot be reversed.</p>
                                </div>
                            </div>
                            <button
                                onClick={handleClearData}
                                className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl shadow-xl shadow-rose-200 transition-all flex items-center justify-center gap-2 active:scale-95"
                            >
                                <Database size={20} /> Factory Reset System
                            </button>
                        </div>
                    </div>

                    {/* Unit of Measure Management */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                        <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2">
                            <Tags size={18} className="text-amber-600" /> Units of Measure (UOM)
                        </h3>
                        <p className="text-xs text-slate-400 mb-6 font-medium">Standardize how you measure your inventory (e.g., Kg, Liter, Meters).</p>

                        <form onSubmit={handleAddMeasureUnit} className="mb-6 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                            <h4 className="text-sm font-bold text-slate-600 mb-4 flex items-center gap-2"><Plus size={16} /> New UOM</h4>
                            <div className="flex gap-2">
                                <input
                                    required
                                    type="text"
                                    placeholder="e.g. Kg, Ltr, Box"
                                    className="flex-1 p-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                                    value={newMeasureUnit}
                                    onChange={e => setNewMeasureUnit(e.target.value)}
                                />
                                <button type="submit" className="px-6 py-3 bg-amber-600 text-white rounded-xl text-sm font-bold hover:bg-amber-700 shadow-lg shadow-amber-200 transition-all active:scale-[0.98]">
                                    Add
                                </button>
                            </div>
                        </form>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {measureUnits.map((unit) => (
                                <div key={unit} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl group hover:border-amber-100 transition-all">
                                    <span className="text-sm font-bold text-slate-700">{unit}</span>
                                    <button
                                        onClick={() => handleDeleteMeasureUnit(unit)}
                                        className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Vendor & Company Profile Row */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Vendor Management */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2">
                        <UserPlus size={18} className="text-blue-600" /> Vendor Database
                    </h3>

                    <form onSubmit={handleAddVendor} className="mb-6 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <h4 className="text-sm font-bold text-slate-600 mb-4 flex items-center gap-2"><Plus size={16} /> Add New Vendor</h4>
                        <div className="space-y-4">
                            <input
                                required
                                type="text"
                                placeholder="Vendor Name"
                                className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                value={newVendorName}
                                onChange={e => setNewVendorName(e.target.value)}
                            />
                            <textarea
                                placeholder="Vendor Address"
                                className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none h-20"
                                value={newVendorAddress}
                                onChange={e => setNewVendorAddress(e.target.value)}
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <input
                                    type="text"
                                    placeholder="GSTIN"
                                    className="p-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={newVendorGstin}
                                    onChange={e => setNewVendorGstin(e.target.value)}
                                />
                                <input
                                    type="text"
                                    placeholder="Phone"
                                    className="p-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={newVendorPhone}
                                    onChange={e => setNewVendorPhone(e.target.value)}
                                />
                            </div>
                        </div>
                        <button type="submit" className="w-full mt-4 py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">
                            Add Vendor to Database
                        </button>
                    </form>

                    <div className="overflow-hidden border border-slate-100 rounded-2xl">
                        <table className="w-full text-left bg-white">
                            <thead className="bg-slate-50 border-b">
                                <tr>
                                    <th className="p-4 text-xs font-bold text-slate-400 uppercase">Vendor Name</th>
                                    <th className="p-4 text-xs font-bold text-slate-400 uppercase">GSTIN</th>
                                    <th className="p-4 text-xs font-bold text-slate-400 uppercase text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {vendors.map((vendor) => (
                                    <tr key={vendor.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                                        <td className="p-4">
                                            <p className="font-bold text-slate-700">{vendor.name}</p>
                                            <p className="text-[10px] text-slate-400 truncate max-w-[150px] font-medium">{vendor.address}</p>
                                        </td>
                                        <td className="p-4 text-xs font-mono text-slate-500">{vendor.gstin || '---'}</td>
                                        <td className="p-4 text-right">
                                            <button
                                                onClick={() => handleDeleteVendor(vendor.id)}
                                                className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Company Profile (Ship To) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2">
                        <Factory size={18} className="text-indigo-600" /> Company Profile (Ship To)
                    </h3>
                    <p className="text-xs text-slate-400 mb-6 font-medium">This information will appear on all Purchase Orders as the shipping address.</p>

                    <form onSubmit={handleUpdateProfile} className="space-y-4">
                        <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Company Legal Name</label>
                            <input
                                required
                                type="text"
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                                value={profileData.name || ''}
                                onChange={e => setProfileData({ ...profileData, name: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Registered Address (Full)</label>
                            <textarea
                                required
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none h-24 resize-none"
                                value={profileData.address || ''}
                                onChange={e => setProfileData({ ...profileData, address: e.target.value })}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Company GSTIN</label>
                                <input
                                    type="text"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
                                    value={profileData.gstin || ''}
                                    onChange={e => setProfileData({ ...profileData, gstin: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Contact Phone</label>
                                <input
                                    type="text"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                    value={profileData.phone || ''}
                                    onChange={e => setProfileData({ ...profileData, phone: e.target.value })}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Email for Correspondence</label>
                            <input
                                type="email"
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                value={profileData.email || ''}
                                onChange={e => setProfileData({ ...profileData, email: e.target.value })}
                            />
                        </div>
                        <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-xl text-sm font-black hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100">
                            Update Company Profile
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Settings;
