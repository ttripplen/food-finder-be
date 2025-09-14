const User = require('../models/User');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

exports.getProfile = async (req, res) => {
    const { id } = req.params;

    try {
        const user = await User.findById(id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        res.json(user);
    } catch (err) {
        console.error("❌ [SERVER] Lỗi lấy thông tin người dùng:", err.message);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
};

exports.updateProfile = async (req, res) => {
    const { username, email, phone, birthday, placeDefault, avatar } = req.body;

    try {
        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            {
                username,
                email,
                phone,
                birthday,
                placeDefault,
                avatar,
                lastActivity: new Date(),
            },
            { new: true }
        );

        if (!updatedUser) {
            return res.status(404).json({ message: 'Không tìm thấy người dùng để cập nhật' });
        }

        res.json(updatedUser);
    } catch (err) {
        console.error("❌ [SERVER] Lỗi update profile:", err.message);
        res.status(500).json({ message: 'Cập nhật thất bại', error: err.message });
    }
};

exports.changePassword = async (req, res) => {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;

    try {
        // Validation
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: 'Vui lòng cung cấp đầy đủ mật khẩu hiện tại và mật khẩu mới'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                message: 'Mật khẩu mới phải có ít nhất 6 ký tự'
            });
        }

        // Tìm user
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        // Kiểm tra mật khẩu hiện tại
        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
            return res.status(400).json({ message: 'Mật khẩu hiện tại không đúng' });
        }

        // Kiểm tra mật khẩu mới không trùng với mật khẩu cũ
        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
            return res.status(400).json({
                message: 'Mật khẩu mới phải khác mật khẩu hiện tại'
            });
        }

        // Hash mật khẩu mới
        const saltRounds = 10;
        const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

        // Cập nhật mật khẩu
        const updatedUser = await User.findByIdAndUpdate(
            id,
            {
                password: hashedNewPassword,
                lastActivity: new Date(),
            },
            { new: true }
        ).select('-password'); // Không trả về password trong response

        if (!updatedUser) {
            return res.status(404).json({
                message: 'Không tìm thấy người dùng để cập nhật'
            });
        }


        res.json({
            message: 'Đổi mật khẩu thành công',
            user: updatedUser
        });

    } catch (err) {
        console.error("❌ [SERVER] Lỗi đổi mật khẩu:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi đổi mật khẩu',
            error: err.message
        });
    }
};
//Admin 
//...
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find({}).select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        console.error("❌ [ADMIN] Lỗi lấy danh sách người dùng:", err.message);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
};

exports.createUser = async (req, res) => {
    const { username, email, phone, role, password, placeDefault, restaurantId } = req.body;
    try {

        // Validation
        if (!username || !email || !phone || !role || !password) {
            return res.status(400).json({
                message: 'Vui lòng cung cấp đầy đủ thông tin bắt buộc'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: 'Mật khẩu phải có ít nhất 6 ký tự'
            });
        }

        const existingUser = await User.findOne({
            $or: [{ email }, { phone }]
        });

        if (existingUser) {
            return res.status(400).json({
                message: 'Email hoặc số điện thoại đã được sử dụng'
            });
        }

        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const newUser = new User({
            username,
            email,
            phone,
            role,
            password: hashedPassword,
            placeDefault: placeDefault || role,
            lastActivity: new Date(),
            ...(role === 'Booking Staff' && { restaurantId }),
        });

        const savedUser = await newUser.save();

        const userResponse = savedUser.toObject();
        delete userResponse.password;

        res.status(201).json({
            message: 'Tạo tài khoản thành công',
            user: userResponse
        });

    } catch (err) {
        console.error("❌ [ADMIN] Lỗi tạo người dùng:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi tạo tài khoản',
            error: err.message
        });
    }
};

exports.updateUser = async (req, res) => {
    const { id } = req.params;
    const { username, email, phone, role, password } = req.body;
    try {

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        if (user.role === 'Customer') {
            return res.status(403).json({
                message: 'Không thể chỉnh sửa tài khoản khách hàng'
            });
        }

        // Check for duplicate email/phone (excluding current user)
        const existingUser = await User.findOne({
            $and: [
                { _id: { $ne: id } },
                { $or: [{ email }, { phone }] }
            ]
        });

        if (existingUser) {
            return res.status(400).json({
                message: 'Email hoặc số điện thoại đã được sử dụng'
            });
        }

        const updateData = {
            username,
            email,
            phone,
            role,
            lastActivity: new Date(),
        };

        if (password && password.trim() !== '') {
            if (password.length < 6) {
                return res.status(400).json({
                    message: 'Mật khẩu phải có ít nhất 6 ký tự'
                });
            }
            const saltRounds = 10;
            updateData.password = await bcrypt.hash(password, saltRounds);
        }

        // Update user
        const updatedUser = await User.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({
                message: 'Không tìm thấy người dùng để cập nhật'
            });
        }

        res.json({
            message: 'Cập nhật tài khoản thành công',
            user: updatedUser
        });

    } catch (err) {
        console.error("❌ [ADMIN] Lỗi cập nhật người dùng:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi cập nhật tài khoản',
            error: err.message
        });
    }
};

exports.deleteUser = async (req, res) => {
    const { id } = req.params;
    try {

        // Find user first
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        // Prevent deleting Customer accounts
        if (user.role === 'Customer') {
            return res.status(403).json({
                message: 'Không thể xóa tài khoản khách hàng'
            });
        }

        // Delete user
        await User.findByIdAndDelete(id);

        res.json({
            message: 'Xóa tài khoản thành công',
            deletedUser: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });

    } catch (err) {
        console.error("❌ [ADMIN] Lỗi xóa người dùng:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi xóa tài khoản',
            error: err.message
        });
    }
};

