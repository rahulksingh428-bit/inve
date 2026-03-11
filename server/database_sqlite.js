const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// Database file path
const dbPath = process.env.DATABASE_URL || path.join(dataDir, 'inventory.db');
const db = new sqlite3.Database(dbPath);

console.log(`🔌 Initializing SQLite database at ${dbPath}`);

// Helper for Promisified queries
const query = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

const run = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve({ id: this.lastID, changes: this.changes });
        });
    });
};

const get = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
};

// Initialization logic
const initDb = () => {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            try {
                // 1. Inventory Table
                db.run(`CREATE TABLE IF NOT EXISTS inventory (
                    id INTEGER PRIMARY KEY,
                    data TEXT NOT NULL,
                    partNumber TEXT,
                    name TEXT,
                    category TEXT,
                    quantity REAL,
                    price REAL,
                    status TEXT DEFAULT 'Verified'
                )`);

                // 2. History Table
                db.run(`CREATE TABLE IF NOT EXISTS history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL,
                    type TEXT NOT NULL,
                    itemName TEXT,
                    itemPartNumber TEXT,
                    quantity REAL,
                    details TEXT,
                    user TEXT,
                    raw TEXT
                )`);

                // 3. Warehouse Stock Table
                db.run(`CREATE TABLE IF NOT EXISTS warehouse_stock (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    itemId INTEGER,
                    source TEXT,
                    location TEXT,
                    quantity REAL,
                    date TEXT,
                    reference TEXT,
                    trackingId TEXT,
                    courierCode TEXT,
                    status TEXT,
                    raw TEXT
                )`);

                // 4. Units Table
                db.run(`CREATE TABLE IF NOT EXISTS units (
                    name TEXT PRIMARY KEY,
                    phone TEXT
                )`);

                // 5. Users Table
                db.run(`CREATE TABLE IF NOT EXISTS users (
                    username TEXT PRIMARY KEY,
                    password TEXT NOT NULL,
                    role TEXT DEFAULT 'User',
                    phone TEXT
                )`);

                // 6. Vendors Table
                db.run(`CREATE TABLE IF NOT EXISTS vendors (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    address TEXT,
                    gstin TEXT,
                    phone TEXT,
                    email TEXT,
                    contactPerson TEXT,
                    raw TEXT
                )`);

                // 7. Purchase Orders Table
                db.run(`CREATE TABLE IF NOT EXISTS purchase_orders (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    orderId TEXT UNIQUE,
                    date TEXT,
                    vendorId INTEGER,
                    vendorName TEXT,
                    subtotal REAL,
                    taxAmount REAL,
                    total REAL,
                    status TEXT,
                    items_json TEXT,
                    raw TEXT
                )`);

                // 8. Settings Table
                db.run(`CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT
                )`);

                // 9. Company Profile Table
                db.run(`CREATE TABLE IF NOT EXISTS company_profile (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    name TEXT,
                    address TEXT,
                    gstin TEXT,
                    phone TEXT,
                    email TEXT,
                    logo TEXT
                )`);

                // Default Admin User
                db.run(`INSERT OR IGNORE INTO users (username, password, role) VALUES ('admin', 'admin', 'Admin')`, (err) => {
                    if (err) console.error('Error creating default admin:', err);
                    console.log('✅ Database schema initialized.');
                    resolve();
                });
            } catch (e) {
                reject(e);
            }
        });
    });
};

const ready = initDb();

// ===== EXPORTED API FUNCTIONS =====

const getDatabaseStats = async () => {
    await ready;
    try {
        const inv = await get(`SELECT COUNT(*) as count FROM inventory`);
        const hist = await get(`SELECT COUNT(*) as count FROM history`);
        const warehouse = await get(`SELECT COUNT(*) as count FROM warehouse_stock`);
        const userCount = await get(`SELECT COUNT(*) as count FROM users`);

        let size = 0;
        if (fs.existsSync(dbPath)) size = fs.statSync(dbPath).size;

        return {
            inventory: inv.count,
            history: hist.count,
            warehouse: warehouse.count,
            users: userCount.count,
            size_bytes: size
        };
    } catch (e) {
        console.error(e);
        return { inventory: 0, history: 0, warehouse: 0, users: 0, size_bytes: 0 };
    }
};

