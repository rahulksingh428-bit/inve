import React, { useState } from 'react';
import { KeyRound, User, Lock, ArrowRight } from 'lucide-react';

const Login = ({ onLogin, users }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();

        // Find user in the list
        const user = users.find(u => u.username === username && u.password === password);

        if (user) {
            onLogin(user); // Pass back the full user object
        } else {
            setError('Invalid username or password');
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col md:flex-row h-[500px] md:h-auto">

                {/* Left Side (Visual) */}
                <div className="bg-blue-600 p-8 flex flex-col justify-center items-center text-white md:w-2/5 text-center hidden md:flex">
                    <div className="bg-white/20 p-4 rounded-full mb-6">
                        <KeyRound size={48} />
                    </div>
                    <h2 className="text-2xl font-bold mb-2">EF Inventory</h2>
                    <p className="text-blue-100 text-sm">Secure Enterprise Management System</p>
                </div>

                {/* Right Side (Form) */}
                <div className="p-8 md:w-3/5 flex flex-col justify-center">
                    <div className="text-center md:text-left mb-8">
                        <h2 className="text-2xl font-bold text-slate-800">Welcome Back</h2>
                        <p className="text-slate-500">Sign in to your account</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Username</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    required
                                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                    placeholder="Enter username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    type="password"
                                    required
                                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="text-red-500 text-sm bg-red-50 p-2 rounded border border-red-100 text-center">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-all transform active:scale-95 flex items-center justify-center gap-2"
                        >
                            Sign In <ArrowRight size={18} />
                        </button>
                    </form>

                    <div className="mt-8 text-center text-xs text-slate-400">
                        &copy; 2026 EF Inventory Systems. All rights reserved.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
