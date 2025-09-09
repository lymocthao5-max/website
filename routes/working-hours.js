const express = require('express');
const router = express.Router();
const WorkingHoursController = require('../controllers/WorkingHoursController');
const auth = require('../middleware/auth');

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
router.get('/barber/:barber_id', WorkingHoursController.getBarberWorkingHours);
router.get('/barber/:barber_id/day/:day_of_week', WorkingHoursController.getBarberWorkingHoursByDay);
router.get('/day/:day_of_week/barbers', WorkingHoursController.getAvailableBarbersForDay);
router.get('/check-availability', WorkingHoursController.checkBarberAvailability);

// Admin only routes
router.use(auth);
router.use(checkRole(['admin']));

router.post('/', WorkingHoursController.createWorkingHours);
router.put('/:id', WorkingHoursController.updateWorkingHours);
router.put('/barber/:barber_id/schedule', WorkingHoursController.updateBarberSchedule);
router.post('/barber/:barber_id/default', WorkingHoursController.createDefaultSchedule);
router.delete('/:id', WorkingHoursController.deleteWorkingHours);

module.exports = router;