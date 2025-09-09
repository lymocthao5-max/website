const sql = require('mssql');

class LoyaltyTransaction {
    constructor(data) {
        this.id = data.id;
        this.user_id = data.user_id;
        this.booking_id = data.booking_id;
        this.transaction_type = data.transaction_type;
        this.points = data.points;
        this.description = data.description;
        this.created_at = data.created_at;
    }

    // Tạo loyalty transaction mới
    static async create(transactionData) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('user_id', sql.UniqueIdentifier, transactionData.user_id)
                .input('booking_id', sql.UniqueIdentifier, transactionData.booking_id)
                .input('transaction_type', sql.NVarChar(20), transactionData.transaction_type)
                .input('points', sql.Int, transactionData.points)
                .input('description', sql.NVarChar(255), transactionData.description)
                .query(`
                    INSERT INTO loyalty_transactions (user_id, booking_id, transaction_type, points, description)
                    OUTPUT INSERTED.*
                    VALUES (@user_id, @booking_id, @transaction_type, @points, @description)
                `);
            
            return new LoyaltyTransaction(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    // Tìm transaction theo ID
    static async findById(id) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, id)
                .query(`
                    SELECT lt.*, u.name as user_name, u.email as user_email
                    FROM loyalty_transactions lt
                    LEFT JOIN users u ON lt.user_id = u.id
                    WHERE lt.id = @id
                `);
            
