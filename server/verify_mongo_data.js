const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');

// Define simplified schemas for verification (reading only)
const inventorySchema = new mongoose.Schema({ id: Number, name: String, quantity: Number });
const Inventory = mongoose.model('Inventory', inventorySchema);

const userSchema = new mongoose.Schema({ username: String });
const User = mongoose.model('User', userSchema);

const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/inventory';

async function verify() {
    console.log('🔍 Connecting to MongoDB for verification...');
    try {
        await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 5000 });
        console.log('✅ Connected.');

        // 1. Count Inventory
        const invCount = await Inventory.countDocuments();
        console.log(`\n📦 Inventory Items: ${invCount}`);

        if (invCount > 0) {
            const sample = await Inventory.findOne();
            console.log('   Sample Item:', JSON.stringify(sample.toJSON(), null, 2));
        }

        // 2. Count Users
        const userCount = await User.countDocuments();
        console.log(`\n👥 Users: ${userCount}`);

        // List collections to ensure everything is there
        const collections = await mongoose.connection.db.listCollections().toArray();
        console.log('\n📂 Collections found in DB:');
        collections.forEach(c => console.log(`   - ${c.name}`));

        console.log('\n✨ Verification complete.');

    } catch (e) {
        console.error('❌ Verification failed:', e);
    } finally {
        await mongoose.disconnect();
        console.log('👋 Disconnected.');
    }
}

verify();
