const mongoose = require('mongoose');

const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/inventory';

// --- SCHEMAS ---

const inventorySchema = new mongoose.Schema({
    id: { type: Number, unique: true },
    data: String, // Original item JSON
    partNumber: String,
    name: String,
    category: String,
    quantity: Number,
    price: Number,
    status: { type: String, default: 'Verified' }
});

const historySchema = new mongoose.Schema({
    date: String,
    type: String,
    itemName: String,
    itemPartNumber: String,
    quantity: Number,
    details: String,
    user: String,
    raw: String // Original history entry JSON
});

const warehouseStockSchema = new mongoose.Schema({
    itemId: Number,
    source: String,
    location: String,
    quantity: Number,
    date: String,
    reference: String,
    trackingId: String,
    courierCode: String,
    status: String,
    raw: String // Original stock JSON
});

const unitSchema = new mongoose.Schema({
    name: { type: String, unique: true },
    phone: String
});

const userSchema = new mongoose.Schema({
    username: { type: String, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'User' },
    phone: String
});

const vendorSchema = new mongoose.Schema({
    name: String,
    address: String,
    gstin: String,
    phone: String,
    email: String,
    contactPerson: String,
    raw: String
});

const purchaseOrderSchema = new mongoose.Schema({
    orderId: { type: String, unique: true },
    date: String,
    vendorId: String, // Kept for reference, though usually ObjectId in pure Mongo
    vendorName: String,
    subtotal: Number,
    taxAmount: Number,
    total: Number,
    status: String,
    items_json: String,
    raw: String
});

const settingsSchema = new mongoose.Schema({
    key: { type: String, unique: true },
    value: String
});

const companyProfileSchema = new mongoose.Schema({
    _id: { type: Number, default: 1 }, // Singleton profile
    name: String,
    address: String,
    gstin: String,
    phone: String,
    email: String,
    logo: String
});

// --- MODELS ---

const Inventory = mongoose.model('Inventory', inventorySchema);
const History = mongoose.model('History', historySchema);
const WarehouseStock = mongoose.model('WarehouseStock', warehouseStockSchema);
const Unit = mongoose.model('Unit', unitSchema);
const User = mongoose.model('User', userSchema);
const Vendor = mongoose.model('Vendor', vendorSchema);
const PurchaseOrder = mongoose.model('PurchaseOrder', purchaseOrderSchema);
const Setting = mongoose.model('Setting', settingsSchema);
const CompanyProfile = mongoose.model('CompanyProfile', companyProfileSchema);

// --- INITIALIZATION ---

let isConnected = false;

const initDb = async () => {
    if (isConnected) return;
    try {
        await mongoose.connect(mongoUrl, {
            serverSelectionTimeoutMS: 5000
        });
        isConnected = true;
        console.log(`🔌 Connected to MongoDB at ${mongoUrl}`);

        // Initialize default admin if not exists
        const admin = await User.findOne({ username: 'admin' });
        if (!admin) {
            await User.create({ username: 'admin', password: 'admin', role: 'Admin' });
            console.log('✅ Default admin user created.');
        }

        // Initialize Company Profile if not exists
        const profile = await CompanyProfile.findById(1);
        if (!profile) {
            await CompanyProfile.create({ _id: 1, name: 'Your Company Name' });
        }

    } catch (err) {
        console.error('❌ MongoDB connection error:', err.message);
        console.log('⚠️ Running in offline mode (Database not connected)');
    }
};

const ready = initDb();

// ===== EXPORTED API FUNCTIONS =====

const getDatabaseStats = async () => {
    await ready;
    try {
        const [inv, hist, warehouse, users] = await Promise.all([
            Inventory.countDocuments(),
            History.countDocuments(),
            WarehouseStock.countDocuments(),
            User.countDocuments()
        ]);

        // MongoDB stats usually require admin command or db.stats(), keeping simple count here
        // Size is harder to get per collection easily without specialized commands, leaving as 0 or mock
        return {
            inventory: inv,
            history: hist,
            warehouse: warehouse,
            users: users,
            size_bytes: 0 // Placeholder
        };
    } catch (e) {
        console.error(e);
        return { inventory: 0, history: 0, warehouse: 0, users: 0, size_bytes: 0 };
    }
};