exports.toggleUserStatus = async (req, res) => {
    const { id } = req.params;
    try {

        // Find user first
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        // Toggle status
        const updatedUser = await User.findByIdAndUpdate(
            id,
            {
                isActive: !user.isActive,
                lastActivity: new Date()
            },
            { new: true }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({
                message: 'Không tìm thấy người dùng để cập nhật'
            });
        }

        res.json({
            message: `Đã ${updatedUser.isActive ? 'kích hoạt' : 'vô hiệu hóa'} tài khoản`,
            user: updatedUser
        });

    } catch (err) {
        console.error("❌ [ADMIN] Lỗi thay đổi trạng thái người dùng:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi thay đổi trạng thái tài khoản',
            error: err.message
        });
    }
};

exports.getUserActivity = async (req, res) => {
    const { id } = req.params;
    try {

        // Find user first
        const user = await User.findById(id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        const mockActivities = [
            {
                id: 1,
                action: 'Đăng nhập hệ thống',
                time: user.lastActivity || new Date().toISOString(),
                ip: '192.168.1.100'
            },
            {
                id: 2,
                action: 'Xem danh sách nhà hàng',
                time: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
                ip: '192.168.1.100'
            },
            {
                id: 3,
                action: 'Thêm bình luận',
                time: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
                ip: '192.168.1.100'
            },
            {
                id: 4,
                action: 'Đăng xuất',
                time: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
                ip: '192.168.1.100'
            }
        ];

        res.json({
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            },
            activities: mockActivities
        });

    } catch (err) {
        console.error("❌ [ADMIN] Lỗi lấy hoạt động người dùng:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi lấy hoạt động',
            error: err.message
        });
    }
};

// Thêm function này vào userController.js hiện tại để track login
exports.trackUserLogin = async (userId) => {
    try {

        const user = await User.findByIdAndUpdate(
            userId,
            {
                $inc: { logins: 1 },
                lastActivity: new Date()
            },
            { new: true }
        );

        if (user) {
            console.log(`✅ [SERVER] Login tracked: ${user.username} - Total logins: ${user.logins}`);
        }

        return user;
    } catch (error) {
        console.error('❌ [SERVER] Error tracking user login:', error);
        throw error;
    }
};

exports.loginWithTracking = async (req, res) => {
    const { email, password } = req.body;

    try {

        if (!email || !password) {
            return res.status(400).json({
                message: 'Vui lòng cung cấp email và mật khẩu'
            });
        }

        // Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({
                message: 'Email hoặc mật khẩu không đúng'
            });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(401).json({
                message: 'Tài khoản đã bị vô hiệu hóa'
            });
        }

        // Check password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Email hoặc mật khẩu không đúng'
            });
        }

        // Track login - INCREMENT login count
        const updatedUser = await User.findByIdAndUpdate(
            user._id,
            {
                $inc: { logins: 1 },
                lastActivity: new Date()
            },
            { new: true }
        ).select('-password');

        res.json({
            message: 'Đăng nhập thành công',
            user: updatedUser,
            // token
        });

    } catch (err) {
        console.error("❌ [SERVER] Login error:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi đăng nhập',
            error: err.message
        });
    }
};

exports.getUserDetailedActivity = async (req, res) => {
    const { id } = req.params;
    try {

        const user = await User.findById(id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        const userActivity = {
            totalLogins: user.logins,
            totalReviews: user.reviews,
            lastActivity: user.lastActivity,
            joinDate: user.createdAt,
            isActive: user.isActive,
            role: user.role
        };

        // Mock detailed activities (trong thực tế sẽ lấy từ activity logs)
        const mockActivities = [
            {
                id: 1,
                action: 'Đăng nhập hệ thống',
                time: user.lastActivity || new Date().toISOString(),
                ip: '192.168.1.100',
                device: 'Mobile App'
            },
            {
                id: 2,
                action: 'Xem danh sách nhà hàng',
                time: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
                ip: '192.168.1.100',
                device: 'Mobile App'
            },
            {
                id: 3,
                action: 'Thêm đánh giá',
                time: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
                ip: '192.168.1.100',
                device: 'Mobile App'
            },
            {
                id: 4,
                action: 'Cập nhật profile',
                time: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
                ip: '192.168.1.100',
                device: 'Mobile App'
            }
        ];

        res.json({
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role
            },
            userActivity,
            activities: mockActivities
        });

    } catch (err) {
        console.error("❌ [ADMIN] Lỗi lấy hoạt động chi tiết người dùng:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi lấy hoạt động chi tiết',
            error: err.message
        });
    }
};

// API để lấy top users theo login
exports.getTopUsersByLogins = async (req, res) => {
    try {

        const limit = parseInt(req.query.limit) || 10;

        const topUsers = await User.find({})
            .select('username email logins lastActivity role createdAt')
            .sort({ logins: -1 })
            .limit(limit);

        res.json({
            message: `Top ${limit} người dùng có nhiều lượt đăng nhập nhất`,
            users: topUsers
        });

    } catch (err) {
        console.error("❌ [ADMIN] Lỗi lấy top users:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi lấy danh sách top users',
            error: err.message
        });
    }
};

// API để reset login count (nếu cần)
exports.resetUserLoginCount = async (req, res) => {
    const { id } = req.params;
    try {

        const user = await User.findByIdAndUpdate(
            id,
            { logins: 0 },
            { new: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        res.json({
            message: 'Đã reset số lần đăng nhập về 0',
            user
        });

    } catch (err) {
        console.error("❌ [ADMIN] Lỗi reset login count:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi reset login count',
            error: err.message
        });
    }
};