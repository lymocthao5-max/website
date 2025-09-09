const { body, validationResult } = require('express-validator');

// Validation middleware
const validate = (validations) => {
    return async (req, res, next) => {
        // Run all validations
        await Promise.all(validations.map(validation => validation.run(req)));

        const errors = validationResult(req);
        if (errors.isEmpty()) {
            return next();
        }

        const extractedErrors = [];
        errors.array().map(err => extractedErrors.push({ 
            field: err.path || err.param, 
            message: err.msg 
        }));

        return res.status(422).json({
            success: false,
            message: 'Validation failed',
            errors: extractedErrors,
            timestamp: new Date().toISOString()
        });
    };
};

// User validation schemas
const userRegistrationSchema = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Name must be between 2 and 100 characters'),
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long'),
    body('phone')
        .optional()
        .isMobilePhone('vi-VN')
        .withMessage('Please provide a valid Vietnamese phone number'),
    body('role')
        .optional()
        .isIn(['customer', 'admin', 'staff'])
        .withMessage('Role must be customer, admin, or staff')
];

const userLoginSchema = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    body('password')
        .notEmpty()
        .withMessage('Password is required')
];

const userUpdateSchema = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Name must be between 2 and 100 characters'),
    body('phone')
        .optional()
        .isMobilePhone('vi-VN')
        .withMessage('Please provide a valid Vietnamese phone number'),
    body('address')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Address must not exceed 500 characters'),
    body('date_of_birth')
        .optional()
        .isISO8601()
        .withMessage('Please provide a valid date')
];

const changePasswordSchema = [
    body('currentPassword')
        .notEmpty()
        .withMessage('Current password is required'),
    body('newPassword')
        .isLength({ min: 6 })
        .withMessage('New password must be at least 6 characters long'),
    body('confirmPassword')
        .custom((value, { req }) => {
            if (value !== req.body.newPassword) {
                throw new Error('Password confirmation does not match password');
            }
            return true;
        })
];

// Service validation schemas
const serviceSchema = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Service name must be between 2 and 100 characters'),
    body('price')
        .isFloat({ min: 0 })
        .withMessage('Price must be a positive number'),
    body('duration')
        .isInt({ min: 1 })
        .withMessage('Duration must be a positive integer (minutes)'),
    body('category')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Category must be between 2 and 50 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Description must not exceed 1000 characters')
];

// Barber validation schemas
const barberSchema = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Barber name must be between 2 and 100 characters'),
    body('phone')
        .isMobilePhone('vi-VN')
        .withMessage('Please provide a valid Vietnamese phone number'),
    body('email')
        .optional()
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    body('experience_years')
        .optional()
        .isInt({ min: 0, max: 50 })
        .withMessage('Experience years must be between 0 and 50'),
    body('salary')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Salary must be a positive number'),
    body('commission_rate')
        .optional()
        .isFloat({ min: 0, max: 1 })
        .withMessage('Commission rate must be between 0 and 1')
];

// Booking validation schemas
const bookingSchema = [
    body('service_id')
        .isUUID()
        .withMessage('Service ID must be a valid UUID'),
    body('booking_date')
        .isISO8601()
        .withMessage('Please provide a valid booking date'),
    body('booking_time')
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .withMessage('Please provide a valid time in HH:MM format'),
    body('barber_id')
        .optional()
        .isUUID()
        .withMessage('Barber ID must be a valid UUID'),
    body('notes')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Notes must not exceed 1000 characters')
];

// Review validation schemas
const reviewSchema = [
    body('booking_id')
        .isUUID()
        .withMessage('Booking ID must be a valid UUID'),
    body('rating')
        .isInt({ min: 1, max: 5 })
        .withMessage('Rating must be between 1 and 5'),
    body('comment')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Comment must not exceed 1000 characters'),
    body('is_anonymous')
        .optional()
        .isBoolean()
        .withMessage('is_anonymous must be a boolean value')
];

module.exports = {
    validate,
    userRegistrationSchema,
    userLoginSchema,
    userUpdateSchema,
    changePasswordSchema,
    serviceSchema,
    barberSchema,
    bookingSchema,
    reviewSchema
};