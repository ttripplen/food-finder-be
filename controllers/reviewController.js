const mongoose = require('mongoose');
const Review = require('../models/Review');
const Restaurant = require('../models/Restaurant');

exports.getAllReviews = async (req, res) => {
    try {
        const objectId = new mongoose.Types.ObjectId(req.params.restaurantId);
        const reviews = await Review.find({ restaurantId: objectId }).sort({ createdAt: -1 });
        res.json(reviews);
    } catch (err) {
        console.error('❌ Lỗi khi lấy review:', err);
        res.status(500).json({ error: 'Lỗi khi lấy danh sách đánh giá.' });
    }
};

exports.getReviewSummary = async (req, res) => {
    try {
        const reviews = await Review.find({ restaurantId: req.params.restaurantId });
        const totalReviews = reviews.length;
        const averageRating = totalReviews
            ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
            : 0;

        res.json({ totalReviews, averageRating });
    } catch (err) {
        res.status(500).json({ error: 'Lỗi khi lấy thống kê.' });
    }
};

exports.getReviewStats = async (req, res) => {
    try {
        const reviews = await Review.find({ restaurantId: req.params.restaurantId });
        const total = reviews.length;
        const stats = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

        reviews.forEach(r => stats[r.rating]++);

        const percentages = Object.fromEntries(
            Object.entries(stats).map(([k, v]) => [k, total ? ((v / total) * 100).toFixed(2) : '0'])
        );

        res.json({ count: stats, percentage: percentages });
    } catch (err) {
        res.status(500).json({ error: 'Lỗi khi tính thống kê theo số sao.' });
    }
};

exports.createReview = async (req, res) => {
    try {
        const { restaurantId, restaurantName, userId, userName, userAvatar, rating, comment, photo } = req.body;

        if (!rating || !comment || !restaurantId || !restaurantName || !userId || !userName) {
            return res.status(400).json({ error: 'Thiếu thông tin bắt buộc.' });
        }

        const review = new Review({
            restaurantId,
            restaurantName,
            userId,
            userName,
            userAvatar,
            rating,
            comment,
            photo: photo || ''
        });

        await review.save();

        // Cập nhật rating trung bình và reviewCount
        const allReviews = await Review.find({ restaurantId });
        const newReviewCount = allReviews.length;
        const newAverage =
            allReviews.reduce((sum, r) => sum + r.rating, 0) / newReviewCount;

        await Restaurant.findByIdAndUpdate(restaurantId, {
            rating: newAverage.toFixed(1),
            reviewCount: newReviewCount,
        });

        res.status(201).json({ message: 'Đánh giá thành công.', review });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Lỗi khi tạo đánh giá.' });
    }
};



exports.getReviewsByUser = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).json({ error: 'Thiếu userId' });
        }

        const reviews = await Review.find({ userId }).sort({ createdAt: -1 });

        res.status(200).json(reviews);
    } catch (err) {
        console.error('Lỗi khi lấy đánh giá theo user:', err);
        res.status(500).json({ error: 'Lỗi server' });
    }
};

exports.deleteReviewByUser = async (req, res) => {
    try {
        const deleted = await Review.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ error: "Không tìm thấy đánh giá để xoá." });

        res.status(200).json({ message: "Đánh giá đã được xoá." });
    } catch (err) {
        console.error("❌ Lỗi khi xoá đánh giá:", err);
        res.status(500).json({ error: "Xoá đánh giá thất bại." });
    }
};

exports.updateReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { rating, comment, photo } = req.body;

        const updated = await Review.findByIdAndUpdate(
            id,
            { rating, comment, photo },
            { new: true }
        );

        if (!updated) return res.status(404).json({ error: "Review not found" });

        res.json(updated);
    } catch (err) {
        console.error('❌ Lỗi khi cập nhật đánh giá:', err);
        res.status(500).json({ error: 'Đã xảy ra lỗi khi cập nhật đánh giá' });
    }
};
//Admin
exports.getAllReviewsAdmin = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = '',
            rating = '',
            restaurant = '',
            dateFilter = '',
            sortBy = 'createdAt',
            sortOrder = 'desc'
        } = req.query;

        // Build query
        let query = {};

        // Search filter
        if (search) {
            query.$or = [
                { comment: { $regex: search, $options: 'i' } },
                { restaurantName: { $regex: search, $options: 'i' } },
                { userName: { $regex: search, $options: 'i' } }
            ];
        }

        // Rating filter
        if (rating && rating !== 'all') {
            query.rating = parseInt(rating);
        }

        // Restaurant filter
        if (restaurant && restaurant !== 'all') {
            query.restaurantName = restaurant;
        }

        // Date filter
        if (dateFilter && dateFilter !== 'all') {
            const now = new Date();
            let startDate;

            switch (dateFilter) {
                case 'today':
                    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                    break;
                case 'week':
                    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    break;
                case 'month':
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    break;
            }

            if (startDate) {
                query.createdAt = { $gte: startDate };
            }
        }

        // Sort options
        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Execute query with pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Lấy tất cả reviews phù hợp với filter để tính summary
        const [reviews, totalCount, allFilteredReviews] = await Promise.all([
            Review.find(query)
                .sort(sortOptions)
                .skip(skip)
                .limit(parseInt(limit)),
            Review.countDocuments(query),
            Review.find(query) // Lấy tất cả để tính summary
        ]);

        // Tính toán filteredSummary
        const filteredSummary = {
            totalReviews: allFilteredReviews.length,
            averageRating: allFilteredReviews.length > 0
                ? parseFloat((allFilteredReviews.reduce((sum, r) => sum + r.rating, 0) / allFilteredReviews.length).toFixed(1))
                : 0,
            reviewsWithImages: allFilteredReviews.filter(r => r.photo && r.photo !== '').length
        };

        res.json({
            reviews,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(totalCount / parseInt(limit)),
                totalCount,
                hasNextPage: skip + reviews.length < totalCount,
                hasPrevPage: parseInt(page) > 1
            },
            filteredSummary
        });
    } catch (err) {
        console.error('❌ Lỗi khi lấy danh sách đánh giá admin:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy danh sách đánh giá' });
    }
};

