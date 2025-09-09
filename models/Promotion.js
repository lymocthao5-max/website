const sql = require('mssql');

class Promotion {
    constructor(data) {
        this.id = data.id;
        this.name = data.name;
        this.description = data.description;
        this.discount_type = data.discount_type;
        this.discount_value = data.discount_value;
        this.min_order_amount = data.min_order_amount || 0.00;
        this.max_discount_amount = data.max_discount_amount;
        this.start_date = data.start_date;
        this.end_date = data.end_date;
        this.usage_limit = data.usage_limit;
        this.used_count = data.used_count || 0;
        this.is_active = data.is_active !== undefined ? data.is_active : true;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    // Tạo promotion mới
    static async create(promotionData) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('name', sql.NVarChar(100), promotionData.name)
                .input('description', sql.NText, promotionData.description)
                .input('discount_type', sql.NVarChar(20), promotionData.discount_type)
                .input('discount_value', sql.Decimal(10, 2), promotionData.discount_value)
                .input('min_order_amount', sql.Decimal(10, 2), promotionData.min_order_amount || 0.00)
                .input('max_discount_amount', sql.Decimal(10, 2), promotionData.max_discount_amount)
                .input('start_date', sql.DateTime2, promotionData.start_date)
                .input('end_date', sql.DateTime2, promotionData.end_date)
                .input('usage_limit', sql.Int, promotionData.usage_limit)
                .query(`
                    INSERT INTO promotions (name, description, discount_type, discount_value, min_order_amount, 
                                          max_discount_amount, start_date, end_date, usage_limit)
                    OUTPUT INSERTED.*
                    VALUES (@name, @description, @discount_type, @discount_value, @min_order_amount,
                           @max_discount_amount, @start_date, @end_date, @usage_limit)
                `);
            
            return new Promotion(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    // Tìm promotion theo ID
    static async findById(id) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, id)
                .query('SELECT * FROM promotions WHERE id = @id');
            
            return result.recordset.length > 0 ? new Promotion(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tất cả promotions
    static async findAll(filters = {}) {
        try {
            const pool = await sql.connect();
            let query = 'SELECT * FROM promotions WHERE 1=1';
            const request = pool.request();

            if (filters.is_active !== undefined) {
                query += ' AND is_active = @is_active';
                request.input('is_active', sql.Bit, filters.is_active);
            }

            if (filters.search) {
                query += ' AND (name LIKE @search OR description LIKE @search)';
                request.input('search', sql.NVarChar(255), `%${filters.search}%`);
            }

            if (filters.discount_type) {
                query += ' AND discount_type = @discount_type';
                request.input('discount_type', sql.NVarChar(20), filters.discount_type);
            }

            query += ' ORDER BY created_at DESC';

            const result = await request.query(query);
            return result.recordset.map(promotion => new Promotion(promotion));
        } catch (error) {
            throw error;
        }
    }

    // Lấy promotions đang hoạt động
    static async findActive() {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .query(`
                    SELECT * FROM promotions 
                    WHERE is_active = 1 
                    AND start_date <= GETDATE() 
                    AND end_date >= GETDATE()
                    AND (usage_limit IS NULL OR used_count < usage_limit)
                    ORDER BY discount_value DESC
                `);
            
            return result.recordset.map(promotion => new Promotion(promotion));
        } catch (error) {
            throw error;
        }
    }

    // Lấy promotions áp dụng được cho đơn hàng
    static async findApplicable(orderAmount) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('order_amount', sql.Decimal(10, 2), orderAmount)
                .query(`
                    SELECT * FROM promotions 
                    WHERE is_active = 1 
                    AND start_date <= GETDATE() 
                    AND end_date >= GETDATE()
                    AND min_order_amount <= @order_amount
                    AND (usage_limit IS NULL OR used_count < usage_limit)
                    ORDER BY discount_value DESC
                `);
            
            return result.recordset.map(promotion => new Promotion(promotion));
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật promotion
    async update(updateData) {
        try {
            const pool = await sql.connect();
            const request = pool.request().input('id', sql.UniqueIdentifier, this.id);
            
            let setClause = [];

            if (updateData.name !== undefined) {
                setClause.push('name = @name');
                request.input('name', sql.NVarChar(100), updateData.name);
            }

            if (updateData.description !== undefined) {
                setClause.push('description = @description');
                request.input('description', sql.NText, updateData.description);
            }

            if (updateData.discount_type !== undefined) {
                setClause.push('discount_type = @discount_type');
                request.input('discount_type', sql.NVarChar(20), updateData.discount_type);
            }

            if (updateData.discount_value !== undefined) {
                setClause.push('discount_value = @discount_value');
                request.input('discount_value', sql.Decimal(10, 2), updateData.discount_value);
            }

            if (updateData.min_order_amount !== undefined) {
                setClause.push('min_order_amount = @min_order_amount');
                request.input('min_order_amount', sql.Decimal(10, 2), updateData.min_order_amount);
            }

            if (updateData.max_discount_amount !== undefined) {
                setClause.push('max_discount_amount = @max_discount_amount');
                request.input('max_discount_amount', sql.Decimal(10, 2), updateData.max_discount_amount);
            }

            if (updateData.start_date !== undefined) {
                setClause.push('start_date = @start_date');
                request.input('start_date', sql.DateTime2, updateData.start_date);
            }

            if (updateData.end_date !== undefined) {
                setClause.push('end_date = @end_date');
                request.input('end_date', sql.DateTime2, updateData.end_date);
            }

            if (updateData.usage_limit !== undefined) {
                setClause.push('usage_limit = @usage_limit');
                request.input('usage_limit', sql.Int, updateData.usage_limit);
            }

            if (updateData.is_active !== undefined) {
                setClause.push('is_active = @is_active');
                request.input('is_active', sql.Bit, updateData.is_active);
            }

            if (setClause.length === 0) {
                return this;
            }

            const result = await request.query(`
                UPDATE promotions 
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

    // Xóa promotion (soft delete)
    async delete() {
        try {
            const pool = await sql.connect();
            await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .query('UPDATE promotions SET is_active = 0 WHERE id = @id');
            
            this.is_active = false;
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Tính toán số tiền giảm giá
    calculateDiscount(orderAmount) {
        if (!this.isApplicable(orderAmount)) {
            return 0;
        }

        let discountAmount = 0;

        if (this.discount_type === 'percentage') {
            discountAmount = (orderAmount * this.discount_value) / 100;
        } else if (this.discount_type === 'fixed_amount') {
            discountAmount = this.discount_value;
        }

        // Áp dụng giới hạn giảm giá tối đa
        if (this.max_discount_amount && discountAmount > this.max_discount_amount) {
            discountAmount = this.max_discount_amount;
        }

        return Math.min(discountAmount, orderAmount);
    }

    // Kiểm tra promotion có áp dụng được không
    isApplicable(orderAmount) {
        const now = new Date();
        
        // Kiểm tra trạng thái active
        if (!this.is_active) {
            return false;
        }

        // Kiểm tra thời gian
        if (now < new Date(this.start_date) || now > new Date(this.end_date)) {
            return false;
        }

        // Kiểm tra số tiền tối thiểu
        if (orderAmount < this.min_order_amount) {
            return false;
        }

        // Kiểm tra giới hạn sử dụng
        if (this.usage_limit && this.used_count >= this.usage_limit) {
            return false;
        }

        return true;
    }

    // Tăng số lần sử dụng
    async incrementUsage() {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .query(`
                    UPDATE promotions 
                    SET used_count = used_count + 1
                    OUTPUT INSERTED.used_count
                    WHERE id = @id
                `);
            
            this.used_count = result.recordset[0].used_count;
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Giảm số lần sử dụng (khi hủy đơn hàng)
    async decrementUsage() {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .query(`
                    UPDATE promotions 
                    SET used_count = CASE WHEN used_count > 0 THEN used_count - 1 ELSE 0 END
                    OUTPUT INSERTED.used_count
                    WHERE id = @id
                `);
            
            this.used_count = result.recordset[0].used_count;
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Lấy thống kê sử dụng
    async getUsageStats() {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('promotion_id', sql.UniqueIdentifier, this.id)
                .query(`
                    SELECT 
                        p.used_count,
                        p.usage_limit,
                        CASE 
                            WHEN p.usage_limit IS NULL THEN NULL
                            ELSE (CAST(p.used_count AS FLOAT) / p.usage_limit * 100)
                        END as usage_percentage,
                        CASE 
                            WHEN p.usage_limit IS NULL THEN NULL
                            ELSE (p.usage_limit - p.used_count)
                        END as remaining_uses
                    FROM promotions p
                    WHERE p.id = @promotion_id
                `);
            
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }

    // Kiểm tra promotion có hết hạn không
    isExpired() {
        return new Date() > new Date(this.end_date);
    }

    // Kiểm tra promotion có bắt đầu chưa
    isStarted() {
        return new Date() >= new Date(this.start_date);
    }

    // Lấy trạng thái promotion
    getStatus() {
        if (!this.is_active) {
            return 'inactive';
        }
        
        if (!this.isStarted()) {
            return 'upcoming';
        }
        
        if (this.isExpired()) {
            return 'expired';
        }
        
        if (this.usage_limit && this.used_count >= this.usage_limit) {
            return 'used_up';
        }
        
        return 'active';
    }

    // Format hiển thị discount
    getDiscountDisplay() {
        if (this.discount_type === 'percentage') {
            return `${this.discount_value}%`;
        } else {
            return `${this.discount_value.toLocaleString('vi-VN')}đ`;
        }
    }
}

module.exports = Promotion;