const getAllInventory = async () => {
    await ready;
    if (!isConnected) return [];
    try {
        const items = await Inventory.find({});
        return items.map(i => JSON.parse(i.data));
    } catch (e) { console.error(e); return []; }
};

const saveInventory = async (items) => {
    await ready;
    if (!isConnected) return;
    try {
        // Bulk replace strategy to match previous behavior
        await Inventory.deleteMany({});

        const docs = items.map(item => ({
            id: item.id,
            data: JSON.stringify(item),
            partNumber: item.partNumber || item['Part Number'] || '',
            name: item.name || item.Name || '',
            category: item.category || item.Category || '',
            quantity: Number(item.stock || item.quantity || item.Quantity || 0),
            price: Number(item.price || item.Price || 0),
            status: item.status || 'Verified'
        }));

        if (docs.length > 0) {
            await Inventory.insertMany(docs);
        }
    } catch (e) { console.error(e); }
};

const getAllHistory = async () => {
    await ready;
    if (!isConnected) return [];
    try {
        const items = await History.find({}).sort({ _id: -1 }); // Implicitly sorted by creation time via _id or add explicit date sort if preferred
        return items.map(i => JSON.parse(i.raw));
    } catch (e) { console.error(e); return []; }
};

const saveHistory = async (entries) => {
    await ready;
    if (!isConnected) return;
    try {
        await History.deleteMany({});

        const docs = entries.map(e => ({
            date: e.date,
            type: e.type,
            itemName: e.itemName,
            itemPartNumber: e.itemPartNumber,
            quantity: e.quantity,
            details: e.details,
            user: e.user,
            raw: JSON.stringify(e)
        }));

        if (docs.length > 0) {
            await History.insertMany(docs);
        }
    } catch (e) { console.error(e); }
};

const getAllWarehouseStock = async () => {
    await ready;
    if (!isConnected) return [];
    try {
        const items = await WarehouseStock.find({});
        return items.map(i => JSON.parse(i.raw));
    } catch (e) { console.error(e); return []; }
};

const saveWarehouseStock = async (stock) => {
    await ready;
    if (!isConnected) return;
    try {
        await WarehouseStock.deleteMany({});

        const docs = stock.map(s => ({
            itemId: s.itemId,
            source: s.source,
            location: s.location,
            quantity: s.quantity,
            date: s.date,
            reference: s.reference,
            trackingId: s.trackingId,
            courierCode: s.courierCode,
            status: s.status,
            raw: JSON.stringify(s)
        }));

        if (docs.length > 0) {
            await WarehouseStock.insertMany(docs);
        }
    } catch (e) { console.error(e); }
};

const getAllUsers = async () => {
    await ready;
    if (!isConnected) return [];
    try {
        return await User.find({}, { _id: 0, __v: 0 }); // Return clean objects
    } catch (e) { console.error(e); return []; }
};

const saveUsers = async (users) => {
    await ready;
    if (!isConnected) return;
    try {
        await User.deleteMany({});
        // We might want to keep robust validation, but for now trusting input as before
        if (users.length > 0) {
            await User.insertMany(users);
        }
    } catch (e) { console.error(e); }
};

const getTrackingHistory = async () => {
    await ready;
    if (!isConnected) return {};
    try {
        const setting = await Setting.findOne({ key: 'tracking_history' });
        return setting ? JSON.parse(setting.value) : {};
    } catch (e) { console.error(e); return {}; }
};

const saveTrackingHistory = async (history) => {
    await ready;
    if (!isConnected) return;
    try {
        await Setting.findOneAndUpdate(
            { key: 'tracking_history' },
            { value: JSON.stringify(history) },
            { upsert: true, new: true }
        );
    } catch (e) { console.error(e); }
};

