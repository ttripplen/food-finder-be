const Restaurant = require('../models/Restaurant');
const Review = require('../models/Review');

// Dashboard - Thống kê tổng quan
exports.getDashboardStats = async (req, res) => {
    try {

        const totalRestaurants = await Restaurant.countDocuments();

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const todayAdded = await Restaurant.countDocuments({
            createdDate: { $gte: today, $lt: tomorrow }
        });

        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthAdded = await Restaurant.countDocuments({
            createdDate: { $gte: startOfMonth }
        });

        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const recentReviews = await Review.countDocuments({
            createdAt: { $gte: sevenDaysAgo }
        });

        const stats = {
            totalRestaurants,
            todayAdded,
            monthAdded,
            recentReviews
        };

        res.json(stats);
    } catch (err) {
        res.status(500).json({ error: 'Lỗi server khi lấy thống kê dashboard' });
    }
};

// Dashboard - Top quán được đánh giá cao nhất
exports.getTopRatedRestaurants = async (req, res) => {
    try {

        const topRestaurants = await Restaurant.find({
            rating: { $gt: 0 },
            reviewCount: { $gt: 0 }
        })
            .sort({ rating: -1, reviewCount: -1 })
            .limit(3)
            .select('name rating reviewCount images');


        const formattedRestaurants = topRestaurants.map((restaurant, index) => {
            return {
                id: restaurant._id.toString(),
                name: restaurant.name,
                rating: restaurant.rating,
                reviewCount: restaurant.reviewCount,
                image: restaurant.image,
            };
        });

        res.json(formattedRestaurants);
    } catch (err) {
        console.error('❌ [DASHBOARD] Lỗi khi lấy top quán:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy top quán' });
    }
};

// Dashboard - Đánh giá gần đây
exports.getRecentReviews = async (req, res) => {
    try {

        const recentReviews = await Review.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .select('restaurantName rating comment photo createdAt userName userAvatar');


        const formattedReviews = recentReviews.map((review, index) => {
            const timeAgo = getTimeAgo(review.createdAt);

            return {
                id: review._id.toString(),
                restaurantName: review.restaurantName,
                rating: review.rating,
                comment: review.comment,
                hasImage: !!(review.photo && review.photo !== ''),
                date: timeAgo,
                userAvatar: review.userAvatar,
                reviewImage: review.photo || null
            };
        });

        res.json(formattedReviews);
    } catch (err) {
        console.error('❌ [DASHBOARD] Lỗi khi lấy đánh giá gần đây:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy đánh giá gần đây' });
    }
};

// Dashboard - Dữ liệu biểu đồ (lượt truy cập và hoạt động người dùng 7 ngày)
exports.getChartData = async (req, res) => {
    try {

        const days = [];
        const labels = [];
        const visits = [];
        const userActivity = [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);

            const nextDate = new Date(date);
            nextDate.setDate(nextDate.getDate() + 1);

            days.push({ start: date, end: nextDate });

            // Tạo label (T2, T3, T4, T5, T6, T7, CN)
            const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
            labels.push(dayNames[date.getDay()]);
        }


        // Lấy số lượng đánh giá mỗi ngày (user activity)
        for (const day of days) {
            const reviewCount = await Review.countDocuments({
                createdAt: { $gte: day.start, $lt: day.end }
            });
            userActivity.push(reviewCount);

            // Giả lập dữ liệu visits (trong thực tế có thể lấy từ analytics)
            const simulatedVisits = Math.floor(Math.random() * 100) + 100;
            visits.push(simulatedVisits);
        }

        const chartData = {
            visits,
            userActivity,
            labels
        };

        res.json(chartData);
    } catch (err) {
        console.error('❌ [DASHBOARD] Lỗi khi lấy dữ liệu biểu đồ:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy dữ liệu biểu đồ' });
    }
};

