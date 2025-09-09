const express = require('express');
const router = express.Router();
const BookingController = require('../controllers/BookingController');
const auth = require('../middleware/auth');
const { validate, bookingSchema } = require('../middleware/validation');

// Check role middleware
const checkRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Insufficient permissions'
            });
        }

        next();
    };
};

// All routes require authentication
router.use(auth);

// Customer routes
router.post('/', validate(bookingSchema), BookingController.createBooking);
router.get('/my-bookings', BookingController.getUserBookings);
router.put('/:id', BookingController.updateBooking);
router.put('/:id/cancel', BookingController.cancelBooking);

// Admin/Staff routes
router.get('/', checkRole(['admin', 'staff']), BookingController.getAllBookings);
router.get('/upcoming', checkRole(['admin', 'staff']), BookingController.getUpcomingBookings);
router.get('/barber/:barber_id', checkRole(['admin', 'staff']), BookingController.getBarberBookings);
router.put('/:id/confirm', checkRole(['admin', 'staff']), BookingController.confirmBooking);
router.put('/:id/complete', checkRole(['admin', 'staff']), BookingController.completeBooking);
router.put('/:id/payment', checkRole(['admin', 'staff']), BookingController.updatePaymentStatus);
router.get('/stats', checkRole(['admin']), BookingController.getBookingStats);
router.delete('/:id', checkRole(['admin']), BookingController.deleteBooking);

// Common routes (accessible by owner or admin/staff)
router.get('/:id', BookingController.getBookingById);

module.exports = router;