const getSetting = async (key) => {
    await ready;
    if (!isConnected) return null;
    try {
        const setting = await Setting.findOne({ key });
        return setting ? setting.value : null;
    } catch (e) { console.error(e); return null; }
};

const saveSetting = async (key, value) => {
    await ready;
    if (!isConnected) return;
    try {
        await Setting.findOneAndUpdate(
            { key },
            { value: String(value) },
            { upsert: true, new: true }
        );
    } catch (e) { console.error(e); }
};

const getAllVendors = async () => {
    await ready;
    if (!isConnected) return [];
    try {
        const items = await Vendor.find({});
        return items.map(i => JSON.parse(i.raw));
    } catch (e) { console.error(e); return []; }
};

const saveVendors = async (vendors) => {
    await ready;
    if (!isConnected) return;
    try {
        await Vendor.deleteMany({});

        const docs = vendors.map(v => ({
            name: v.name,
            address: v.address,
            gstin: v.gstin,
            phone: v.phone,
            email: v.email,
            contactPerson: v.contactPerson,
            raw: JSON.stringify(v)
        }));

        if (docs.length > 0) {
            await Vendor.insertMany(docs);
        }
    } catch (e) { console.error(e); }
};

const getAllPurchaseOrders = async () => {
    await ready;
    if (!isConnected) return [];
    try {
        const items = await PurchaseOrder.find({});
        return items.map(i => JSON.parse(i.raw));
    } catch (e) { console.error(e); return []; }
};

const savePurchaseOrders = async (orders) => {
    await ready;
    if (!isConnected) return;
    try {
        await PurchaseOrder.deleteMany({});

        const docs = orders.map(o => ({
            orderId: o.orderId,
            date: o.date,
            vendorId: o.vendorId,
            vendorName: o.vendorName,
            subtotal: o.subtotal,
            taxAmount: o.taxAmount,
            total: o.total,
            status: o.status,
            items_json: JSON.stringify(o.items),
            raw: JSON.stringify(o)
        }));

        if (docs.length > 0) {
            await PurchaseOrder.insertMany(docs);
        }
    } catch (e) { console.error(e); }
};

const getCompanyProfile = async () => {
    await ready;
    if (!isConnected) return { name: '', address: '', gstin: '', phone: '', email: '' };
    try {
        const profile = await CompanyProfile.findById(1);
        return profile || { name: '', address: '', gstin: '', phone: '', email: '' };
    } catch (e) { console.error(e); return { name: '', address: '', gstin: '', phone: '', email: '' }; }
};

const saveCompanyProfile = async (profile) => {
    await ready;
    if (!isConnected) return;
    try {
        await CompanyProfile.findOneAndUpdate(
            { _id: 1 },
            profile,
            { upsert: true, new: true }
        );
    } catch (e) { console.error(e); }
};

// Units
const getAllUnits = async () => {
    await ready;
    if (!isConnected) return [];
    try {
        return await Unit.find({}, { _id: 0, __v: 0 });
    } catch (e) { console.error(e); return []; }
};

const saveUnits = async (units) => {
    await ready;
    if (!isConnected) return;
    try {
        await Unit.deleteMany({});
        if (units.length > 0) {
            await Unit.insertMany(units);
        }
    } catch (e) { console.error(e); }
};

module.exports = {
    ready,
    getDatabaseStats,
    getAllInventory,
    saveInventory,
    getAllHistory,
    saveHistory,
    getAllWarehouseStock,
    saveWarehouseStock,
    getAllUsers,
    saveUsers,
    getTrackingHistory,
    saveTrackingHistory,
    getSetting,
    saveSetting,
    getAllVendors,
    saveVendors,
    getAllPurchaseOrders,
    savePurchaseOrders,
    getCompanyProfile,
    saveCompanyProfile,
    getAllUnits,
    saveUnits
};
