const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const { validate, userRegistrationSchema, userLoginSchema, changePasswordSchema } = require('../middleware/validation');
const { authLimiter } = require('../middleware/rateLimiter');
const auth = require('../middleware/auth');

// Apply auth rate limiter to all auth routes
router.use(authLimiter);

// Public routes
router.post('/register', validate(userRegistrationSchema), AuthController.register);
router.post('/login', validate(userLoginSchema), AuthController.login);
router.post('/forgot-password', AuthController.forgotPassword);
router.post('/refresh-token', AuthController.refreshToken);
router.post('/logout', AuthController.logout);

// Protected routes
router.get('/me', auth, AuthController.getMe);
router.put('/change-password', auth, validate(changePasswordSchema), AuthController.changePassword);

module.exports = router;