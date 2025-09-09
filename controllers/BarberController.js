const { Barber, WorkingHours } = require('../models');

class BarberController {
    // Lấy tất cả barbers
    static async getAllBarbers(req, res) {
        try {
            const { is_active, page = 1, limit = 20 } = req.query;
            const pool = req.app.locals.db;

            const options = {
                is_active: is_active !== undefined ? is_active === 'true' : true,
                page: parseInt(page),
                limit: parseInt(limit)
            };

            const barbers = await Barber.findAll(pool, options);

            res.json({
                success: true,
                data: barbers,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: barbers.length
                }
            });

        } catch (error) {
            console.error('Get all barbers error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy danh sách thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy barber theo ID
    static async getBarberById(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const barber = await Barber.findById(pool, id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            // Lấy thêm lịch làm việc và reviews
            const workingHours = await barber.getWorkingHours(pool);
            const reviews = await barber.getReviews(pool, { limit: 5 });

            res.json({
                success: true,
                data: {
                    ...barber,
                    working_hours: workingHours,
                    recent_reviews: reviews
                }
            });

        } catch (error) {
            console.error('Get barber by ID error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy thông tin thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy barbers có sẵn trong ngày và giờ cụ thể
    static async getAvailableBarbers(req, res) {
        try {
            const { date, start_time, duration } = req.query;

            // Validation
            if (!date || !start_time || !duration) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng cung cấp ngày, giờ bắt đầu và thời gian dịch vụ'
                });
            }

            // Kiểm tra date format
            const bookingDate = new Date(date);
            if (isNaN(bookingDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: 'Định dạng ngày không hợp lệ'
                });
            }

            // Kiểm tra không được đặt lịch trong quá khứ
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (bookingDate < today) {
                return res.status(400).json({
                    success: false,
                    message: 'Không thể đặt lịch trong quá khứ'
                });
            }

            const pool = req.app.locals.db;
            const availableBarbers = await Barber.getAvailableBarbers(
                pool, 
                date, 
                start_time, 
                parseInt(duration)
            );

            res.json({
                success: true,
                data: availableBarbers,
                query: {
                    date,
                    start_time,
                    duration: parseInt(duration)
                }
            });

        } catch (error) {
            console.error('Get available barbers error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy danh sách thợ cắt tóc có sẵn',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy lịch trống của barber trong ngày
    static async getBarberAvailableSlots(req, res) {
        try {
            const { id } = req.params;
            const { date } = req.query;

            if (!date) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng cung cấp ngày'
                });
            }

            const pool = req.app.locals.db;

            const barber = await Barber.findById(pool, id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            const availableSlots = await barber.getAvailableSlots(pool, date);

            res.json({
                success: true,
                data: availableSlots,
                barber: {
                    id: barber.id,
                    name: barber.name
                },
                date
            });

        } catch (error) {
            console.error('Get barber available slots error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy lịch trống của thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Tạo barber mới (Admin only)
    static async createBarber(req, res) {
        try {
            const { 
                name, email, phone, specialties, experience_years, 
                avatar_url, bio, hire_date, salary, commission_rate 
            } = req.body;

            // Validation
            if (!name || !phone) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin bắt buộc (tên, số điện thoại)'
                });
            }

            // Validate email format nếu có
            if (email) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(email)) {
                    return res.status(400).json({
                        success: false,
                        message: 'Email không hợp lệ'
                    });
                }
            }

            const pool = req.app.locals.db;

            // Kiểm tra email đã tồn tại (nếu có)
            if (email) {
                const existingBarber = await pool.request()
                    .input('email', email)
                    .query('SELECT id FROM barbers WHERE email = @email AND is_active = 1');
                
                if (existingBarber.recordset.length > 0) {
                    return res.status(409).json({
                        success: false,
                        message: 'Email đã được sử dụng'
                    });
                }
            }

            const barberData = new Barber({
                name,
                email,
                phone,
                specialties,
                experience_years: experience_years ? parseInt(experience_years) : 0,
                avatar_url,
                bio,
                hire_date,
                salary: salary ? parseFloat(salary) : null,
                commission_rate: commission_rate ? parseFloat(commission_rate) : 0.00
            });

            const newBarber = await barberData.create(pool);

            // Tạo lịch làm việc mặc định
            await WorkingHours.createDefaultSchedule(pool, newBarber.id);

            res.status(201).json({
                success: true,
                message: 'Tạo thợ cắt tóc thành công',
                data: newBarber
            });

        } catch (error) {
            console.error('Create barber error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi tạo thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Cập nhật barber (Admin only)
    static async updateBarber(req, res) {
        try {
            const { id } = req.params;
            const { 
                name, email, phone, specialties, experience_years, 
                avatar_url, bio, salary, commission_rate, is_active 
            } = req.body;

            const pool = req.app.locals.db;

            const barber = await Barber.findById(pool, id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            // Validate email format nếu có
            if (email && email !== barber.email) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(email)) {
                    return res.status(400).json({
                        success: false,
                        message: 'Email không hợp lệ'
                    });
                }

                // Kiểm tra email đã tồn tại
                const existingBarber = await pool.request()
                    .input('email', email)
                    .input('current_id', id)
                    .query('SELECT id FROM barbers WHERE email = @email AND id != @current_id AND is_active = 1');
                
                if (existingBarber.recordset.length > 0) {
                    return res.status(409).json({
                        success: false,
                        message: 'Email đã được sử dụng'
                    });
                }
            }

            // Cập nhật thông tin
            if (name !== undefined) barber.name = name;
            if (email !== undefined) barber.email = email;
            if (phone !== undefined) barber.phone = phone;
            if (specialties !== undefined) barber.specialties = specialties;
            if (experience_years !== undefined) barber.experience_years = parseInt(experience_years);
            if (avatar_url !== undefined) barber.avatar_url = avatar_url;
            if (bio !== undefined) barber.bio = bio;
            if (salary !== undefined) barber.salary = salary ? parseFloat(salary) : null;
            if (commission_rate !== undefined) barber.commission_rate = parseFloat(commission_rate);
            if (is_active !== undefined) barber.is_active = is_active;

            const updatedBarber = await barber.update(pool);

            res.json({
                success: true,
                message: 'Cập nhật thợ cắt tóc thành công',
                data: updatedBarber
            });

        } catch (error) {
            console.error('Update barber error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Xóa barber (Admin only)
    static async deleteBarber(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const barber = await Barber.findById(pool, id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            // Kiểm tra có booking trong tương lai không
            const futureBookings = await pool.request()
                .input('barber_id', id)
                .input('today', new Date())
                .query(`
                    SELECT COUNT(*) as count 
                    FROM bookings 
                    WHERE barber_id = @barber_id 
                    AND booking_date >= @today
                    AND status NOT IN ('cancelled', 'no_show')
                `);

            if (futureBookings.recordset[0].count > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Không thể xóa thợ cắt tóc có lịch hẹn trong tương lai. Vui lòng vô hiệu hóa thay vì xóa.'
                });
            }

            await barber.delete(pool);

            res.json({
                success: true,
                message: 'Xóa thợ cắt tóc thành công'
            });

        } catch (error) {
            console.error('Delete barber error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi xóa thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy thống kê barber (Admin only)
    static async getBarberStats(req, res) {
        try {
            const { id } = req.params;
            const { start_date, end_date } = req.query;

            // Validation dates
            if (!start_date || !end_date) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng cung cấp ngày bắt đầu và ngày kết thúc'
                });
            }

            const pool = req.app.locals.db;

            const barber = await Barber.findById(pool, id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            const stats = await barber.getStats(pool, start_date, end_date);

            res.json({
                success: true,
                data: {
                    barber: barber,
                    stats: stats,
                    period: {
                        start_date,
                        end_date
                    }
                }
            });

        } catch (error) {
            console.error('Get barber stats error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy thống kê thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy reviews của barber
    static async getBarberReviews(req, res) {
        try {
            const { id } = req.params;
            const { page = 1, limit = 10, is_approved = true } = req.query;

            const pool = req.app.locals.db;

            const barber = await Barber.findById(pool, id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            const options = {
                page: parseInt(page),
                limit: parseInt(limit),
                is_approved: is_approved === 'true'
            };

            const reviews = await barber.getReviews(pool, options);

            res.json({
                success: true,
                data: reviews,
                barber: {
                    id: barber.id,
                    name: barber.name,
                    rating: barber.rating
                },
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: reviews.length
                }
            });

        } catch (error) {
            console.error('Get barber reviews error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy đánh giá của thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Cập nhật rating của barber (thường được gọi tự động khi có review mới)
    static async updateBarberRating(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const barber = await Barber.findById(pool, id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            const newRating = await barber.updateRating(pool);

            res.json({
                success: true,
                message: 'Cập nhật rating thành công',
                data: {
                    barber_id: barber.id,
                    name: barber.name,
                    new_rating: newRating
                }
            });

        } catch (error) {
            console.error('Update barber rating error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật rating',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }
}

module.exports = BarberController;