// Dashboard - Lấy tất cả dữ liệu dashboard một lần
exports.getAllDashboardData = async (req, res) => {
    try {

        const [stats, topRestaurants, recentReviews, chartData] = await Promise.all([
            getDashboardStatsData(),
            getTopRatedRestaurantsData(),
            getRecentReviewsData(),
            getChartDataData()
        ]);

        const dashboardData = {
            quickStats: stats,
            topRestaurants,
            recentReviews,
            chartData
        };

        res.json(dashboardData);
    } catch (err) {
        console.error('❌ [DASHBOARD] Lỗi khi lấy tất cả dữ liệu dashboard:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy dữ liệu dashboard' });
    }
};

// Helper functions
async function getDashboardStatsData() {
    const totalRestaurants = await Restaurant.countDocuments();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayAdded = await Restaurant.countDocuments({
        createdDate: { $gte: today, $lt: tomorrow }
    });

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthAdded = await Restaurant.countDocuments({
        createdDate: { $gte: startOfMonth }
    });

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentReviews = await Review.countDocuments({
        createdAt: { $gte: sevenDaysAgo }
    });

    return {
        totalRestaurants,
        todayAdded,
        monthAdded,
        recentReviews
    };
}

async function getTopRatedRestaurantsData() {
    const topRestaurants = await Restaurant.find({
        rating: { $gt: 0 },
        reviewCount: { $gt: 0 }
    })
        .sort({ rating: -1, reviewCount: -1 })
        .limit(3)
        .select('name rating reviewCount images');

    return topRestaurants.map(restaurant => ({
        id: restaurant._id.toString(),
        name: restaurant.name,
        rating: restaurant.rating,
        reviewCount: restaurant.reviewCount,
        image: restaurant.image,
    }));
}

async function getRecentReviewsData() {
    const recentReviews = await Review.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('restaurantName rating comment photo createdAt userName userAvatar');

    return recentReviews.map(review => ({
        id: review._id.toString(),
        restaurantName: review.restaurantName,
        rating: review.rating,
        comment: review.comment,
        hasImage: !!(review.photo && review.photo !== ''),
        date: getTimeAgo(review.createdAt),
        userAvatar: review.userAvatar,
        reviewImage: review.photo || null
    }));
}

async function getChartDataData() {
    const days = [];
    const labels = [];
    const visits = [];
    const userActivity = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);

        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);

        days.push({ start: date, end: nextDate });

        const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        labels.push(dayNames[date.getDay()]);
    }

    for (const day of days) {
        const reviewCount = await Review.countDocuments({
            createdAt: { $gte: day.start, $lt: day.end }
        });
        userActivity.push(reviewCount);

        const simulatedVisits = Math.floor(Math.random() * 100) + 100;
        visits.push(simulatedVisits);
    }

    return {
        visits,
        userActivity,
        labels
    };
}

function getTimeAgo(date) {
    const now = new Date();
    const diffInMs = now - new Date(date);
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInMinutes < 60) {
        return `${diffInMinutes} phút trước`;
    } else if (diffInHours < 24) {
        return `${diffInHours} giờ trước`;
    } else {
        return `${diffInDays} ngày trước`;
    }
}

// Thêm vào dashboardController.js

