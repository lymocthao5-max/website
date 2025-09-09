const express = require('express');
const router = express.Router();
const ReviewController = require('../controllers/ReviewController');
const auth = require('../middleware/auth');
const { validate, reviewSchema } = require('../middleware/validation');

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
router.get('/recent', ReviewController.getRecentReviews);
router.get('/stats', ReviewController.getRatingStats);
router.get('/barber/:barber_id', ReviewController.getReviewsByBarber);

// Authenticated routes
router.use(auth);

// Customer routes
router.post('/', validate(reviewSchema), ReviewController.createReview);
router.get('/my-reviews', ReviewController.getUserReviews);
router.get('/can-review/:booking_id', ReviewController.checkCanReview);
router.put('/:id', ReviewController.updateReview);
router.delete('/:id', ReviewController.deleteReview);

// Admin routes
router.get('/', checkRole(['admin']), ReviewController.getAllReviews);
router.put('/:id/approve', checkRole(['admin']), ReviewController.approveReview);

// Common routes
router.get('/:id', ReviewController.getReviewById);

module.exports = router;