const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');

const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/inventory';

const inventorySchema = new mongoose.Schema({
    id: Number,
    name: String,
    partNumber: String,
    quantity: Number,
    category: String
});
const Inventory = mongoose.model('Inventory', inventorySchema);

async function check() {
    console.log('Connecting to MongoDB...');
    try {
        await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 5000 });

        const count = await Inventory.countDocuments();
        console.log(`\n✅ Total Inventory Items in MongoDB: ${count}`);

        if (count > 0) {
            // Get the most recently added items (assuming higher ID = newer, or just list a few)
            // The current schema replaces all items on save, so natural order might depend on the list sent from frontend.
            // We'll show the last 3 items in the collection.
            const items = await Inventory.find().limit(3);

            console.log('\n🔍 First 3 items in the database:');
            items.forEach(item => {
                console.log(`- [${item.partNumber}] ${item.name} (Qty: ${item.quantity})`);
            });
        } else {
            console.log('⚠️ The inventory collection is empty.');
        }

    } catch (e) {
        console.error('❌ Error:', e.message);
    } finally {
        await mongoose.disconnect();
    }
}

check();
