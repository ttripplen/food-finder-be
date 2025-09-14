const express = require('express');
const router = express.Router();
const restaurantController = require('../controllers/restaurantController');

//Booking Staff
router.get('/available-for-booking-staff', restaurantController.getAvailableRestaurants);

// Static routes should come BEFORE parameterized routes
router.get('/top-rated', restaurantController.getTopRatedRestaurants);

// Admin routes (also static, should come before parameterized routes)
router.get('/admin', restaurantController.getAllRestaurantsAdmin);
router.post('/admin', restaurantController.createRestaurantAdmin);
router.put('/admin/:id', restaurantController.updateRestaurantAdmin);
router.delete('/admin/:id', restaurantController.deleteRestaurantAdmin);
router.patch('/admin/:id/toggle-status', restaurantController.toggleRestaurantStatus);

// General routes (parameterized routes should come LAST)
router.get('/', restaurantController.getAllRestaurants);
router.post('/', restaurantController.createRestaurant);
router.put('/:id', restaurantController.updateRestaurant);
router.delete('/:id', restaurantController.deleteRestaurant);

module.exports = router;