const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
// Import the database module - common for both attempts
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
    origin: '*' // Allow all origins in development to prevent connectivity issues
}));
app.use(express.json({ limit: '50mb' }));

// --- GRAPHQL INTEGRATION ---
const { graphqlHTTP } = require('express-graphql');
const schema = require('./schema/schema');

app.use('/graphql', graphqlHTTP({
    schema: schema,
    graphiql: true, // Enable GraphiQL UI
}));

// Health check
// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Backend server is running',
        database: 'MongoDB',
        mode: 'Full-JSON-Lossless'
    });
});

// ===== INVENTORY ENDPOINTS =====
app.get('/api/inventory', async (req, res) => {
    try {
        const inventory = await db.getAllInventory();
        res.json(inventory);
    } catch (error) {
        console.error('Error fetching inventory:', error);
        res.status(500).json({ error: 'Failed to fetch inventory' });
    }
});

app.post('/api/inventory', async (req, res) => {
    try {
        const { items } = req.body;
        await db.saveInventory(items);
        res.json({ success: true, message: 'Inventory saved successfully' });
    } catch (error) {
        console.error('Error saving inventory:', error);
        res.status(500).json({ error: 'Failed to save inventory' });
    }
});

// ===== HISTORY ENDPOINTS =====
app.get('/api/history', async (req, res) => {
    try {
        const history = await db.getAllHistory();
        res.json(history);
    } catch (error) {
        console.error('Error fetching history:', error);
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

app.post('/api/history', async (req, res) => {
    try {
        const { entries } = req.body;
        await db.saveHistory(entries);
        res.json({ success: true, message: 'History saved successfully' });
    } catch (error) {
        console.error('Error saving history:', error);
        res.status(500).json({ error: 'Failed to save history' });
    }
});

// ===== WAREHOUSE ENDPOINTS =====
app.get('/api/warehouse', async (req, res) => {
    try {
        const stock = await db.getAllWarehouseStock();
        res.json(stock);
    } catch (error) {
        console.error('Error fetching warehouse stock:', error);
        res.status(500).json({ error: 'Failed to fetch warehouse stock' });
    }
});

app.post('/api/warehouse', async (req, res) => {
    try {
        const { stock } = req.body;
        await db.saveWarehouseStock(stock);
        res.json({ success: true, message: 'Warehouse stock saved successfully' });
    } catch (error) {
        console.error('Error saving warehouse stock:', error);
        res.status(500).json({ error: 'Failed to save warehouse stock' });
    }
});

// ===== USERS ENDPOINTS =====
app.get('/api/users', async (req, res) => {
    try {
        const users = await db.getAllUsers();
        res.json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

app.post('/api/users', async (req, res) => {
    try {
        const { users } = req.body;
        await db.saveUsers(users);
        res.json({ success: true, message: 'Users saved successfully' });
    } catch (error) {
        console.error('Error saving users:', error);
        res.status(500).json({ error: 'Failed to save users' });
    }
});

// ===== TRACKING HISTORY ENDPOINTS =====
app.get('/api/tracking', async (req, res) => {
    try {
        const tracking = await db.getTrackingHistory();
        res.json(tracking);
    } catch (error) {
        console.error('Error fetching tracking history:', error);
        res.status(500).json({ error: 'Failed to fetch tracking history' });
    }
});

app.post('/api/tracking', async (req, res) => {
    try {
        const { history } = req.body;
        await db.saveTrackingHistory(history);
        res.json({ success: true, message: 'Tracking history saved successfully' });
    } catch (error) {
        console.error('Error saving tracking history:', error);
        res.status(500).json({ error: 'Failed to save tracking history' });
    }
});

// ===== SETTINGS ENDPOINTS =====
app.get('/api/settings/:key', async (req, res) => {
    try {
        const value = await db.getSetting(req.params.key);
        res.json({ value });
    } catch (error) {
        console.error('Error fetching setting:', error);
        res.status(500).json({ error: 'Failed to fetch setting' });
    }
});

app.post('/api/settings', async (req, res) => {
    try {
        const { key, value } = req.body;
        await db.saveSetting(key, value);
        res.json({ success: true, message: 'Setting saved successfully' });
    } catch (error) {
        console.error('Error saving setting:', error);
        res.status(500).json({ error: 'Failed to save setting' });
    }
});

// ===== ADMIN/DB ENDPOINTS =====
app.get('/api/admin/stats', async (req, res) => {
    try {
        const stats = await db.getDatabaseStats();
        res.json(stats);
    } catch (error) {
        console.error('Error fetching db stats:', error);
        res.status(500).json({ error: 'Failed to fetch database stats' });
    }
});

// app.get('/api/admin/backup', (req, res) => {
//     try {
//         const dbPath = process.env.DATABASE_URL || './data/inventory.db';
//         res.download(dbPath, 'inventory_backup.db');
//     } catch (error) {
//         console.error('Error downloading backup:', error);
//         res.status(500).json({ error: 'Failed to download backup' });
//     }
// });

app.post('/api/sync', async (req, res) => {
    try {
        const { inventory, history, warehouseStock, users, trackingHistory, settings } = req.body;

        if (inventory) await db.saveInventory(inventory);
        if (history) await db.saveHistory(history);
        if (warehouseStock) await db.saveWarehouseStock(warehouseStock);
        if (users) await db.saveUsers(users);
        if (trackingHistory) await db.saveTrackingHistory(trackingHistory);
        if (settings) {
            for (const [key, value] of Object.entries(settings)) {
                await db.saveSetting(key, value);
            }
        }

        res.json({ success: true, message: 'All data synced successfully' });
    } catch (error) {
        console.error('Error syncing data:', error);
        res.status(500).json({ error: 'Failed to sync data' });
    }
});

// Start server
const server = app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════╗
║   🚀 INVENTORY BACKEND SERVER RUNNING     ║
╠════════════════════════════════════════════╣
║   Port: ${PORT}                              ║
║   Database: MongoDB                        ║
║   Status: ✅ Ready                          ║
╚════════════════════════════════════════════╝
    `);
});

server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
        console.error(`❌  Port ${PORT} is already in use.`);
        console.error('Please close the other server process and try again.');
        process.exit(1);
    } else {
        console.error('SERVER ERROR:', e);
        process.exit(1);
    }
});
