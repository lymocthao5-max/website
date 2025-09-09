const sql = require('mssql');

class Booking {
    constructor(data) {
        this.id = data.id;
        this.user_id = data.user_id;
        this.service_id = data.service_id;
        this.barber_id = data.barber_id;
        this.booking_date = data.booking_date;
        this.booking_time = data.booking_time;
        this.end_time = data.end_time;
        this.status = data.status || 'pending';
        this.total_price = data.total_price;
        this.discount_amount = data.discount_amount || 0.00;
        this.final_price = data.final_price;
        this.payment_status = data.payment_status || 'unpaid';
        this.payment_method = data.payment_method;
        this.notes = data.notes;
        this.cancellation_reason = data.cancellation_reason;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    // Tạo booking mới
    static async create(bookingData) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('user_id', sql.UniqueIdentifier, bookingData.user_id)
                .input('service_id', sql.UniqueIdentifier, bookingData.service_id)
                .input('barber_id', sql.UniqueIdentifier, bookingData.barber_id)
                .input('booking_date', sql.Date, bookingData.booking_date)
                .input('booking_time', sql.Time, bookingData.booking_time)
                .input('end_time', sql.Time, bookingData.end_time)
                .input('total_price', sql.Decimal(10, 2), bookingData.total_price)
                .input('discount_amount', sql.Decimal(10, 2), bookingData.discount_amount || 0.00)
                .input('final_price', sql.Decimal(10, 2), bookingData.final_price)
                .input('payment_method', sql.NVarChar(50), bookingData.payment_method)
                .input('notes', sql.NText, bookingData.notes)
                .query(`
                    INSERT INTO bookings (user_id, service_id, barber_id, booking_date, booking_time, end_time, 
                                        total_price, discount_amount, final_price, payment_method, notes)
                    OUTPUT INSERTED.*
                    VALUES (@user_id, @service_id, @barber_id, @booking_date, @booking_time, @end_time,
                           @total_price, @discount_amount, @final_price, @payment_method, @notes)
                `);
            
            return new Booking(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    // Tìm booking theo ID
    static async findById(id) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, id)
                .query(`
                    SELECT b.*, u.name as user_name, u.email as user_email, u.phone as user_phone,
                           s.name as service_name, s.duration as service_duration,
                           br.name as barber_name
                    FROM bookings b
                    LEFT JOIN users u ON b.user_id = u.id
                    LEFT JOIN services s ON b.service_id = s.id
                    LEFT JOIN barbers br ON b.barber_id = br.id
                    WHERE b.id = @id
                `);
            
            return result.recordset.length > 0 ? new Booking(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tất cả bookings với filters
    static async findAll(filters = {}) {
        try {
            const pool = await sql.connect();
            let query = `
                SELECT b.*, u.name as user_name, u.email as user_email, u.phone as user_phone,
                       s.name as service_name, s.duration as service_duration,
                       br.name as barber_name
                FROM bookings b
                LEFT JOIN users u ON b.user_id = u.id
                LEFT JOIN services s ON b.service_id = s.id
                LEFT JOIN barbers br ON b.barber_id = br.id
                WHERE 1=1
            `;
            const request = pool.request();

            if (filters.user_id) {
                query += ' AND b.user_id = @user_id';
                request.input('user_id', sql.UniqueIdentifier, filters.user_id);
            }

            if (filters.barber_id) {
                query += ' AND b.barber_id = @barber_id';
                request.input('barber_id', sql.UniqueIdentifier, filters.barber_id);
            }

            if (filters.service_id) {
                query += ' AND b.service_id = @service_id';
                request.input('service_id', sql.UniqueIdentifier, filters.service_id);
            }

            if (filters.status) {
                query += ' AND b.status = @status';
                request.input('status', sql.NVarChar(20), filters.status);
            }

            if (filters.payment_status) {
                query += ' AND b.payment_status = @payment_status';
                request.input('payment_status', sql.NVarChar(20), filters.payment_status);
            }

            if (filters.date_from) {
                query += ' AND b.booking_date >= @date_from';
                request.input('date_from', sql.Date, filters.date_from);
            }

            if (filters.date_to) {
                query += ' AND b.booking_date <= @date_to';
                request.input('date_to', sql.Date, filters.date_to);
            }

            if (filters.search) {
                query += ' AND (u.name LIKE @search OR u.email LIKE @search OR s.name LIKE @search)';
                request.input('search', sql.NVarChar(255), `%${filters.search}%`);
            }

            query += ' ORDER BY b.booking_date DESC, b.booking_time DESC';

            if (filters.limit) {
                query = `SELECT TOP (${filters.limit}) * FROM (${query}) as subquery`;
            }

            const result = await request.query(query);
            return result.recordset.map(booking => new Booking(booking));
        } catch (error) {
            throw error;
        }
    }

    // Lấy bookings theo user
    static async findByUser(userId, filters = {}) {
        try {
            const pool = await sql.connect();
            let query = `
                SELECT b.*, s.name as service_name, s.duration as service_duration,
                       br.name as barber_name
                FROM bookings b
                LEFT JOIN services s ON b.service_id = s.id
                LEFT JOIN barbers br ON b.barber_id = br.id
                WHERE b.user_id = @user_id
            `;
            const request = pool.request().input('user_id', sql.UniqueIdentifier, userId);

            if (filters.status) {
                query += ' AND b.status = @status';
                request.input('status', sql.NVarChar(20), filters.status);
            }

            if (filters.date_from) {
                query += ' AND b.booking_date >= @date_from';
                request.input('date_from', sql.Date, filters.date_from);
            }

            if (filters.date_to) {
                query += ' AND b.booking_date <= @date_to';
                request.input('date_to', sql.Date, filters.date_to);
            }

            query += ' ORDER BY b.booking_date DESC, b.booking_time DESC';

            const result = await request.query(query);
            return result.recordset.map(booking => new Booking(booking));
        } catch (error) {
            throw error;
        }
    }

    // Lấy bookings theo barber
    static async findByBarber(barberId, filters = {}) {
        try {
            const pool = await sql.connect();
            let query = `
                SELECT b.*, u.name as user_name, u.phone as user_phone,
                       s.name as service_name, s.duration as service_duration
                FROM bookings b
                LEFT JOIN users u ON b.user_id = u.id
                LEFT JOIN services s ON b.service_id = s.id
                WHERE b.barber_id = @barber_id
            `;
            const request = pool.request().input('barber_id', sql.UniqueIdentifier, barberId);

            if (filters.status) {
                query += ' AND b.status = @status';
                request.input('status', sql.NVarChar(20), filters.status);
            }

            if (filters.date_from) {
                query += ' AND b.booking_date >= @date_from';
                request.input('date_from', sql.Date, filters.date_from);
            }

            if (filters.date_to) {
                query += ' AND b.booking_date <= @date_to';
                request.input('date_to', sql.Date, filters.date_to);
            }

            query += ' ORDER BY b.booking_date ASC, b.booking_time ASC';

            const result = await request.query(query);
            return result.recordset.map(booking => new Booking(booking));
        } catch (error) {
            throw error;
        }
    }

    // Kiểm tra xung đột lịch
    static async checkConflict(barberId, date, startTime, endTime, excludeBookingId = null) {
        try {
            const pool = await sql.connect();
            const request = pool.request()
                .input('barber_id', sql.UniqueIdentifier, barberId)
                .input('date', sql.Date, date)
                .input('start_time', sql.Time, startTime)
                .input('end_time', sql.Time, endTime);

            let query = `
                SELECT COUNT(*) as conflict_count
                FROM bookings
                WHERE barber_id = @barber_id
                AND booking_date = @date
                AND status NOT IN ('cancelled', 'no_show')
                AND (
                    (booking_time < @end_time AND end_time > @start_time)
                )
            `;

            if (excludeBookingId) {
                query += ' AND id != @exclude_id';
                request.input('exclude_id', sql.UniqueIdentifier, excludeBookingId);
            }

            const result = await request.query(query);
            return result.recordset[0].conflict_count > 0;
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật booking
    async update(updateData) {
        try {
            const pool = await sql.connect();
            const request = pool.request().input('id', sql.UniqueIdentifier, this.id);
            
            let setClause = [];

            if (updateData.booking_date !== undefined) {
                setClause.push('booking_date = @booking_date');
                request.input('booking_date', sql.Date, updateData.booking_date);
            }

            if (updateData.booking_time !== undefined) {
                setClause.push('booking_time = @booking_time');
                request.input('booking_time', sql.Time, updateData.booking_time);
            }

            if (updateData.end_time !== undefined) {
                setClause.push('end_time = @end_time');
                request.input('end_time', sql.Time, updateData.end_time);
            }

            if (updateData.status !== undefined) {
                setClause.push('status = @status');
                request.input('status', sql.NVarChar(20), updateData.status);
            }

            if (updateData.payment_status !== undefined) {
                setClause.push('payment_status = @payment_status');
                request.input('payment_status', sql.NVarChar(20), updateData.payment_status);
            }

            if (updateData.payment_method !== undefined) {
                setClause.push('payment_method = @payment_method');
                request.input('payment_method', sql.NVarChar(50), updateData.payment_method);
            }

            if (updateData.notes !== undefined) {
                setClause.push('notes = @notes');
                request.input('notes', sql.NText, updateData.notes);
            }

            if (updateData.cancellation_reason !== undefined) {
                setClause.push('cancellation_reason = @cancellation_reason');
                request.input('cancellation_reason', sql.NText, updateData.cancellation_reason);
            }

            if (setClause.length === 0) {
                return this;
            }

            const result = await request.query(`
                UPDATE bookings 
                SET ${setClause.join(', ')}
                OUTPUT INSERTED.*
                WHERE id = @id
            `);

            if (result.recordset.length > 0) {
                Object.assign(this, result.recordset[0]);
            }

            return this;
        } catch (error) {
            throw error;
        }
    }

    // Hủy booking
    async cancel(reason) {
        try {
            await this.update({
                status: 'cancelled',
                cancellation_reason: reason
            });
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Xác nhận booking
    async confirm() {
        try {
            await this.update({ status: 'confirmed' });
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Hoàn thành booking
    async complete() {
        try {
            await this.update({ status: 'completed' });
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật trạng thái thanh toán
    async updatePaymentStatus(status, method = null) {
        try {
            const updateData = { payment_status: status };
            if (method) {
                updateData.payment_method = method;
            }
            await this.update(updateData);
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Lấy thống kê booking theo ngày
    static async getDailyStats(date) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('date', sql.Date, date)
                .query(`
                    SELECT 
                        COUNT(*) as total_bookings,
                        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_bookings,
                        COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_bookings,
                        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_bookings,
                        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_bookings,
                        SUM(CASE WHEN status = 'completed' THEN final_price ELSE 0 END) as total_revenue
                    FROM bookings 
                    WHERE booking_date = @date
                `);
            
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }

    // Lấy thống kê booking theo khoảng thời gian
    static async getStats(startDate, endDate) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('start_date', sql.Date, startDate)
                .input('end_date', sql.Date, endDate)
                .query(`
                    SELECT 
                        COUNT(*) as total_bookings,
                        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_bookings,
                        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_bookings,
                        SUM(CASE WHEN status = 'completed' THEN final_price ELSE 0 END) as total_revenue,
                        AVG(CASE WHEN status = 'completed' THEN final_price ELSE NULL END) as avg_booking_value
                    FROM bookings 
                    WHERE booking_date BETWEEN @start_date AND @end_date
                `);
            
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Booking;