const { Booking, Service, Barber, User, Review } = require('../models');

class BookingController {
    // Tạo booking mới
    static async createBooking(req, res) {
        try {
            const { service_id, barber_id, booking_date, booking_time, notes } = req.body;
            const user_id = req.user.userId;

            // Validation
            if (!service_id || !booking_date || !booking_time) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin bắt buộc'
                });
            }

            const pool = req.app.locals.db;

            // Kiểm tra service tồn tại
            const service = await Service.findById(pool, service_id);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    message: 'Dịch vụ không tồn tại'
                });
            }

            // Kiểm tra barber tồn tại (nếu có chỉ định)
            let barber = null;
            if (barber_id) {
                barber = await Barber.findById(pool, barber_id);
                if (!barber) {
                    return res.status(404).json({
                        success: false,
                        message: 'Thợ cắt tóc không tồn tại'
                    });
                }
            } else {
                // Tự động chọn barber có sẵn
                const availableBarbers = await Barber.getAvailableBarbers(
                    pool, booking_date, booking_time, service.duration
                );
                
                if (availableBarbers.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'Không có thợ cắt tóc nào có sẵn trong thời gian này'
                    });
                }
                
                barber = availableBarbers[0]; // Chọn barber đầu tiên (rating cao nhất)
            }

            // Tính thời gian kết thúc
            const startTime = new Date(`1970-01-01T${booking_time}`);
            const endTime = new Date(startTime.getTime() + service.duration * 60000);
            const end_time = endTime.toTimeString().substr(0, 8);

            // Kiểm tra slot có trống không
            const isAvailable = await Booking.isSlotAvailable(
                pool, barber.id, booking_date, booking_time, end_time
            );

            if (!isAvailable) {
                return res.status(400).json({
                    success: false,
                    message: 'Thời gian này đã được đặt. Vui lòng chọn thời gian khác.'
                });
            }

            // Tạo booking
            const bookingData = new Booking({
                user_id,
                service_id,
                barber_id: barber.id,
                booking_date,
                booking_time,
                end_time,
                total_price: service.price,
                final_price: service.price, // Chưa áp dụng giảm giá
                notes
            });

            const newBooking = await bookingData.create(pool);

            // Lấy thông tin đầy đủ của booking
            const bookingDetails = await Booking.findById(pool, newBooking.id);

            res.status(201).json({
                success: true,
                message: 'Đặt lịch thành công',
                data: bookingDetails
            });

        } catch (error) {
            console.error('Create booking error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi tạo booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy bookings của user hiện tại
    static async getUserBookings(req, res) {
        try {
            const { status, page = 1, limit = 10 } = req.query;
            const user_id = req.user.userId;
            const pool = req.app.locals.db;

            const options = {
                status,
                page: parseInt(page),
                limit: parseInt(limit)
            };

            const bookings = await Booking.findByUserId(pool, user_id, options);

            res.json({
                success: true,
                data: bookings,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: bookings.length
                }
            });

        } catch (error) {
            console.error('Get user bookings error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy danh sách booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy booking theo ID
    static async getBookingById(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const booking = await Booking.findById(pool, id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy booking'
                });
            }

            // Kiểm tra quyền truy cập
            if (req.user.role !== 'admin' && booking.user_id !== req.user.userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền truy cập booking này'
                });
            }

            res.json({
                success: true,
                data: booking
            });

        } catch (error) {
            console.error('Get booking by ID error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy thông tin booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy tất cả bookings (Admin only)
    static async getAllBookings(req, res) {
        try {
            const { status, date, barber_id, page = 1, limit = 20 } = req.query;
            const pool = req.app.locals.db;

            const options = {
                status,
                date,
                barber_id,
                page: parseInt(page),
                limit: parseInt(limit)
            };

            const bookings = await Booking.findAll(pool, options);

            res.json({
                success: true,
                data: bookings,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: bookings.length
                }
            });

        } catch (error) {
            console.error('Get all bookings error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy danh sách tất cả booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy bookings theo barber (Admin/Staff only)
    static async getBarberBookings(req, res) {
        try {
            const { barber_id } = req.params;
            const { date, status, page = 1, limit = 20 } = req.query;
            const pool = req.app.locals.db;

            const options = {
                date,
                status,
                page: parseInt(page),
                limit: parseInt(limit)
            };

            const bookings = await Booking.findByBarberId(pool, barber_id, options);

            res.json({
                success: true,
                data: bookings,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: bookings.length
                }
            });

        } catch (error) {
            console.error('Get barber bookings error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy booking của thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Cập nhật booking
    static async updateBooking(req, res) {
        try {
            const { id } = req.params;
            const { barber_id, booking_date, booking_time, notes } = req.body;
            const pool = req.app.locals.db;

            const booking = await Booking.findById(pool, id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy booking'
                });
            }

            // Kiểm tra quyền sửa
            if (req.user.role !== 'admin' && booking.user_id !== req.user.userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền sửa booking này'
                });
            }

            // Chỉ cho phép sửa booking có status pending hoặc confirmed
            if (!['pending', 'confirmed'].includes(booking.status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Chỉ có thể sửa booking đang chờ xác nhận hoặc đã xác nhận'
                });
            }

            // Nếu thay đổi thời gian hoặc barber, cần kiểm tra lại availability
            if (barber_id || booking_date || booking_time) {
                const newBarberId = barber_id || booking.barber_id;
                const newDate = booking_date || booking.booking_date;
                const newTime = booking_time || booking.booking_time;

                // Lấy thông tin service để tính end_time
                const service = await Service.findById(pool, booking.service_id);
                const startTime = new Date(`1970-01-01T${newTime}`);
                const endTime = new Date(startTime.getTime() + service.duration * 60000);
                const end_time = endTime.toTimeString().substr(0, 8);

                // Kiểm tra slot có trống không (loại trừ booking hiện tại)
                const isAvailable = await Booking.isSlotAvailable(
                    pool, newBarberId, newDate, newTime, end_time, id
                );

                if (!isAvailable) {
                    return res.status(400).json({
                        success: false,
                        message: 'Thời gian mới đã được đặt. Vui lòng chọn thời gian khác.'
                    });
                }

                // Cập nhật thông tin
                if (barber_id) booking.barber_id = barber_id;
                if (booking_date) booking.booking_date = booking_date;
                if (booking_time) {
                    booking.booking_time = booking_time;
                    booking.end_time = end_time;
                }
            }

            if (notes !== undefined) booking.notes = notes;

            const updatedBooking = await booking.update(pool);
            const bookingDetails = await Booking.findById(pool, updatedBooking.id);

            res.json({
                success: true,
                message: 'Cập nhật booking thành công',
                data: bookingDetails
            });

        } catch (error) {
            console.error('Update booking error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Cập nhật trạng thái booking
    static async updateBookingStatus(req, res) {
        try {
            const { id } = req.params;
            const { status, cancellation_reason } = req.body;
            const pool = req.app.locals.db;

            // Validation
            const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Trạng thái không hợp lệ'
                });
            }

            const booking = await Booking.findById(pool, id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy booking'
                });
            }

            // Kiểm tra quyền cập nhật trạng thái
            const canUpdate = req.user.role === 'admin' || 
                             req.user.role === 'staff' || 
                             (booking.user_id === req.user.userId && status === 'cancelled');

            if (!canUpdate) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền cập nhật trạng thái booking này'
                });
            }

            // Kiểm tra logic chuyển trạng thái
            const statusTransitions = {
                'pending': ['confirmed', 'cancelled'],
                'confirmed': ['in_progress', 'cancelled', 'no_show'],
                'in_progress': ['completed', 'cancelled'],
                'completed': [], // Không thể chuyển từ completed
                'cancelled': [], // Không thể chuyển từ cancelled
                'no_show': [] // Không thể chuyển từ no_show
            };

            if (!statusTransitions[booking.status].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: `Không thể chuyển từ trạng thái ${booking.status} sang ${status}`
                });
            }

            // Cập nhật trạng thái
            const success = await booking.updateStatus(pool, status, cancellation_reason);
            if (!success) {
                return res.status(500).json({
                    success: false,
                    message: 'Không thể cập nhật trạng thái booking'
                });
            }

            // Nếu booking completed, cộng điểm thưởng cho user
            if (status === 'completed') {
                try {
                    const user = await User.findById(pool, booking.user_id);
                    if (user) {
                        const points = Math.floor(booking.final_price / 1000); // 1 điểm cho mỗi 1000đ
                        await user.updateLoyaltyPoints(pool, points);
                    }
                } catch (pointsError) {
                    console.error('Error updating loyalty points:', pointsError);
                    // Không throw error vì booking đã thành công
                }
            }

            const updatedBooking = await Booking.findById(pool, id);

            res.json({
                success: true,
                message: `Cập nhật trạng thái booking thành ${status} thành công`,
                data: updatedBooking
            });

        } catch (error) {
            console.error('Update booking status error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật trạng thái booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Cập nhật trạng thái thanh toán
    static async updatePaymentStatus(req, res) {
        try {
            const { id } = req.params;
            const { payment_status, payment_method } = req.body;
            const pool = req.app.locals.db;

            // Validation
            const validPaymentStatuses = ['unpaid', 'paid', 'refunded'];
            if (!validPaymentStatuses.includes(payment_status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Trạng thái thanh toán không hợp lệ'
                });
            }

            const booking = await Booking.findById(pool, id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy booking'
                });
            }

            // Chỉ admin/staff mới có thể cập nhật trạng thái thanh toán
            if (!['admin', 'staff'].includes(req.user.role)) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền cập nhật trạng thái thanh toán'
                });
            }

            const success = await booking.updatePaymentStatus(pool, payment_status, payment_method);
            if (!success) {
                return res.status(500).json({
                    success: false,
                    message: 'Không thể cập nhật trạng thái thanh toán'
                });
            }

            const updatedBooking = await Booking.findById(pool, id);

            res.json({
                success: true,
                message: `Cập nhật trạng thái thanh toán thành ${payment_status} thành công`,
                data: updatedBooking
            });

        } catch (error) {
            console.error('Update payment status error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật trạng thái thanh toán',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Hủy booking
    static async cancelBooking(req, res) {
        try {
            const { id } = req.params;
            const { cancellation_reason } = req.body;
            const pool = req.app.locals.db;

            const booking = await Booking.findById(pool, id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy booking'
                });
            }

            // Kiểm tra quyền hủy
            if (req.user.role !== 'admin' && booking.user_id !== req.user.userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền hủy booking này'
                });
            }

            // Chỉ cho phép hủy booking có status pending hoặc confirmed
            if (!['pending', 'confirmed'].includes(booking.status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Chỉ có thể hủy booking đang chờ xác nhận hoặc đã xác nhận'
                });
            }

            // Kiểm tra thời gian hủy (ví dụ: chỉ cho phép hủy trước 2 giờ)
            const bookingDateTime = new Date(`${booking.booking_date}T${booking.booking_time}`);
            const now = new Date();
            const timeDiff = bookingDateTime.getTime() - now.getTime();
            const hoursDiff = timeDiff / (1000 * 60 * 60);

            if (hoursDiff < 2 && req.user.role === 'customer') {
                return res.status(400).json({
                    success: false,
                    message: 'Chỉ có thể hủy booking trước 2 giờ so với giờ hẹn'
                });
            }

            const success = await booking.updateStatus(pool, 'cancelled', cancellation_reason);
            if (!success) {
                return res.status(500).json({
                    success: false,
                    message: 'Không thể hủy booking'
                });
            }

            const updatedBooking = await Booking.findById(pool, id);

            res.json({
                success: true,
                message: 'Hủy booking thành công',
                data: updatedBooking
            });

        } catch (error) {
            console.error('Cancel booking error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi hủy booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Xóa booking (Admin only)
    static async deleteBooking(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const booking = await Booking.findById(pool, id);
            if (!booking) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy booking'
                });
            }

            await booking.delete(pool);

            res.json({
                success: true,
                message: 'Xóa booking thành công'
            });

        } catch (error) {
            console.error('Delete booking error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi xóa booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy thống kê bookings (Admin only)
    static async getBookingStats(req, res) {
        try {
            const { start_date, end_date } = req.query;

            // Validation dates
            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng cung cấp ngày bắt đầu và ngày kết thúc'
                });
            }

            const pool = req.app.locals.db;
            const stats = await Booking.getStats(pool, start_date, end_date);

            res.json({
                success: true,
                data: stats,
                period: {
                    start_date,
                    end_date
                }
            });

        } catch (error) {
            console.error('Get booking stats error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy thống kê booking',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy bookings sắp tới
    static async getUpcomingBookings(req, res) {
        try {
            const { barber_id, hours = 24, limit = 10 } = req.query;
            const pool = req.app.locals.db;

            const options = {
                barber_id,
                hours: parseInt(hours),
                limit: parseInt(limit)
            };

            const upcomingBookings = await Booking.getUpcoming(pool, options);

            res.json({
                success: true,
                data: upcomingBookings,
                query: options
            });

        } catch (error) {
            console.error('Get upcoming bookings error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy booking sắp tới',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }
}

module.exports = BookingController;