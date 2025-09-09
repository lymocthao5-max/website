const express = require('express');
const router = express.Router();
const ServiceController = require('../controllers/ServiceController');
const auth = require('../middleware/auth');
const { validate, serviceSchema } = require('../middleware/validation');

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
router.get('/', ServiceController.getAllServices);
router.get('/categories', ServiceController.getCategories);
router.get('/search', ServiceController.searchServices);
router.get('/category/:category', ServiceController.getServicesByCategory);
router.get('/:id', ServiceController.getServiceById);

// Admin only routes
router.use(auth);
router.post('/', checkRole(['admin']), validate(serviceSchema), ServiceController.createService);
router.put('/:id', checkRole(['admin']), ServiceController.updateService);
router.delete('/:id', checkRole(['admin']), ServiceController.deleteService);
router.put('/:id/toggle-status', checkRole(['admin']), ServiceController.toggleServiceStatus);
router.get('/:id/stats', checkRole(['admin']), ServiceController.getServiceStats);

module.exports = router;