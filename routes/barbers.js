const express = require('express');
const router = express.Router();
const BarberController = require('../controllers/BarberController');
const auth = require('../middleware/auth');
const { validate, barberSchema } = require('../middleware/validation');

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

// Public routes
router.get('/', BarberController.getAllBarbers);
router.get('/available', BarberController.getAvailableBarbers);
router.get('/:id', BarberController.getBarberById);
router.get('/:id/reviews', BarberController.getBarberReviews);
router.get('/:id/available-slots', BarberController.getBarberAvailableSlots);
router.get('/:id/working-hours', BarberController.getBarberWorkingHours);

// Admin only routes
router.use(auth);
router.post('/', checkRole(['admin']), validate(barberSchema), BarberController.createBarber);
router.put('/:id', checkRole(['admin']), BarberController.updateBarber);
router.delete('/:id', checkRole(['admin']), BarberController.deleteBarber);
router.get('/:id/stats', checkRole(['admin']), BarberController.getBarberStats);
router.put('/:id/rating', checkRole(['admin']), BarberController.updateBarberRating);
router.put('/:id/working-hours', checkRole(['admin']), BarberController.updateBarberWorkingHours);

module.exports = router;