const sql = require('mssql');

class Barber {
    constructor(data) {
        this.id = data.id;
        this.name = data.name;
        this.email = data.email;
        this.phone = data.phone;
        this.specialties = data.specialties;
        this.experience_years = data.experience_years || 0;
        this.rating = data.rating || 0.00;
        this.avatar_url = data.avatar_url;
        this.bio = data.bio;
        this.is_active = data.is_active !== undefined ? data.is_active : true;
        this.hire_date = data.hire_date;
        this.salary = data.salary;
        this.commission_rate = data.commission_rate || 0.00;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    // Tạo barber mới
    static async create(barberData) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('name', sql.NVarChar(100), barberData.name)
                .input('email', sql.NVarChar(255), barberData.email)
                .input('phone', sql.NVarChar(20), barberData.phone)
                .input('specialties', sql.NText, barberData.specialties)
                .input('experience_years', sql.Int, barberData.experience_years || 0)
                .input('avatar_url', sql.NVarChar(500), barberData.avatar_url)
                .input('bio', sql.NText, barberData.bio)
                .input('hire_date', sql.Date, barberData.hire_date)
                .input('salary', sql.Decimal(10, 2), barberData.salary)
                .input('commission_rate', sql.Decimal(5, 2), barberData.commission_rate || 0.00)
                .query(`
                    INSERT INTO barbers (name, email, phone, specialties, experience_years, avatar_url, bio, hire_date, salary, commission_rate)
                    OUTPUT INSERTED.*
                    VALUES (@name, @email, @phone, @specialties, @experience_years, @avatar_url, @bio, @hire_date, @salary, @commission_rate)
                `);
            
            return new Barber(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    // Tìm barber theo ID
    static async findById(id) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, id)
                .query('SELECT * FROM barbers WHERE id = @id AND is_active = 1');
            
            return result.recordset.length > 0 ? new Barber(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Tìm barber theo email
    static async findByEmail(email) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('email', sql.NVarChar(255), email)
                .query('SELECT * FROM barbers WHERE email = @email AND is_active = 1');
            
            return result.recordset.length > 0 ? new Barber(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tất cả barbers
    static async findAll(filters = {}) {
        try {
            const pool = await sql.connect();
            let query = 'SELECT * FROM barbers WHERE is_active = 1';
            const request = pool.request();

            if (filters.search) {
                query += ' AND (name LIKE @search OR specialties LIKE @search)';
                request.input('search', sql.NVarChar(255), `%${filters.search}%`);
            }

            if (filters.minRating) {
                query += ' AND rating >= @minRating';
                request.input('minRating', sql.Decimal(3, 2), filters.minRating);
            }

            if (filters.minExperience) {
                query += ' AND experience_years >= @minExperience';
                request.input('minExperience', sql.Int, filters.minExperience);
            }

            query += ' ORDER BY rating DESC, experience_years DESC';

            const result = await request.query(query);
            return result.recordset.map(barber => new Barber(barber));
        } catch (error) {
            throw error;
        }
    }

    // Lấy barbers có sẵn trong khoảng thời gian
    static async findAvailable(date, startTime, endTime) {
        try {
            const pool = await sql.connect();
            const dayOfWeek = new Date(date).getDay(); // 0 = Sunday, 6 = Saturday
            
            const result = await pool.request()
                .input('date', sql.Date, date)
                .input('start_time', sql.Time, startTime)
                .input('end_time', sql.Time, endTime)
                .input('day_of_week', sql.Int, dayOfWeek)
                .query(`
                    SELECT DISTINCT b.*
                    FROM barbers b
                    INNER JOIN working_hours wh ON b.id = wh.barber_id
                    WHERE b.is_active = 1
                    AND wh.day_of_week = @day_of_week
                    AND wh.is_available = 1
                    AND wh.start_time <= @start_time
                    AND wh.end_time >= @end_time
                    AND NOT EXISTS (
                        SELECT 1 FROM bookings bk
                        WHERE bk.barber_id = b.id
                        AND bk.booking_date = @date
                        AND bk.status NOT IN ('cancelled', 'no_show')
                        AND (
                            (bk.booking_time < @end_time AND bk.end_time > @start_time)
                        )
                    )
                    ORDER BY b.rating DESC
                `);
            
            return result.recordset.map(barber => new Barber(barber));
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật barber
    async update(updateData) {
        try {
            const pool = await sql.connect();
            const request = pool.request().input('id', sql.UniqueIdentifier, this.id);
            
            let setClause = [];

            if (updateData.name !== undefined) {
                setClause.push('name = @name');
                request.input('name', sql.NVarChar(100), updateData.name);
            }

            if (updateData.email !== undefined) {
                setClause.push('email = @email');
                request.input('email', sql.NVarChar(255), updateData.email);
            }

            if (updateData.phone !== undefined) {
                setClause.push('phone = @phone');
                request.input('phone', sql.NVarChar(20), updateData.phone);
            }

            if (updateData.specialties !== undefined) {
                setClause.push('specialties = @specialties');
                request.input('specialties', sql.NText, updateData.specialties);
            }

            if (updateData.experience_years !== undefined) {
                setClause.push('experience_years = @experience_years');
                request.input('experience_years', sql.Int, updateData.experience_years);
            }

            if (updateData.avatar_url !== undefined) {
                setClause.push('avatar_url = @avatar_url');
                request.input('avatar_url', sql.NVarChar(500), updateData.avatar_url);
            }

            if (updateData.bio !== undefined) {
                setClause.push('bio = @bio');
                request.input('bio', sql.NText, updateData.bio);
            }

            if (updateData.salary !== undefined) {
                setClause.push('salary = @salary');
                request.input('salary', sql.Decimal(10, 2), updateData.salary);
            }

            if (updateData.commission_rate !== undefined) {
                setClause.push('commission_rate = @commission_rate');
                request.input('commission_rate', sql.Decimal(5, 2), updateData.commission_rate);
            }

            if (updateData.is_active !== undefined) {
                setClause.push('is_active = @is_active');
                request.input('is_active', sql.Bit, updateData.is_active);
            }

            if (setClause.length === 0) {
                return this;
            }

            const result = await request.query(`
                UPDATE barbers 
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

    // Xóa barber (soft delete)
    async delete() {
        try {
            const pool = await sql.connect();
            await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .query('UPDATE barbers SET is_active = 0 WHERE id = @id');
            
            this.is_active = false;
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật rating
    async updateRating() {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('barber_id', sql.UniqueIdentifier, this.id)
                .query(`
                    SELECT AVG(CAST(rating AS FLOAT)) as avg_rating
                    FROM reviews 
                    WHERE barber_id = @barber_id AND is_approved = 1
                `);
            
            const newRating = result.recordset[0].avg_rating || 0;
            
            await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .input('rating', sql.Decimal(3, 2), newRating)
                .query('UPDATE barbers SET rating = @rating WHERE id = @id');
            
            this.rating = newRating;
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Lấy lịch làm việc
    async getWorkingHours() {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('barber_id', sql.UniqueIdentifier, this.id)
                .query(`
                    SELECT * FROM working_hours 
                    WHERE barber_id = @barber_id 
                    ORDER BY day_of_week
                `);
            
            return result.recordset;
        } catch (error) {
            throw error;
        }
    }

    // Lấy thống kê booking
    async getBookingStats(startDate, endDate) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('barber_id', sql.UniqueIdentifier, this.id)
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
                    WHERE barber_id = @barber_id 
                    AND booking_date BETWEEN @start_date AND @end_date
                `);
            
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }

    // Lấy reviews
    async getReviews(limit = 10) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('barber_id', sql.UniqueIdentifier, this.id)
                .input('limit', sql.Int, limit)
                .query(`
                    SELECT TOP (@limit) r.*, u.name as user_name
                    FROM reviews r
                    LEFT JOIN users u ON r.user_id = u.id
                    WHERE r.barber_id = @barber_id AND r.is_approved = 1
                    ORDER BY r.created_at DESC
                `);
            
            return result.recordset;
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Barber;