const Booking = require('../models/Booking');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const mongoose = require('mongoose');

// Time slots available for booking (24-hour format)
const TIME_SLOTS = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
    '21:00', '21:30', '22:00'
];

// Customer booking functions
exports.createBooking = async (req, res) => {
    const { restaurantId, bookingDate, timeSlot, numberOfGuests, specialRequests } = req.body;
    const customerId = req.user?.id || req.body.customerId; 

    try {
        // Validation
        if (!restaurantId || !customerId || !bookingDate || !timeSlot || !numberOfGuests) {
            return res.status(400).json({
                message: 'Vui lòng cung cấp đầy đủ thông tin đặt bàn'
            });
        }

        // Validate time slot
        if (!TIME_SLOTS.includes(timeSlot)) {
            return res.status(400).json({
                message: 'Khung giờ không hợp lệ'
            });
        }

        // Check if restaurant exists
        const restaurant = await Restaurant.findById(restaurantId);
        if (!restaurant) {
            return res.status(404).json({
                message: 'Nhà hàng không tồn tại'
            });
        }

        // Check if customer exists
        const customer = await User.findById(customerId);
        if (!customer) {
            return res.status(404).json({
                message: 'Khách hàng không tồn tại'
            });
        }

        // Check if time slot is available
        const existingBooking = await Booking.findOne({
            restaurant: restaurantId,
            bookingDate,
            timeSlot,
            status: { $in: ['pending', 'confirmed'] }
        });

        if (existingBooking) {
            return res.status(400).json({
                message: 'Khung giờ này đã được đặt, vui lòng chọn khung giờ khác'
            });
        }

        // Create new booking
        const newBooking = new Booking({
            restaurant: restaurantId,
            customer: customerId,
            customerName: customer.username,
            customerPhone: customer.phone,
            customerEmail: customer.email,
            bookingDate,
            timeSlot,
            numberOfGuests,
            specialRequests: specialRequests || ''
        });

        const savedBooking = await newBooking.save();
        await savedBooking.populate('restaurant', 'name address');


        res.status(201).json({
            message: 'Đặt bàn thành công! Vui lòng chờ xác nhận từ nhà hàng.',
            booking: savedBooking
        });

    } catch (err) {
        console.error("❌ [BOOKING] Error creating booking:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi đặt bàn',
            error: err.message
        });
    }
};

exports.getAvailableTimeSlots = async (req, res) => {
    const { restaurantId, date } = req.query;

    try {

        if (!restaurantId || !date) {
            return res.status(400).json({
                message: 'Vui lòng cung cấp ID nhà hàng và ngày'
            });
        }

        // Get all booked time slots for the date
        const bookedSlots = await Booking.find({
            restaurant: restaurantId,
            bookingDate: date,
            status: { $in: ['pending', 'confirmed'] }
        }).select('timeSlot');

        const bookedTimes = bookedSlots.map(booking => booking.timeSlot);
        const availableSlots = TIME_SLOTS.filter(slot => !bookedTimes.includes(slot));


        res.json({
            date,
            allSlots: TIME_SLOTS,
            bookedSlots: bookedTimes,
            availableSlots
        });

    } catch (err) {
        console.error("❌ [BOOKING] Error getting available slots:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi lấy khung giờ',
            error: err.message
        });
    }
};

exports.getCustomerBookings = async (req, res) => {
    const customerId = req.user?.id || req.params.customerId; // For testing

    try {

        const bookings = await Booking.find({ customer: customerId })
            .populate('restaurant', 'name address image')
            .sort({ createdAt: -1 });

        // Group bookings by status
        const groupedBookings = {
            pending: bookings.filter(b => b.status === 'pending'),
            confirmed: bookings.filter(b => b.status === 'confirmed'),
            completed: bookings.filter(b => b.status === 'completed'),
            cancelled: bookings.filter(b => b.status === 'cancelled')
        };


        res.json({
            message: 'Lấy lịch sử đặt bàn thành công',
            bookings: groupedBookings,
            total: bookings.length
        });

    } catch (err) {
        console.error("❌ [BOOKING] Error getting customer bookings:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi lấy lịch sử đặt bàn',
            error: err.message
        });
    }
};

exports.cancelBooking = async (req, res) => {
    const { bookingId } = req.params;
    const customerId = req.user?.id || req.body.customerId;

    try {

        // Validate input
        if (!bookingId || !customerId) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu thông tin bookingId hoặc customerId'
            });
        }

        // Validate ObjectId format
        if (!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                success: false,
                message: 'ID đặt bàn không hợp lệ'
            });
        }

        const booking = await Booking.findOne({
            _id: bookingId,
            customer: customerId
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đặt bàn hoặc bạn không có quyền hủy đặt bàn này'
            });
        }

        if (booking.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: 'Chỉ có thể hủy đặt bàn đang chờ xác nhận'
            });
        }

        // Check if booking is too close to the booking time (optional)
        const bookingDateTime = new Date(`${booking.bookingDate}T${booking.timeSlot}`);
        const now = new Date();
        const hoursDifference = (bookingDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

        if (hoursDifference < 2) {
            return res.status(400).json({
                success: false,
                message: 'Không thể hủy đặt bàn trong vòng 2 giờ trước giờ đặt'
            });
        }

        booking.status = 'cancelled';
        booking.cancelledAt = new Date();
        await booking.save();


        res.json({
            success: true,
            message: 'Hủy đặt bàn thành công',
            booking: {
                id: booking._id,
                status: booking.status,
                cancelledAt: booking.cancelledAt
            }
        });

    } catch (err) {
        console.error("❌ [BOOKING] Error cancelling booking:", err);

        // Return consistent JSON response even for errors
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi hủy đặt bàn',
            error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
        });
    }
};