            return result.recordset.length > 0 ? new LoyaltyTransaction(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tất cả transactions với filters
    static async findAll(filters = {}) {
        try {
            const pool = await sql.connect();
            let query = `
                SELECT lt.*, u.name as user_name, u.email as user_email
                FROM loyalty_transactions lt
                LEFT JOIN users u ON lt.user_id = u.id
                WHERE 1=1
            `;
            const request = pool.request();

            if (filters.user_id) {
                query += ' AND lt.user_id = @user_id';
                request.input('user_id', sql.UniqueIdentifier, filters.user_id);
            }

            if (filters.booking_id) {
                query += ' AND lt.booking_id = @booking_id';
                request.input('booking_id', sql.UniqueIdentifier, filters.booking_id);
            }

            if (filters.transaction_type) {
                query += ' AND lt.transaction_type = @transaction_type';
                request.input('transaction_type', sql.NVarChar(20), filters.transaction_type);
            }

            if (filters.date_from) {
                query += ' AND lt.created_at >= @date_from';
                request.input('date_from', sql.DateTime2, filters.date_from);
            }

            if (filters.date_to) {
                query += ' AND lt.created_at <= @date_to';
                request.input('date_to', sql.DateTime2, filters.date_to);
            }

            if (filters.search) {
                query += ' AND (u.name LIKE @search OR u.email LIKE @search OR lt.description LIKE @search)';
                request.input('search', sql.NVarChar(255), `%${filters.search}%`);
            }

            query += ' ORDER BY lt.created_at DESC';

            if (filters.limit) {
                query = `SELECT TOP (${filters.limit}) * FROM (${query}) as subquery`;
            }

            const result = await request.query(query);
            return result.recordset.map(transaction => new LoyaltyTransaction(transaction));
        } catch (error) {
            throw error;
        }
    }

    // Lấy transactions theo user
    static async findByUser(userId, filters = {}) {
        try {
            const pool = await sql.connect();
            let query = `
                SELECT lt.*
                FROM loyalty_transactions lt
                WHERE lt.user_id = @user_id
            `;
            const request = pool.request().input('user_id', sql.UniqueIdentifier, userId);

            if (filters.transaction_type) {
                query += ' AND lt.transaction_type = @transaction_type';
                request.input('transaction_type', sql.NVarChar(20), filters.transaction_type);
            }

            if (filters.date_from) {
                query += ' AND lt.created_at >= @date_from';
                request.input('date_from', sql.DateTime2, filters.date_from);
            }

            if (filters.date_to) {
                query += ' AND lt.created_at <= @date_to';
                request.input('date_to', sql.DateTime2, filters.date_to);
            }

            query += ' ORDER BY lt.created_at DESC';

            if (filters.limit) {
                query = `SELECT TOP (${filters.limit}) * FROM (${query}) as subquery`;
            }

            const result = await request.query(query);
            return result.recordset.map(transaction => new LoyaltyTransaction(transaction));
        } catch (error) {
            throw error;
        }
    }

    // Thêm điểm thưởng khi hoàn thành booking
    static async earnPoints(userId, bookingId, points, description = null) {
        try {
            // Tạo transaction
            const transaction = await LoyaltyTransaction.create({
                user_id: userId,
                booking_id: bookingId,
                transaction_type: 'earned',
                points: points,
                description: description || `Nhận ${points} điểm từ booking`
            });

            // Cập nhật điểm trong bảng users
            const pool = await sql.connect();
            await pool.request()
                .input('user_id', sql.UniqueIdentifier, userId)
                .input('points', sql.Int, points)
                .query(`
                    UPDATE users 
                    SET loyalty_points = loyalty_points + @points
                    WHERE id = @user_id
                `);

            return transaction;
        } catch (error) {
            throw error;
        }
    }

    // Sử dụng điểm thưởng
    static async redeemPoints(userId, points, description = null, bookingId = null) {
        try {
            // Kiểm tra số điểm hiện tại
            const pool = await sql.connect();
            const userResult = await pool.request()
                .input('user_id', sql.UniqueIdentifier, userId)
                .query('SELECT loyalty_points FROM users WHERE id = @user_id');

            if (userResult.recordset.length === 0) {
                throw new Error('User not found');
            }

            const currentPoints = userResult.recordset[0].loyalty_points;
            if (currentPoints < points) {
                throw new Error('Insufficient loyalty points');
            }

            // Tạo transaction
            const transaction = await LoyaltyTransaction.create({
                user_id: userId,
                booking_id: bookingId,
                transaction_type: 'redeemed',
                points: -points, // Số âm để trừ điểm
                description: description || `Sử dụng ${points} điểm thưởng`
            });

            // Cập nhật điểm trong bảng users
            await pool.request()
                .input('user_id', sql.UniqueIdentifier, userId)
                .input('points', sql.Int, points)
                .query(`
                    UPDATE users 
                    SET loyalty_points = loyalty_points - @points
                    WHERE id = @user_id
                `);

            return transaction;
        } catch (error) {
            throw error;
        }
    }

    // Hết hạn điểm thưởng
    static async expirePoints(userId, points, description = null) {
        try {
            // Tạo transaction
            const transaction = await LoyaltyTransaction.create({
                user_id: userId,
                booking_id: null,
                transaction_type: 'expired',
                points: -points, // Số âm để trừ điểm
                description: description || `${points} điểm đã hết hạn`
            });

            // Cập nhật điểm trong bảng users
            const pool = await sql.connect();
            await pool.request()
                .input('user_id', sql.UniqueIdentifier, userId)
                .input('points', sql.Int, points)
                .query(`
                    UPDATE users 
                    SET loyalty_points = CASE 
                        WHEN loyalty_points >= @points THEN loyalty_points - @points 
                        ELSE 0 
                    END
                    WHERE id = @user_id
                `);

            return transaction;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tổng điểm theo loại transaction
    static async getPointsSummary(userId, dateFrom = null, dateTo = null) {
        try {
            const pool = await sql.connect();
            const request = pool.request().input('user_id', sql.UniqueIdentifier, userId);
            
            let query = `
                SELECT 
                    transaction_type,
                    SUM(points) as total_points,
                    COUNT(*) as transaction_count
                FROM loyalty_transactions
                WHERE user_id = @user_id
            `;

            if (dateFrom) {
                query += ' AND created_at >= @date_from';
                request.input('date_from', sql.DateTime2, dateFrom);
            }

            if (dateTo) {
                query += ' AND created_at <= @date_to';
                request.input('date_to', sql.DateTime2, dateTo);
            }

            query += ' GROUP BY transaction_type';

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw error;
        }
    }

    // Lấy lịch sử điểm thưởng chi tiết
    static async getPointsHistory(userId, limit = 50) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('user_id', sql.UniqueIdentifier, userId)
                .input('limit', sql.Int, limit)
                .query(`
                    SELECT TOP (@limit) 
                        lt.*,
                        b.booking_date,
                        s.name as service_name
                    FROM loyalty_transactions lt
                    LEFT JOIN bookings b ON lt.booking_id = b.id
                    LEFT JOIN services s ON b.service_id = s.id
                    WHERE lt.user_id = @user_id
                    ORDER BY lt.created_at DESC
                `);
            
            return result.recordset.map(transaction => new LoyaltyTransaction(transaction));
        } catch (error) {
            throw error;
        }
    }

    // Tính điểm thưởng dựa trên số tiền
    static calculateEarnedPoints(amount, rate = 1) {
        // Mặc định: 1 điểm cho mỗi 1000đ
        return Math.floor(amount / 1000) * rate;
    }

    // Tính giá trị quy đổi điểm thành tiền
    static calculatePointsValue(points, rate = 1000) {
        // Mặc định: 1 điểm = 1000đ
        return points * rate;
    }

    // Lấy thống kê điểm thưởng tổng quát
    static async getOverallStats(dateFrom = null, dateTo = null) {
        try {
            const pool = await sql.connect();
            const request = pool.request();
            
            let query = `
                SELECT 
                    COUNT(DISTINCT user_id) as active_users,
                    SUM(CASE WHEN transaction_type = 'earned' THEN points ELSE 0 END) as total_earned,
                    SUM(CASE WHEN transaction_type = 'redeemed' THEN ABS(points) ELSE 0 END) as total_redeemed,
                    SUM(CASE WHEN transaction_type = 'expired' THEN ABS(points) ELSE 0 END) as total_expired,
                    COUNT(*) as total_transactions
                FROM loyalty_transactions
                WHERE 1=1
            `;

            if (dateFrom) {
                query += ' AND created_at >= @date_from';
                request.input('date_from', sql.DateTime2, dateFrom);
            }

            if (dateTo) {
                query += ' AND created_at <= @date_to';
                request.input('date_to', sql.DateTime2, dateTo);
            }

            const result = await request.query(query);
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }

    // Xóa transaction (hard delete - chỉ dành cho admin)
    async delete() {
        try {
            const pool = await sql.connect();
            await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .query('DELETE FROM loyalty_transactions WHERE id = @id');
            
            return true;
        } catch (error) {
            throw error;
        }
    }

    // Format hiển thị điểm
    getPointsDisplay() {
        const absPoints = Math.abs(this.points);
        const sign = this.points >= 0 ? '+' : '-';
        return `${sign}${absPoints}`;
    }

    // Lấy màu sắc hiển thị theo loại transaction
    getDisplayColor() {
        switch (this.transaction_type) {
            case 'earned':
                return 'green';
            case 'redeemed':
                return 'blue';
            case 'expired':
                return 'red';
            default:
                return 'gray';
        }
    }

    // Lấy icon hiển thị theo loại transaction
    getDisplayIcon() {
        switch (this.transaction_type) {
            case 'earned':
                return '⬆️';
            case 'redeemed':
                return '⬇️';
            case 'expired':
                return '⏰';
            default:
                return '•';
        }
    }
}

module.exports = LoyaltyTransaction;