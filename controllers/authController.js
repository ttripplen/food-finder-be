const User = require('../models/User');
const bcrypt = require('bcryptjs');
const generateToken = require('../utils/generateToken');
const mongoose = require('mongoose');

exports.register = async (req, res) => {
    const { email, phone, username, placeDefault, password } = req.body;


    try {
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'Email đã tồn tại' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            email,
            phone,
            username,
            placeDefault,
            password: hashedPassword,
            role: 'Customer',
        });


        res.status(201).json({
            _id: newUser._id,
            email,
            phone,
            username,
            placeDefault,
            role: newUser.role,
            token: generateToken(newUser._id),
        });
    } catch (err) {
        console.error("❌ [SERVER] Đăng ký thất bại:", err.message);
        res.status(500).json({ message: 'Đăng ký thất bại', error: err.message });
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;

    // 🔧 THÊM LOG DEBUG

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Email không đúng' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Mật khẩu sai' });
        }

        const token = generateToken(user._id);

        const responseData = {
            _id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            restaurantId: user.restaurantId, 
            avatar: user.avatar,
            token: token
        };


        res.json(responseData);

    } catch (err) {
        console.error("❌ [BACKEND] Login error:", err.message);
        res.status(500).json({ message: 'Đăng nhập thất bại', error: err.message });
    }
};

exports.getUserById = async (req, res) => {
    try {
        const { userId } = req.params;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({
            _id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            restaurantId: user.restaurantId,
            avatar: user.avatar
        });

    } catch (err) {
        console.error("❌ [BACKEND] Get user error:", err.message);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};