// Booking Staff functions
exports.getRestaurantBookings = async (req, res) => {
    const { restaurantId } = req.params;
    const { status } = req.query;

    try {

        const filter = { restaurant: restaurantId };
        if (status && status !== 'all') {
            filter.status = status;
        }

        const bookings = await Booking.find(filter)
            .populate('customer', 'username phone email')
            .sort({ createdAt: -1 });


        res.json({
            message: 'Lấy danh sách đặt bàn thành công',
            bookings
        });

    } catch (err) {
        console.error("❌ [STAFF] Error getting restaurant bookings:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi lấy danh sách đặt bàn',
            error: err.message
        });
    }
};

exports.confirmBooking = async (req, res) => {
    const { bookingId } = req.params;
    const staffId = req.user?.id || req.body.staffId; // For testing

    try {

        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({
                message: 'Không tìm thấy đặt bàn'
            });
        }

        if (booking.status !== 'pending') {
            return res.status(400).json({
                message: 'Chỉ có thể xác nhận đặt bàn đang chờ'
            });
        }

        booking.status = 'confirmed';
        booking.confirmedAt = new Date();
        booking.confirmedBy = staffId;
        await booking.save();

        await booking.populate('customer', 'username phone email');


        res.json({
            message: 'Xác nhận đặt bàn thành công',
            booking
        });

    } catch (err) {
        console.error("❌ [STAFF] Error confirming booking:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi xác nhận đặt bàn',
            error: err.message
        });
    }
};

exports.rejectBooking = async (req, res) => {
    const { bookingId } = req.params;
    const staffId = req.user?.id || req.body.staffId; // For testing

    try {

        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({
                message: 'Không tìm thấy đặt bàn'
            });
        }

        if (booking.status !== 'pending') {
            return res.status(400).json({
                message: 'Chỉ có thể từ chối đặt bàn đang chờ'
            });
        }

        booking.status = 'cancelled';
        booking.confirmedBy = staffId;
        await booking.save();

        await booking.populate('customer', 'username phone email');


        res.json({
            message: 'Từ chối đặt bàn thành công',
            booking
        });

    } catch (err) {
        console.error("❌ [STAFF] Error rejecting booking:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi từ chối đặt bàn',
            error: err.message
        });
    }
};

exports.completeBooking = async (req, res) => {
    const { bookingId } = req.params;

    try {

        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({
                message: 'Không tìm thấy đặt bàn'
            });
        }

        if (booking.status !== 'confirmed') {
            return res.status(400).json({
                message: 'Chỉ có thể hoàn thành đặt bàn đã xác nhận'
            });
        }

        booking.status = 'completed';
        await booking.save();


        res.json({
            message: 'Đánh dấu hoàn thành đặt bàn thành công',
            booking
        });

    } catch (err) {
        console.error("❌ [STAFF] Error completing booking:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi hoàn thành đặt bàn',
            error: err.message
        });
    }
};

// Dashboard & Statistics
exports.getBookingStats = async (req, res) => {
    const { restaurantId } = req.params;

    try {

        const stats = await Booking.aggregate([
            { $match: { restaurant: new mongoose.Types.ObjectId(restaurantId) } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        const statsObj = {
            pending: 0,
            confirmed: 0,
            completed: 0,
            cancelled: 0
        };

        stats.forEach(stat => {
            statsObj[stat._id] = stat.count;
        });

        // Get today's bookings
        const today = new Date().toISOString().split('T')[0];
        const todayBookings = await Booking.find({
            restaurant: restaurantId,
            bookingDate: today
        }).populate('customer', 'username phone');

        // Get recent bookings
        const recentBookings = await Booking.find({
            restaurant: restaurantId
        })
            .populate('customer', 'username phone')
            .sort({ createdAt: -1 })
            .limit(10);


        res.json({
            message: 'Lấy thống kê thành công',
            stats: statsObj,
            total: Object.values(statsObj).reduce((a, b) => a + b, 0),
            todayBookings,
            recentBookings
        });

    } catch (err) {
        console.error("❌ [STATS] Error getting booking stats:", err.message);
        res.status(500).json({
            message: 'Lỗi server khi lấy thống kê',
            error: err.message
        });
    }
};