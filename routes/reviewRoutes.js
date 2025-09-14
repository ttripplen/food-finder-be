const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');

router.get('/:restaurantId', reviewController.getAllReviews);

router.get('/:restaurantId/summary', reviewController.getReviewSummary);

router.get('/:restaurantId/stats', reviewController.getReviewStats);

router.post('/', reviewController.createReview);

router.get('/user/:userId', reviewController.getReviewsByUser);

router.delete("/:id", reviewController.deleteReviewByUser);

router.put('/:id', reviewController.updateReview);

//Admin
//...
router.get('/admin/all', reviewController.getAllReviewsAdmin);
router.get('/admin/stats', reviewController.getReviewStatsAdmin);
router.get('/admin/restaurants', reviewController.getRestaurantListAdmin);
router.delete('/admin/:id', reviewController.deleteReviewAdmin);

module.exports = router;
