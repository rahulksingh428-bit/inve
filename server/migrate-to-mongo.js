const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const sqliteDB = require('./database_sqlite');
console.log('Loaded database_sqlite');
const mongoDB = require('./database');
console.log('Loaded database');

async function migrate() {
    console.log('🚀 Starting migration from SQLite to MongoDB...');

    try {
        // Wait for both databases to initialize
        await Promise.all([sqliteDB.ready, mongoDB.ready]);
        console.log('✅ Connected to both databases.');

        // 1. Inventory
        console.log('📦 Migrating Inventory...');
        const inventory = await sqliteDB.getAllInventory();
        await mongoDB.saveInventory(inventory);
        console.log(`   - Migrated ${inventory.length} inventory items.`);

        // 2. History
        console.log('📜 Migrating History...');
        const history = await sqliteDB.getAllHistory();
        await mongoDB.saveHistory(history);
        console.log(`   - Migrated ${history.length} history entries.`);

        // 3. Warehouse Stock
        console.log('🏭 Migrating Warehouse Stock...');
        const stock = await sqliteDB.getAllWarehouseStock();
        await mongoDB.saveWarehouseStock(stock);
        console.log(`   - Migrated ${stock.length} stock records.`);

        // 4. Units
        console.log('🏢 Migrating Units...');
        const units = await sqliteDB.getAllUnits();
        await mongoDB.saveUnits(units);
        console.log(`   - Migrated ${units.length} units.`);

        // 5. Users
        console.log('👥 Migrating Users...');
        const users = await sqliteDB.getAllUsers();
        await mongoDB.saveUsers(users);
        console.log(`   - Migrated ${users.length} users.`);

        // 6. Vendors
        console.log('🤝 Migrating Vendors...');
        const vendors = await sqliteDB.getAllVendors();
        await mongoDB.saveVendors(vendors);
        console.log(`   - Migrated ${vendors.length} vendors.`);

        // 7. Purchase Orders
        console.log('🛒 Migrating Purchase Orders...');
        const pos = await sqliteDB.getAllPurchaseOrders();
        await mongoDB.savePurchaseOrders(pos);
        console.log(`   - Migrated ${pos.length} purchase orders.`);

        // 8. Company Profile
        console.log('🏢 Migrating Company Profile...');
        const profile = await sqliteDB.getCompanyProfile();
        await mongoDB.saveCompanyProfile(profile);
        console.log('   - Migrated company profile.');

        // 9. Settings (Tracking History)
        console.log('⚙️ Migrating Settings...');
        const trackingHistory = await sqliteDB.getTrackingHistory();
        if (trackingHistory && Object.keys(trackingHistory).length > 0) {
            await mongoDB.saveTrackingHistory(trackingHistory);
            console.log('   - Migrated tracking history.');
        }

        console.log('\n✨ Migration completed successfully!');
        process.exit(0);

    } catch (error) {
        console.error('\n❌ Migration failed:', error);
        process.exit(1);
    }
}

migrate();
