const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
    name: { type: String, required: true },
    area: { type: String, required: true },
    type: { type: String, enum: ['cafe', 'restaurant'], required: true },
    status: { type: String, enum: ['visible', 'hidden'], default: 'visible' },
    image: { type: String },
    phone: { type: String },
    description: { type: String },
    address: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    createdDate: { type: Date, default: Date.now },
    open: { type: String },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
});

module.exports = mongoose.model('Restaurant', restaurantSchema);
