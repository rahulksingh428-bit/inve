const fs = require('fs');
const path = require('path');
const db = require('./database');

const jsonPath = path.join(__dirname, 'data', 'inventory.json');

async function migrate() {
    console.log('🚀 Starting Data Migration: JSON ➡️ SQLite');

    if (!fs.existsSync(jsonPath)) {
        console.log('❌ No inventory.json found. Skipping migration.');
        return;
    }

    try {
        const raw = fs.readFileSync(jsonPath, 'utf8');
        const data = JSON.parse(raw);

        console.log(`📦 Found ${data.inventory?.length || 0} items in inventory.`);

        if (data.inventory) await db.saveInventory(data.inventory);
        if (data.history) await db.saveHistory(data.history);
        if (data.warehouse_stock) await db.saveWarehouseStock(data.warehouse_stock);
        if (data.users) await db.saveUsers(data.users);
        if (data.vendors) await db.saveVendors(data.vendors);
        if (data.purchase_orders) await db.savePurchaseOrders(data.purchase_orders);
        if (data.company_profile) await db.saveCompanyProfile(data.company_profile);
        if (data.units) await db.saveUnits(data.units);

        if (data.settings) {
            for (const [key, value] of Object.entries(data.settings)) {
                await db.saveSetting(key, value);
            }
        }

        if (data.tracking_history) {
            await db.saveTrackingHistory(data.tracking_history);
        }

        console.log('✅ Migration COMPLETED successfully!');

        // Backup the JSON file
        const backupPath = `${jsonPath}.bak`;
        fs.renameSync(jsonPath, backupPath);
        console.log(`📂 Original JSON backed up to: ${backupPath}`);

    } catch (e) {
        console.error('❌ Migration FAILED:', e);
    }
}

migrate();