const getAllInventory = async () => {
    await ready;
    const rows = await query(`SELECT data FROM inventory`);
    return rows.map(r => JSON.parse(r.data));
};

const saveInventory = async (items) => {
    await ready;
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run('DELETE FROM inventory', (err) => {
                if (err) return reject(err);
            });
            const stmt = db.prepare(`INSERT INTO inventory (id, data, partNumber, name, category, quantity, price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
            let hasError = false;
            items.forEach(item => {
                const data = JSON.stringify(item);
                const pn = item.partNumber || item['Part Number'] || '';
                const name = item.name || item.Name || '';
                const cat = item.category || item.Category || '';
                const qty = Number(item.stock || item.quantity || item.Quantity || 0);
                const price = Number(item.price || item.Price || 0);
                const status = item.status || 'Verified';
                stmt.run(item.id, data, pn, name, cat, qty, price, status, (err) => {
                    if (err && !hasError) {
                        hasError = true;
                        reject(err);
                    }
                });
            });
            stmt.finalize((err) => {
                if (err) {
                    if (!hasError) reject(err);
                } else {
                    if (!hasError) resolve();
                }
            });
        });
    });
};

const getAllHistory = async () => {
    await ready;
    const rows = await query(`SELECT raw FROM history ORDER BY id DESC`);
    return rows.map(r => JSON.parse(r.raw));
};

const saveHistory = async (entries) => {
    await ready;
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run('DELETE FROM history');
            const stmt = db.prepare(`INSERT INTO history (date, type, itemName, itemPartNumber, quantity, details, user, raw) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
            let hasError = false;
            entries.forEach(e => {
                stmt.run(e.date, e.type, e.itemName, e.itemPartNumber, e.quantity, e.details, e.user, JSON.stringify(e), (err) => {
                    if (err && !hasError) {
                        hasError = true;
                        reject(err);
                    }
                });
            });
            stmt.finalize(err => {
                if (err) {
                    if (!hasError) reject(err);
                } else {
                    if (!hasError) resolve();
                }
            });
        });
    });
};

const getAllWarehouseStock = async () => {
    await ready;
    const rows = await query(`SELECT raw FROM warehouse_stock`);
    return rows.map(r => JSON.parse(r.raw));
};

const saveWarehouseStock = async (stock) => {
    await ready;
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run('DELETE FROM warehouse_stock');
            const stmt = db.prepare(`INSERT INTO warehouse_stock (itemId, source, location, quantity, date, reference, trackingId, courierCode, status, raw) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
            let hasError = false;
            stock.forEach(s => {
                stmt.run(s.itemId, s.source, s.location, s.quantity, s.date, s.reference, s.trackingId, s.courierCode, s.status, JSON.stringify(s), (err) => {
                    if (err && !hasError) {
                        hasError = true;
                        reject(err);
                    }
                });
            });
            stmt.finalize(err => {
                if (err) {
                    if (!hasError) reject(err);
                } else {
                    if (!hasError) resolve();
                }
            });
        });
    });
};

const getAllUsers = async () => {
    await ready;
    const rows = await query(`SELECT * FROM users`);
    return rows;
};

const saveUsers = async (users) => {
    await ready;
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run('DELETE FROM users');
            const stmt = db.prepare(`INSERT INTO users (username, password, role, phone) VALUES (?, ?, ?, ?)`);
            let hasError = false;
            users.forEach(u => {
                stmt.run(u.username, u.password, u.role, u.phone || '', (err) => {
                    if (err && !hasError) {
                        hasError = true;
                        reject(err);
                    }
                });
            });
            stmt.finalize(err => {
                if (err) {
                    if (!hasError) reject(err);
                } else {
                    if (!hasError) resolve();
                }
            });
        });
    });
};

const getTrackingHistory = async () => {
    await ready;
    const res = await get(`SELECT value FROM settings WHERE key = 'tracking_history'`);
    return res ? JSON.parse(res.value) : {};
};

const saveTrackingHistory = async (history) => {
    await ready;
    await run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('tracking_history', ?)`, [JSON.stringify(history)]);
};

