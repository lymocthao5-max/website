const sql = require('mssql');

class Review {
    constructor(data) {
        this.id = data.id;
        this.booking_id = data.booking_id;
        this.user_id = data.user_id;
        this.barber_id = data.barber_id;
        this.rating = data.rating;
        this.comment = data.comment;
        this.is_anonymous = data.is_anonymous !== undefined ? data.is_anonymous : false;
        this.is_approved = data.is_approved !== undefined ? data.is_approved : true;
        this.created_at = data.created_at;
    }

    // Tạo review mới
    static async create(reviewData) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('booking_id', sql.UniqueIdentifier, reviewData.booking_id)
                .input('user_id', sql.UniqueIdentifier, reviewData.user_id)
                .input('barber_id', sql.UniqueIdentifier, reviewData.barber_id)
                .input('rating', sql.Int, reviewData.rating)
                .input('comment', sql.NText, reviewData.comment)
                .input('is_anonymous', sql.Bit, reviewData.is_anonymous || false)
                .query(`
                    INSERT INTO reviews (booking_id, user_id, barber_id, rating, comment, is_anonymous)
                    OUTPUT INSERTED.*
                    VALUES (@booking_id, @user_id, @barber_id, @rating, @comment, @is_anonymous)
                `);
            
            return new Review(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    // Tìm review theo ID
    static async findById(id) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, id)
                .query(`
                    SELECT r.*, u.name as user_name, b.name as barber_name,
                           bk.booking_date, s.name as service_name
                    FROM reviews r
                    LEFT JOIN users u ON r.user_id = u.id
                    LEFT JOIN barbers b ON r.barber_id = b.id
                    LEFT JOIN bookings bk ON r.booking_id = bk.id
                    LEFT JOIN services s ON bk.service_id = s.id
                    WHERE r.id = @id
                `);
            
