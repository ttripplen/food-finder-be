const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');

// Public routes (for getting available slots)
router.get('/available-slots', bookingController.getAvailableTimeSlots);

// Customer routes (protected)
router.post('/', bookingController.createBooking);
// router.get('/customer/:customerId?', bookingController.getCustomerBookings);
router.get('/customer', bookingController.getCustomerBookings);
router.get('/customer/:customerId', bookingController.getCustomerBookings);
router.delete('/:bookingId', bookingController.cancelBooking);


// Restaurant/Staff routes (protected)
router.get('/restaurant/:restaurantId', bookingController.getRestaurantBookings);
router.put('/confirm/:bookingId', bookingController.confirmBooking);
router.put('/reject/:bookingId', bookingController.rejectBooking);
router.put('/complete/:bookingId', bookingController.completeBooking);

// Statistics routes (protected)
router.get('/stats/:restaurantId', bookingController.getBookingStats);

// Test routes (for development - remove in production)
router.post('/test', bookingController.createBooking); // Without auth for testing
router.get('/test/customer/:customerId', bookingController.getCustomerBookings);

module.exports = router;