exports.getReviewStatsAdmin = async (req, res) => {
    try {
        // Tổng số đánh giá
        const totalReviews = await Review.countDocuments();

        // Điểm trung bình
        const avgResult = await Review.aggregate([
            { $group: { _id: null, avgRating: { $avg: '$rating' } } }
        ]);
        const averageRating = avgResult.length > 0 ? avgResult[0].avgRating.toFixed(1) : 0;

        // Phân bố theo rating
        const ratingDistribution = await Review.aggregate([
            { $group: { _id: '$rating', count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]);

        const ratingStats = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        ratingDistribution.forEach(item => {
            ratingStats[item._id] = item.count;
        });

        // Thống kê theo nhà hàng
        const restaurantStats = await Review.aggregate([
            {
                $group: {
                    _id: '$restaurantName',
                    totalReviews: { $sum: 1 },
                    averageRating: { $avg: '$rating' },
                    ratingDistribution: {
                        $push: '$rating'
                    }
                }
            },
            { $sort: { totalReviews: -1 } }
        ]);

        // Xử lý phân bố rating cho từng nhà hàng
        const processedRestaurantStats = restaurantStats.map(stat => {
            const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
            stat.ratingDistribution.forEach(rating => {
                distribution[rating]++;
            });

            return {
                name: stat._id,
                totalReviews: stat.totalReviews,
                averageRating: stat.averageRating,
                ratingDistribution: distribution
            };
        });

        // Số đánh giá có hình ảnh
        const reviewsWithImages = await Review.countDocuments({ photo: { $ne: '' } });

        // Thống kê theo ngày (7 ngày gần nhất)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const dailyStats = await Review.aggregate([
            { $match: { createdAt: { $gte: sevenDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 },
                    avgRating: { $avg: '$rating' }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        res.json({
            totalReviews,
            averageRating: parseFloat(averageRating),
            reviewsWithImages,
            ratingDistribution: ratingStats,
            restaurantStats: processedRestaurantStats,
            dailyStats
        });
    } catch (err) {
        console.error('❌ Lỗi khi lấy thống kê đánh giá:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy thống kê' });
    }
};

exports.deleteReviewAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        const deletedReview = await Review.findByIdAndDelete(id);

        if (!deletedReview) {
            return res.status(404).json({ error: 'Không tìm thấy đánh giá' });
        }

        // Cập nhật lại rating trung bình cho nhà hàng
        try {
            const remainingReviews = await Review.find({ restaurantId: deletedReview.restaurantId });
            const newReviewCount = remainingReviews.length;

            if (newReviewCount > 0) {
                const newAverage = remainingReviews.reduce((sum, r) => sum + r.rating, 0) / newReviewCount;
                await Restaurant.findByIdAndUpdate(deletedReview.restaurantId, {
                    rating: newAverage.toFixed(1),
                    reviewCount: newReviewCount,
                });
            } else {
                await Restaurant.findByIdAndUpdate(deletedReview.restaurantId, {
                    rating: 0,
                    reviewCount: 0,
                });
            }
        } catch (updateErr) {
            console.error('❌ Lỗi khi cập nhật rating nhà hàng:', updateErr);
        }

        res.json({ message: 'Đánh giá đã được xóa thành công' });
    } catch (err) {
        console.error('❌ Lỗi khi xóa đánh giá:', err);
        res.status(500).json({ error: 'Lỗi server khi xóa đánh giá' });
    }
};

exports.getRestaurantListAdmin = async (req, res) => {
    try {
        const restaurants = await Review.aggregate([
            { $group: { _id: '$restaurantName' } },
            { $sort: { _id: 1 } }
        ]);

        const restaurantList = restaurants.map(r => r._id);

        res.json(restaurantList);
    } catch (err) {
        console.error('❌ Lỗi khi lấy danh sách nhà hàng:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy danh sách nhà hàng' });
    }
};

//Dashboard 
//...
