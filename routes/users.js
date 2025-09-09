const express = require('express');
const router = express.Router();
const UserController = require('../controllers/UserController');
const auth = require('../middleware/auth');
const { validate, userUpdateSchema } = require('../middleware/validation');

// All routes require authentication
router.use(auth);

// User profile routes
router.get('/profile', UserController.getProfile);
router.put('/profile', validate(userUpdateSchema), UserController.updateProfile);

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

// Admin only routes
router.get('/', checkRole(['admin']), UserController.getAllUsers);
router.post('/', checkRole(['admin']), UserController.createUser);
router.get('/:id', checkRole(['admin']), UserController.getUserById);
router.put('/:id', checkRole(['admin']), UserController.updateUser);
router.delete('/:id', checkRole(['admin']), UserController.deleteUser);
router.put('/:id/loyalty-points', checkRole(['admin']), UserController.updateLoyaltyPoints);

module.exports = router;