// Dashboard - Biểu đồ phân bố đánh giá (Rating Distribution)
exports.getRatingDistribution = async (req, res) => {
    try {

        const ratingDistribution = await Review.aggregate([
            {
                $group: {
                    _id: '$rating',
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]);


        // Đảm bảo có đầy đủ từ 1-5 sao
        const distributionData = [1, 2, 3, 4, 5].map(rating => {
            const found = ratingDistribution.find(item => item._id === rating);
            return {
                rating,
                count: found ? found.count : 0
            };
        });

        const totalReviews = distributionData.reduce((sum, item) => sum + item.count, 0);

        const formattedData = distributionData.map(item => ({
            rating: item.rating,
            count: item.count,
            percentage: totalReviews > 0 ? Math.round((item.count / totalReviews) * 100) : 0
        }));

        res.json({
            data: formattedData,
            totalReviews
        });
    } catch (err) {
        console.error('❌ [DASHBOARD] Lỗi khi lấy phân bố đánh giá:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy phân bố đánh giá' });
    }
};

// Dashboard - Xu hướng tăng trưởng nhà hàng theo tháng (6 tháng gần nhất)
exports.getRestaurantGrowthTrend = async (req, res) => {
    try {

        const months = [];
        const labels = [];
        const growthData = [];

        // Tạo 6 tháng gần nhất
        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
            const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);
            endOfMonth.setHours(23, 59, 59, 999);

            months.push({ start: startOfMonth, end: endOfMonth });

            // Tạo label tháng/năm
            const monthNames = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
            labels.push(`${monthNames[date.getMonth()]}/${date.getFullYear().toString().slice(-2)}`);
        }


        // Lấy số lượng nhà hàng được thêm mỗi tháng
        for (const month of months) {
            const restaurantCount = await Restaurant.countDocuments({
                createdDate: { $gte: month.start, $lte: month.end }
            });
            growthData.push(restaurantCount);
        }


        const trendData = {
            labels,
            data: growthData,
            totalGrowth: growthData.reduce((sum, count) => sum + count, 0)
        };

        res.json(trendData);
    } catch (err) {
        console.error('❌ [DASHBOARD] Lỗi khi lấy xu hướng tăng trưởng:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy xu hướng tăng trưởng' });
    }
};

// Cập nhật hàm getAllDashboardData để bao gồm 2 biểu đồ mới
exports.getAllDashboardData = async (req, res) => {
    try {

        const [stats, topRestaurants, recentReviews, chartData, ratingDistribution, growthTrend] = await Promise.all([
            getDashboardStatsData(),
            getTopRatedRestaurantsData(),
            getRecentReviewsData(),
            getChartDataData(),
            getRatingDistributionData(),
            getRestaurantGrowthTrendData()
        ]);

        const dashboardData = {
            quickStats: stats,
            topRestaurants,
            recentReviews,
            chartData,
            ratingDistribution,
            growthTrend
        };

        res.json(dashboardData);
    } catch (err) {
        console.error('❌ [DASHBOARD] Lỗi khi lấy tất cả dữ liệu dashboard:', err);
        res.status(500).json({ error: 'Lỗi server khi lấy dữ liệu dashboard' });
    }
};

// Helper functions cho 2 biểu đồ mới
async function getRatingDistributionData() {
    const ratingDistribution = await Review.aggregate([
        {
            $group: {
                _id: '$rating',
                count: { $sum: 1 }
            }
        },
        {
            $sort: { _id: 1 }
        }
    ]);

    const distributionData = [1, 2, 3, 4, 5].map(rating => {
        const found = ratingDistribution.find(item => item._id === rating);
        return {
            rating,
            count: found ? found.count : 0
        };
    });

    const totalReviews = distributionData.reduce((sum, item) => sum + item.count, 0);

    const formattedData = distributionData.map(item => ({
        rating: item.rating,
        count: item.count,
        percentage: totalReviews > 0 ? Math.round((item.count / totalReviews) * 100) : 0
    }));

    return {
        data: formattedData,
        totalReviews
    };
}

async function getRestaurantGrowthTrendData() {
    const months = [];
    const labels = [];
    const growthData = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
        const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);
        endOfMonth.setHours(23, 59, 59, 999);

        months.push({ start: startOfMonth, end: endOfMonth });

        const monthNames = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
        labels.push(`${monthNames[date.getMonth()]}/${date.getFullYear().toString().slice(-2)}`);
    }

    for (const month of months) {
        const restaurantCount = await Restaurant.countDocuments({
            createdDate: { $gte: month.start, $lte: month.end }
        });
        growthData.push(restaurantCount);
    }

    return {
        labels,
        data: growthData,
        totalGrowth: growthData.reduce((sum, count) => sum + count, 0)
    };
}