            return result.recordset.length > 0 ? new Review(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Tìm review theo booking ID
    static async findByBooking(bookingId) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('booking_id', sql.UniqueIdentifier, bookingId)
                .query(`
                    SELECT r.*, u.name as user_name, b.name as barber_name
                    FROM reviews r
                    LEFT JOIN users u ON r.user_id = u.id
                    LEFT JOIN barbers b ON r.barber_id = b.id
                    WHERE r.booking_id = @booking_id
                `);
            
            return result.recordset.length > 0 ? new Review(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tất cả reviews với filters
    static async findAll(filters = {}) {
        try {
            const pool = await sql.connect();
            let query = `
                SELECT r.*, 
                       CASE WHEN r.is_anonymous = 1 THEN 'Khách hàng ẩn danh' ELSE u.name END as user_name,
                       b.name as barber_name,
                       bk.booking_date, s.name as service_name
                FROM reviews r
                LEFT JOIN users u ON r.user_id = u.id
                LEFT JOIN barbers b ON r.barber_id = b.id
                LEFT JOIN bookings bk ON r.booking_id = bk.id
                LEFT JOIN services s ON bk.service_id = s.id
                WHERE 1=1
            `;
            const request = pool.request();

            if (filters.user_id) {
                query += ' AND r.user_id = @user_id';
                request.input('user_id', sql.UniqueIdentifier, filters.user_id);
            }

            if (filters.barber_id) {
                query += ' AND r.barber_id = @barber_id';
                request.input('barber_id', sql.UniqueIdentifier, filters.barber_id);
            }

            if (filters.rating) {
                query += ' AND r.rating = @rating';
                request.input('rating', sql.Int, filters.rating);
            }

            if (filters.min_rating) {
                query += ' AND r.rating >= @min_rating';
                request.input('min_rating', sql.Int, filters.min_rating);
            }

            if (filters.is_approved !== undefined) {
                query += ' AND r.is_approved = @is_approved';
                request.input('is_approved', sql.Bit, filters.is_approved);
            } else {
                // Mặc định chỉ lấy reviews đã được approve
                query += ' AND r.is_approved = 1';
            }

            if (filters.search) {
                query += ' AND (r.comment LIKE @search OR u.name LIKE @search OR b.name LIKE @search)';
                request.input('search', sql.NVarChar(255), `%${filters.search}%`);
            }

            query += ' ORDER BY r.created_at DESC';

            if (filters.limit) {
                query = `SELECT TOP (${filters.limit}) * FROM (${query}) as subquery`;
            }

            const result = await request.query(query);
            return result.recordset.map(review => new Review(review));
        } catch (error) {
            throw error;
        }
    }

    // Lấy reviews theo barber
    static async findByBarber(barberId, filters = {}) {
        try {
            const pool = await sql.connect();
            let query = `
                SELECT r.*, 
                       CASE WHEN r.is_anonymous = 1 THEN 'Khách hàng ẩn danh' ELSE u.name END as user_name,
                       bk.booking_date, s.name as service_name
                FROM reviews r
                LEFT JOIN users u ON r.user_id = u.id
                LEFT JOIN bookings bk ON r.booking_id = bk.id
                LEFT JOIN services s ON bk.service_id = s.id
                WHERE r.barber_id = @barber_id AND r.is_approved = 1
            `;
            const request = pool.request().input('barber_id', sql.UniqueIdentifier, barberId);

            if (filters.rating) {
                query += ' AND r.rating = @rating';
                request.input('rating', sql.Int, filters.rating);
            }

            if (filters.min_rating) {
                query += ' AND r.rating >= @min_rating';
                request.input('min_rating', sql.Int, filters.min_rating);
            }

            query += ' ORDER BY r.created_at DESC';

            if (filters.limit) {
                query = `SELECT TOP (${filters.limit}) * FROM (${query}) as subquery`;
            }

            const result = await request.query(query);
            return result.recordset.map(review => new Review(review));
        } catch (error) {
            throw error;
        }
    }

    // Lấy reviews theo user
    static async findByUser(userId, filters = {}) {
        try {
            const pool = await sql.connect();
            let query = `
                SELECT r.*, b.name as barber_name,
                       bk.booking_date, s.name as service_name
                FROM reviews r
                LEFT JOIN barbers b ON r.barber_id = b.id
                LEFT JOIN bookings bk ON r.booking_id = bk.id
                LEFT JOIN services s ON bk.service_id = s.id
                WHERE r.user_id = @user_id
            `;
            const request = pool.request().input('user_id', sql.UniqueIdentifier, userId);

            if (filters.rating) {
                query += ' AND r.rating = @rating';
                request.input('rating', sql.Int, filters.rating);
            }

            query += ' ORDER BY r.created_at DESC';

            const result = await request.query(query);
            return result.recordset.map(review => new Review(review));
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật review
    async update(updateData) {
        try {
            const pool = await sql.connect();
            const request = pool.request().input('id', sql.UniqueIdentifier, this.id);
            
            let setClause = [];

            if (updateData.rating !== undefined) {
                setClause.push('rating = @rating');
                request.input('rating', sql.Int, updateData.rating);
            }

            if (updateData.comment !== undefined) {
                setClause.push('comment = @comment');
                request.input('comment', sql.NText, updateData.comment);
            }

            if (updateData.is_anonymous !== undefined) {
                setClause.push('is_anonymous = @is_anonymous');
                request.input('is_anonymous', sql.Bit, updateData.is_anonymous);
            }

            if (updateData.is_approved !== undefined) {
                setClause.push('is_approved = @is_approved');
                request.input('is_approved', sql.Bit, updateData.is_approved);
            }

            if (setClause.length === 0) {
                return this;
            }

            const result = await request.query(`
                UPDATE reviews 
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

    // Approve review
    async approve() {
        try {
            await this.update({ is_approved: true });
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Reject review
    async reject() {
        try {
            await this.update({ is_approved: false });
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Xóa review
    async delete() {
        try {
            const pool = await sql.connect();
            await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .query('DELETE FROM reviews WHERE id = @id');
            
            return true;
        } catch (error) {
            throw error;
        }
    }

    // Lấy thống kê rating cho barber
    static async getBarberRatingStats(barberId) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('barber_id', sql.UniqueIdentifier, barberId)
                .query(`
                    SELECT 
                        COUNT(*) as total_reviews,
                        AVG(CAST(rating AS FLOAT)) as avg_rating,
                        COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
                        COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
                        COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
                        COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
                        COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
                    FROM reviews 
                    WHERE barber_id = @barber_id AND is_approved = 1
                `);
            
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }

    // Lấy thống kê rating tổng quát
    static async getOverallStats() {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .query(`
                    SELECT 
                        COUNT(*) as total_reviews,
                        AVG(CAST(rating AS FLOAT)) as avg_rating,
                        COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
                        COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
                        COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
                        COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
                        COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star,
                        COUNT(CASE WHEN is_approved = 0 THEN 1 END) as pending_approval
                    FROM reviews
                `);
            
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }

    // Kiểm tra xem user đã review booking này chưa
    static async checkExistingReview(bookingId, userId) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('booking_id', sql.UniqueIdentifier, bookingId)
                .input('user_id', sql.UniqueIdentifier, userId)
                .query(`
                    SELECT COUNT(*) as count
                    FROM reviews 
                    WHERE booking_id = @booking_id AND user_id = @user_id
                `);
            
            return result.recordset[0].count > 0;
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Review;