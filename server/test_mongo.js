const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
console.log('Mongoose loaded.');
const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/inventory';

async function test() {
    try {
        await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 2000 });
        console.log('Connected to Mongo.');
        await mongoose.disconnect();
        console.log('Disconnected.');
    } catch (e) {
        console.error('Mongo Error:', e);
    }
}
test();
