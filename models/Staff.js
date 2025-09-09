const { sql, getPool } = require('../config/database');

class Staff {
    constructor(data) {
        this.id = data.id;
        this.full_name = data.full_name;
        this.email = data.email;
        this.phone = data.phone;
        this.specialties = data.specialties;
        this.experience_years = data.experience_years;
        this.is_active = data.is_active;
        this.avatar_url = data.avatar_url;
        this.bio = data.bio;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    static async findById(id) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM Staff WHERE id = @id');
            
            return result.recordset.length > 0 ? new Staff(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    static async findAll(filters = {}) {
        try {
            const pool = getPool();
            let query = 'SELECT * FROM Staff WHERE 1=1';
            const request = pool.request();

            if (filters.is_active !== undefined) {
                query += ' AND is_active = @is_active';
                request.input('is_active', sql.Bit, filters.is_active);
            }

            if (filters.specialty) {
                query += ' AND specialties LIKE @specialty';
                request.input('specialty', sql.VarChar, `%${filters.specialty}%`);
            }

            query += ' ORDER BY full_name ASC';

            const result = await request.query(query);
            return result.recordset.map(staff => new Staff(staff));
        } catch (error) {
            throw error;
        }
    }

    static async create(staffData) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('full_name', sql.VarChar, staffData.full_name)
                .input('email', sql.VarChar, staffData.email)
                .input('phone', sql.VarChar, staffData.phone)
                .input('specialties', sql.VarChar, staffData.specialties || '')
                .input('experience_years', sql.Int, staffData.experience_years || 0)
                .input('is_active', sql.Bit, staffData.is_active !== undefined ? staffData.is_active : true)
                .input('avatar_url', sql.VarChar, staffData.avatar_url || '')
                .input('bio', sql.Text, staffData.bio || '')
                .query(`
                    INSERT INTO Staff (full_name, email, phone, specialties, experience_years, is_active, avatar_url, bio)
                    OUTPUT INSERTED.*
                    VALUES (@full_name, @email, @phone, @specialties, @experience_years, @is_active, @avatar_url, @bio)
                `);
            
            return new Staff(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    async update(updateData) {
        try {
            const pool = getPool();
            const fields = [];
            const request = pool.request().input('id', sql.Int, this.id);

            Object.keys(updateData).forEach(key => {
                if (updateData[key] !== undefined && key !== 'id') {
                    fields.push(`${key} = @${key}`);
                    
                    if (key === 'experience_years') {
                        request.input(key, sql.Int, updateData[key]);
                    } else if (key === 'is_active') {
                        request.input(key, sql.Bit, updateData[key]);
                    } else if (key === 'bio') {
                        request.input(key, sql.Text, updateData[key]);
                    } else {
                        request.input(key, sql.VarChar, updateData[key]);
                    }
                }
            });

            if (fields.length === 0) {
                throw new Error('No fields to update');
            }

            const result = await request.query(`
                UPDATE Staff 
                SET ${fields.join(', ')}, updated_at = GETDATE()
                OUTPUT INSERTED.*
                WHERE id = @id
            `);

            if (result.recordset.length > 0) {
                Object.assign(this, result.recordset[0]);
                return this;
            }
            return null;
        } catch (error) {
            throw error;
        }
    }

    async delete() {
        try {
            const pool = getPool();
            await pool.request()
                .input('id', sql.Int, this.id)
                .query('DELETE FROM Staff WHERE id = @id');
            
            return true;
        } catch (error) {
            throw error;
        }
    }

    static async getAvailableStaff(date, time, duration) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('booking_date', sql.Date, date)
                .input('booking_time', sql.Time, time)
                .input('end_time', sql.Time, new Date(new Date(`1970-01-01 ${time}`).getTime() + duration * 60000).toTimeString().slice(0, 8))
                .query(`
                    SELECT s.*
                    FROM Staff s
                    WHERE s.is_active = 1
                    AND s.id NOT IN (
                        SELECT DISTINCT b.staff_id
                        FROM Bookings b
                        JOIN Services srv ON b.service_id = srv.id
                        WHERE b.booking_date = @booking_date
                        AND b.status NOT IN ('cancelled', 'completed')
                        AND (
                            (b.booking_time <= @booking_time AND DATEADD(MINUTE, srv.duration, CAST(b.booking_time AS DATETIME)) > @booking_time)
                            OR
                            (b.booking_time < @end_time AND b.booking_time >= @booking_time)
                        )
                    )
                    ORDER BY s.full_name
                `);
            
            return result.recordset.map(staff => new Staff(staff));
        } catch (error) {
            throw error;
        }
    }

    async getBookingStats(dateFrom, dateTo) {
        try {
            const pool = getPool();
            const result = await pool.request()
                .input('staff_id', sql.Int, this.id)
                .input('date_from', sql.Date, dateFrom)
                .input('date_to', sql.Date, dateTo)
                .query(`
                    SELECT 
                        COUNT(*) as total_bookings,
                        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_bookings,
                        SUM(CASE WHEN status = 'completed' THEN total_price ELSE 0 END) as total_revenue
                    FROM Bookings
                    WHERE staff_id = @staff_id
                    AND booking_date BETWEEN @date_from AND @date_to
                `);
            
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Staff;