const getSetting = async (key) => {
    await ready;
    const res = await get(`SELECT value FROM settings WHERE key = ?`, [key]);
    return res ? res.value : null;
};

const saveSetting = async (key, value) => {
    await ready;
    await run(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`, [key, String(value)]);
};

const getAllVendors = async () => {
    await ready;
    const rows = await query(`SELECT raw FROM vendors`);
    return rows.map(r => JSON.parse(r.raw));
};

const saveVendors = async (vendors) => {
    await ready;
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run('DELETE FROM vendors');
            const stmt = db.prepare(`INSERT INTO vendors (name, address, gstin, phone, email, contactPerson, raw) VALUES (?, ?, ?, ?, ?, ?, ?)`);
            let hasError = false;
            vendors.forEach(v => {
                stmt.run(v.name, v.address, v.gstin, v.phone, v.email, v.contactPerson, JSON.stringify(v), (err) => {
                    if (err && !hasError) {
                        hasError = true;
                        reject(err);
                    }
                });
            });
            stmt.finalize(err => {
                if (err) {
                    if (!hasError) reject(err);
                } else {
                    if (!hasError) resolve();
                }
            });
        });
    });
};

const getAllPurchaseOrders = async () => {
    await ready;
    const rows = await query(`SELECT raw FROM purchase_orders`);
    return rows.map(r => JSON.parse(r.raw));
};

const savePurchaseOrders = async (orders) => {
    await ready;
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run('DELETE FROM purchase_orders');
            const stmt = db.prepare(`INSERT INTO purchase_orders (orderId, date, vendorId, vendorName, subtotal, taxAmount, total, status, items_json, raw) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
            let hasError = false;
            orders.forEach(o => {
                stmt.run(o.orderId, o.date, o.vendorId, o.vendorName, o.subtotal, o.taxAmount, o.total, o.status, JSON.stringify(o.items), JSON.stringify(o), (err) => {
                    if (err && !hasError) {
                        hasError = true;
                        reject(err);
                    }
                });
            });
            stmt.finalize(err => {
                if (err) {
                    if (!hasError) reject(err);
                } else {
                    if (!hasError) resolve();
                }
            });
        });
    });
};

const getCompanyProfile = async () => {
    await ready;
    const res = await get(`SELECT * FROM company_profile WHERE id = 1`);
    return res || { name: '', address: '', gstin: '', phone: '', email: '' };
};

const saveCompanyProfile = async (profile) => {
    await ready;
    await run(`INSERT OR REPLACE INTO company_profile (id, name, address, gstin, phone, email, logo) VALUES (1, ?, ?, ?, ?, ?, ?)`,
        [profile.name, profile.address, profile.gstin, profile.phone, profile.email, profile.logo]);
};

// Units list (special case)
const getAllUnits = async () => {
    await ready;
    const rows = await query(`SELECT * FROM units`);
    return rows;
};

const saveUnits = async (units) => {
    await ready;
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run('DELETE FROM units');
            const stmt = db.prepare(`INSERT INTO units (name, phone) VALUES (?, ?)`);
            let hasError = false;
            units.forEach(u => {
                stmt.run(u.name, u.phone || '', (err) => {
                    if (err && !hasError) {
                        hasError = true;
                        reject(err);
                    }
                });
            });
            stmt.finalize(err => {
                if (err) {
                    if (!hasError) reject(err);
                } else {
                    if (!hasError) resolve();
                }
            });
        });
    });
}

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