const User = require('../models/User');
// Hàm helper để lấy thông tin user statistics
const getUserStatistics = async () => {
    try {

        // 1. Total users và user mới hôm nay
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const totalUsers = await User.countDocuments();
        const newUsersToday = await User.countDocuments({
            createdAt: { $gte: today }
        });

        // 2. User mới trong tháng này
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const newUsersThisMonth = await User.countDocuments({
            createdAt: { $gte: startOfMonth }
        });

        // 3. Active users (đã đăng nhập trong 30 ngày qua)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const activeUsers = await User.countDocuments({
            lastActivity: { $gte: thirtyDaysAgo }
        });

        // 4. Total logins của tất cả users
        const totalLoginsResult = await User.aggregate([
            { $group: { _id: null, totalLogins: { $sum: "$logins" } } }
        ]);
        const totalLogins = totalLoginsResult[0]?.totalLogins || 0;

        return {
            totalUsers,
            newUsersToday,
            newUsersThisMonth,
            activeUsers,
            totalLogins
        };

    } catch (error) {
        console.error('❌ [BE] Error calculating user statistics:', error);
        throw error;
    }
};

// Hàm lấy user registration trend (6 tháng gần đây)
const getUserRegistrationTrend = async () => {
    try {

        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const registrationTrend = await User.aggregate([
            {
                $match: {
                    createdAt: { $gte: sixMonthsAgo }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { "_id.year": 1, "_id.month": 1 }
            }
        ]);

        // Tạo mảng labels và data cho 6 tháng
        const labels = [];
        const data = [];
        const monthNames = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];

        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const year = date.getFullYear();
            const month = date.getMonth() + 1;

            labels.push(`${monthNames[month - 1]} ${year}`);

            const found = registrationTrend.find(item =>
                item._id.year === year && item._id.month === month
            );
            data.push(found ? found.count : 0);
        }

        const totalRegistrations = data.reduce((sum, count) => sum + count, 0);

        return {
            labels,
            data,
            totalRegistrations
        };

    } catch (error) {
        console.error('❌ [BE] Error calculating user registration trend:', error);
        throw error;
    }
};

// Hàm lấy user activity trend (login activity)
const getUserActivityTrend = async () => {
    try {

        // Lấy top 10 users có nhiều login nhất
        const topActiveUsers = await User.find({})
            .select('username logins')
            .sort({ logins: -1 })
            .limit(10);

        // Lấy phân bố theo role
        const roleDistribution = await User.aggregate([
            {
                $group: {
                    _id: "$role",
                    count: { $sum: 1 },
                    totalLogins: { $sum: "$logins" }
                }
            },
            {
                $sort: { count: -1 }
            }
        ]);

        return {
            topActiveUsers,
            roleDistribution
        };

    } catch (error) {
        console.error('❌ [BE] Error calculating user activity trend:', error);
        throw error;
    }
};

