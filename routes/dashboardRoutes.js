const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// Dashboard routes
router.get('/stats', dashboardController.getDashboardStats);
router.get('/top-restaurants', dashboardController.getTopRatedRestaurants);
router.get('/recent-reviews', dashboardController.getRecentReviews);
router.get('/chart-data', dashboardController.getChartData);
router.get('/all', dashboardController.getAllDashboardData);


// Thêm vào dashboard routes (sau các route hiện có)

// Biểu đồ phân bố đánh giá
router.get('/rating-distribution', dashboardController.getRatingDistribution);

// Biểu đồ xu hướng tăng trưởng nhà hàng
router.get('/restaurant-growth', dashboardController.getRestaurantGrowthTrend);

// Route riêng để lấy user statistics
router.get('/user-statistics', dashboardController.getUserStatistics);

module.exports = router;