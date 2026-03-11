import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, PieChart as PieIcon, AlertCircle } from 'lucide-react';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const Analytics = ({ items, headers }) => {
    // Dynamic key identification
    const findKey = (keywords) => (headers || []).find(h => keywords.some(k => h.toLowerCase().includes(k))) || (headers?.[0] || '');
    const nameKey = findKey(['name', 'desc', 'item', 'title']);
    const qtyKey = findKey(['qty', 'quantity', 'stock', 'count', 'balance']);
    const priceKey = findKey(['price', 'rate', 'cost', 'value']);
    const categoryKey = findKey(['category', 'type', 'group', 'class']);

    // 1. Stock Value by Category
    const categoryData = items.reduce((acc, item) => {
        const cat = item[categoryKey] || 'Uncategorized';
        const price = Number(item[priceKey] || 0);
        const quantity = Number(item[qtyKey] || 0);
        const existing = acc.find(c => c.name === cat);
        if (existing) {
            existing.value += (price * quantity);
        } else {
            acc.push({ name: cat, value: (price * quantity) });
        }
        return acc;
    }, []);

    // 2. Low Stock Items (Bottom 5)
    const lowStockData = [...items]
        .sort((a, b) => Number(a[qtyKey] || 0) - Number(b[qtyKey] || 0))
        .slice(0, 5)
        .map(item => ({
            name: item[nameKey] || 'Unknown',
            quantity: Number(item[qtyKey] || 0),
            limit: 10 // Threshold
        }));

    return (
        <div className="p-8 bg-slate-50 min-h-full">
            <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <PieIcon className="text-violet-500" /> Visual Analytics
                </h2>
                <p className="text-slate-500">Deep dive into your inventory data.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">

                {/* Chart 1: Stock Value Distribution */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-96">
                    <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                        <TrendingUp size={18} /> Stock Value by Category
                    </h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={categoryData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                outerRadius={100}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {categoryData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Chart 2: Critical Stock Levels */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-96">
                    <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                        <AlertCircle size={18} className="text-red-500" /> Critical Low Stock Items
                    </h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={lowStockData}
                            layout="vertical"
                            margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" />
                            <YAxis dataKey="name" type="category" width={100} />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="quantity" fill="#ef4444" name="Current Qty" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl text-white shadow-lg">
                    <p className="text-blue-100 font-medium mb-1">Total Categories</p>
                    <h3 className="text-3xl font-bold">{categoryData.length}</h3>
                </div>
                <div className="bg-gradient-to-br from-violet-500 to-violet-600 p-6 rounded-xl text-white shadow-lg">
                    <p className="text-violet-100 font-medium mb-1">Inventory Valuation</p>
                    <h3 className="text-3xl font-bold">
                        ${items.reduce((acc, item) => acc + (Number(item[priceKey] || 0) * Number(item[qtyKey] || 0)), 0).toFixed(2)}
                    </h3>
                </div>
                <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 rounded-xl text-white shadow-lg">
                    <p className="text-emerald-100 font-medium mb-1">Healthy Stock Items</p>
                    <h3 className="text-3xl font-bold">
                        {items.filter(i => Number(i[qtyKey] || 0) >= 10).length}
                    </h3>
                </div>
            </div>
        </div>
    );
};

export default Analytics;
