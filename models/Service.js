const sql = require('mssql');

class Service {
    constructor(data) {
        this.id = data.id;
        this.name = data.name;
        this.description = data.description;
        this.price = data.price;
        this.duration = data.duration;
        this.category = data.category;
        this.image_url = data.image_url;
        this.is_active = data.is_active !== undefined ? data.is_active : true;
        this.display_order = data.display_order || 0;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    // Tạo service mới
    static async create(serviceData) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('name', sql.NVarChar(100), serviceData.name)
                .input('description', sql.NText, serviceData.description)
                .input('price', sql.Decimal(10, 2), serviceData.price)
                .input('duration', sql.Int, serviceData.duration)
                .input('category', sql.NVarChar(50), serviceData.category)
                .input('image_url', sql.NVarChar(500), serviceData.image_url)
                .input('display_order', sql.Int, serviceData.display_order || 0)
                .query(`
                    INSERT INTO services (name, description, price, duration, category, image_url, display_order)
                    OUTPUT INSERTED.*
                    VALUES (@name, @description, @price, @duration, @category, @image_url, @display_order)
                `);
            
            return new Service(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    // Tìm service theo ID
    static async findById(id) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, id)
                .query('SELECT * FROM services WHERE id = @id AND is_active = 1');
            
            return result.recordset.length > 0 ? new Service(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tất cả services
    static async findAll(filters = {}) {
        try {
            const pool = await sql.connect();
            let query = 'SELECT * FROM services WHERE is_active = 1';
            const request = pool.request();

            if (filters.category) {
                query += ' AND category = @category';
                request.input('category', sql.NVarChar(50), filters.category);
            }

            if (filters.search) {
                query += ' AND (name LIKE @search OR description LIKE @search)';
                request.input('search', sql.NVarChar(255), `%${filters.search}%`);
            }

            if (filters.minPrice) {
                query += ' AND price >= @minPrice';
                request.input('minPrice', sql.Decimal(10, 2), filters.minPrice);
            }

            if (filters.maxPrice) {
                query += ' AND price <= @maxPrice';
                request.input('maxPrice', sql.Decimal(10, 2), filters.maxPrice);
            }

            query += ' ORDER BY display_order ASC, name ASC';

            const result = await request.query(query);
            return result.recordset.map(service => new Service(service));
        } catch (error) {
            throw error;
        }
    }

    // Lấy services theo category
    static async findByCategory(category) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('category', sql.NVarChar(50), category)
                .query(`
                    SELECT * FROM services 
                    WHERE category = @category AND is_active = 1
                    ORDER BY display_order ASC, name ASC
                `);
            
            return result.recordset.map(service => new Service(service));
        } catch (error) {
            throw error;
        }
    }

    // Lấy tất cả categories
    static async getCategories() {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .query(`
                    SELECT DISTINCT category, COUNT(*) as service_count
                    FROM services 
                    WHERE is_active = 1
                    GROUP BY category
                    ORDER BY category
                `);
            
            return result.recordset;
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật service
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

            if (updateData.price !== undefined) {
                setClause.push('price = @price');
                request.input('price', sql.Decimal(10, 2), updateData.price);
            }

            if (updateData.duration !== undefined) {
                setClause.push('duration = @duration');
                request.input('duration', sql.Int, updateData.duration);
            }

            if (updateData.category !== undefined) {
                setClause.push('category = @category');
                request.input('category', sql.NVarChar(50), updateData.category);
            }

            if (updateData.image_url !== undefined) {
                setClause.push('image_url = @image_url');
                request.input('image_url', sql.NVarChar(500), updateData.image_url);
            }

            if (updateData.display_order !== undefined) {
                setClause.push('display_order = @display_order');
                request.input('display_order', sql.Int, updateData.display_order);
            }

            if (updateData.is_active !== undefined) {
                setClause.push('is_active = @is_active');
                request.input('is_active', sql.Bit, updateData.is_active);
            }

            if (setClause.length === 0) {
                return this;
            }

            const result = await request.query(`
                UPDATE services 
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

    // Xóa service (soft delete)
    async delete() {
        try {
            const pool = await sql.connect();
            await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .query('UPDATE services SET is_active = 0 WHERE id = @id');
            
            this.is_active = false;
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Lấy thống kê booking cho service
    async getBookingStats(startDate, endDate) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('service_id', sql.UniqueIdentifier, this.id)
                .input('start_date', sql.Date, startDate)
                .input('end_date', sql.Date, endDate)
                .query(`
                    SELECT 
                        COUNT(*) as total_bookings,
                        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_bookings,
                        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_bookings,
                        SUM(CASE WHEN status = 'completed' THEN final_price ELSE 0 END) as total_revenue,
                        AVG(CASE WHEN status = 'completed' THEN final_price ELSE NULL END) as avg_price
                    FROM bookings 
                    WHERE service_id = @service_id 
                    AND booking_date BETWEEN @start_date AND @end_date
                `);
            
            return result.recordset[0];
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Service;