exports.getAllDashboardData = async (req, res) => {
    try {

        const [restaurants, reviews] = await Promise.all([
            Restaurant.find({}),
            Review.find({}).populate('restaurantId', 'name').populate('userId', 'username avatar')
        ]);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayAdded = restaurants.filter(r => new Date(r.createdAt) >= today).length;

        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthAdded = restaurants.filter(r => new Date(r.createdAt) >= startOfMonth).length;

        const recentReviews = reviews.filter(r => {
            const reviewDate = new Date(r.createdAt);
            const daysDiff = (today - reviewDate) / (1000 * 60 * 60 * 24);
            return daysDiff <= 7;
        }).length;

        // Lấy user statistics
        const userStats = await getUserStatistics();
        const userRegistrationTrend = await getUserRegistrationTrend();
        const userActivityTrend = await getUserActivityTrend();

        // Quick Stats (mở rộng với user data)
        const quickStats = {
            totalRestaurants: restaurants.length,
            todayAdded,
            monthAdded,
            recentReviews,
            // Thêm user stats
            totalUsers: userStats.totalUsers,
            newUsersToday: userStats.newUsersToday,
            activeUsers: userStats.activeUsers,
            totalLogins: userStats.totalLogins
        };

        // Top Restaurants
        const restaurantStats = restaurants.map(restaurant => {
            const restaurantReviews = reviews.filter(r =>
                r.restaurantId && r.restaurantId._id.toString() === restaurant._id.toString()
            );
            const avgRating = restaurantReviews.length > 0
                ? restaurantReviews.reduce((sum, r) => sum + r.rating, 0) / restaurantReviews.length
                : 0;

            return {
                id: restaurant._id.toString(),
                name: restaurant.name,
                rating: Math.round(avgRating * 10) / 10,
                reviewCount: restaurantReviews.length,
                image: restaurant.images && restaurant.images.length > 0
                    ? restaurant.images[0]
                    : 'https://via.placeholder.com/100x100?text=No+Image'
            };
        });

        const topRestaurants = restaurantStats
            .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
            .slice(0, 5);

        // Recent Reviews
        const recentReviewsData = reviews
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5)
            .map(review => ({
                id: review._id.toString(),
                restaurantName: review.restaurantId?.name || 'Unknown Restaurant',
                rating: review.rating,
                comment: review.comment,
                hasImage: review.images && review.images.length > 0,
                reviewImage: review.images && review.images.length > 0 ? review.images[0] : null,
                date: new Date(review.createdAt).toLocaleDateString('vi-VN'),
                userAvatar: review.userId?.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'
            }));

        // Chart Data (visits và user activity)
        const chartData = {
            visits: [120, 190, 300, 500, 200, 300, 450],
            userActivity: userActivityTrend.topActiveUsers.map(user => user.logins).slice(0, 7),
            labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
        };

        // Rating Distribution
        const ratingCounts = [1, 2, 3, 4, 5].map(rating => {
            const count = reviews.filter(r => r.rating === rating).length;
            const percentage = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
            return { rating, count, percentage };
        });

        const ratingDistribution = {
            data: ratingCounts,
            totalReviews: reviews.length
        };

        // Growth Trend (restaurants)
        const growthTrend = {
            labels: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'],
            data: [5, 8, 12, 15, 18, 22],
            totalGrowth: restaurants.length
        };

        // User Registration Trend (mới thêm)
        const userGrowthTrend = {
            labels: userRegistrationTrend.labels,
            data: userRegistrationTrend.data,
            totalGrowth: userRegistrationTrend.totalRegistrations
        };

        // User Role Distribution (mới thêm)
        const userRoleDistribution = {
            data: userActivityTrend.roleDistribution.map(role => ({
                role: role._id,
                count: role.count,
                totalLogins: role.totalLogins,
                percentage: userStats.totalUsers > 0 ?
                    Math.round((role.count / userStats.totalUsers) * 100) : 0
            })),
            totalUsers: userStats.totalUsers
        };

        const responseData = {
            quickStats,
            topRestaurants,
            recentReviews: recentReviewsData,
            chartData,
            ratingDistribution,
            growthTrend,
            userGrowthTrend,        
            userRoleDistribution, 
            userStats             
        };

        res.json(responseData);

    } catch (error) {
        console.error('❌ [BE] Error fetching dashboard data:', error);
        res.status(500).json({
            message: 'Lỗi server khi lấy dữ liệu dashboard',
            error: error.message
        });
    }
};

// API riêng để lấy user statistics
exports.getUserStatistics = async (req, res) => {
    try {

        const userStats = await getUserStatistics();
        const userRegistrationTrend = await getUserRegistrationTrend();
        const userActivityTrend = await getUserActivityTrend();

        const responseData = {
            userStats,
            userRegistrationTrend,
            userActivityTrend
        };

        res.json(responseData);

    } catch (error) {
        console.error('❌ [BE] Error fetching user statistics:', error);
        res.status(500).json({
            message: 'Lỗi server khi lấy thống kê người dùng',
            error: error.message
        });
    }
};