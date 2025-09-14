const Restaurant = require('../models/Restaurant');
const mongoose = require('mongoose');
const User = require('../models/User');

//Booking Staff
exports.getAvailableRestaurants = async (req, res) => {
    try {
        const assignedRestaurants = await User.find({ role: 'Booking Staff' }).distinct('restaurantId');
        const availableRestaurants = await Restaurant.find({
            _id: { $nin: assignedRestaurants }
        }).sort({ name: 1 });

        res.json(availableRestaurants);
    } catch (err) {
        console.error("❌ [SERVER] Lỗi lấy danh sách nhà hàng còn trống:", err.message);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
};
//Booking Staff

exports.getAllRestaurants = async (req, res) => {
    try {
        const restaurants = await Restaurant.find().sort({ createdDate: -1 });
        res.json(restaurants);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi khi lấy danh sách', error: err.message });
    }
};

exports.createRestaurant = async (req, res) => {
    try {
        const newRestaurant = new Restaurant(req.body);
        const saved = await newRestaurant.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ message: 'Lỗi khi tạo mới', error: err.message });
    }
};

exports.updateRestaurant = async (req, res) => {
    try {
        const updated = await Restaurant.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updated) return res.status(404).json({ message: 'Không tìm thấy nhà hàng' });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ message: 'Lỗi khi cập nhật', error: err.message });
    }
};

exports.deleteRestaurant = async (req, res) => {
    try {
        const deleted = await Restaurant.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ message: 'Không tìm thấy nhà hàng để xoá' });
        res.json({ message: 'Đã xoá thành công' });
    } catch (err) {
        res.status(400).json({ message: 'Lỗi khi xoá', error: err.message });
    }
};

exports.getTopRatedRestaurants = async (req, res) => {
    try {
        const topRestaurants = await Restaurant.find()
            .sort({ rating: -1, reviewCount: -1 })
            .limit(3);
        res.json(topRestaurants);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

//Admin
exports.getAllRestaurantsAdmin = async (req, res) => {
    try {
        const { type, status } = req.query;
        const filter = {};

        if (type && type !== 'all') {
            filter.type = type;
        }

        if (status && status !== 'all') {
            filter.status = status;
        }

        const restaurants = await Restaurant.find(filter).sort({ createdDate: -1 });
        res.json(restaurants);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi khi lấy danh sách', error: err.message });
    }
};

// Admin - Create restaurant
exports.createRestaurantAdmin = async (req, res) => {
    try {
        const restaurantData = {
            ...req.body,
            createdDate: new Date()
        };

        const newRestaurant = new Restaurant(restaurantData);
        const saved = await newRestaurant.save();
        res.status(201).json({
            message: 'Đã thêm quán mới thành công',
            restaurant: saved
        });
    } catch (err) {
        res.status(400).json({ message: 'Lỗi khi tạo mới', error: err.message });
    }
};

// Admin - Update restaurant
exports.updateRestaurantAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'ID không hợp lệ' });
        }

        const updated = await Restaurant.findByIdAndUpdate(
            id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!updated) {
            return res.status(404).json({ message: 'Không tìm thấy nhà hàng' });
        }

        res.json({
            message: 'Đã cập nhật thông tin quán thành công',
            restaurant: updated
        });
    } catch (err) {
        res.status(400).json({ message: 'Lỗi khi cập nhật', error: err.message });
    }
};

// Admin - Delete restaurant
exports.deleteRestaurantAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'ID không hợp lệ' });
        }

        const deleted = await Restaurant.findByIdAndDelete(id);

        if (!deleted) {
            return res.status(404).json({ message: 'Không tìm thấy nhà hàng để xóa' });
        }

        res.json({ message: 'Đã xóa quán thành công' });
    } catch (err) {
        res.status(400).json({ message: 'Lỗi khi xóa', error: err.message });
    }
};

// Admin - Toggle restaurant status
exports.toggleRestaurantStatus = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'ID không hợp lệ' });
        }

        const restaurant = await Restaurant.findById(id);

        if (!restaurant) {
            return res.status(404).json({ message: 'Không tìm thấy nhà hàng' });
        }

        const newStatus = restaurant.status === 'visible' ? 'hidden' : 'visible';

        const updated = await Restaurant.findByIdAndUpdate(
            id,
            { status: newStatus },
            { new: true }
        );

        res.json({
            message: `Đã ${newStatus === 'visible' ? 'hiển thị' : 'ẩn'} quán thành công`,
            restaurant: updated
        });
    } catch (err) {
        res.status(400).json({ message: 'Lỗi khi thay đổi trạng thái', error: err.message });
    }
};
//Dashoboard
//...