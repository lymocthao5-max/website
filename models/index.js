// Export tất cả models
const User = require('./User');
const Service = require('./Service');
const Barber = require('./Barber');
const Booking = require('./Booking');
const Review = require('./Review');
const WorkingHours = require('./WorkingHours');
const Promotion = require('./Promotion');
const LoyaltyTransaction = require('./LoyaltyTransaction');

module.exports = {
    User,
    Service,
    Barber,
    Booking,
    Review,
    WorkingHours,
    Promotion,
    LoyaltyTransaction
};