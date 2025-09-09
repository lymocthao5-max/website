const sql = require('mssql');
const bcrypt = require('bcrypt');

class User {
    constructor(data) {
        this.id = data.id;
        this.name = data.name;
        this.email = data.email;
        this.password = data.password;
        this.phone = data.phone;
        this.role = data.role || 'customer';
        this.loyalty_points = data.loyalty_points || 0;
        this.is_active = data.is_active !== undefined ? data.is_active : true;
        this.avatar_url = data.avatar_url;
        this.address = data.address;
        this.date_of_birth = data.date_of_birth;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    // Tạo user mới
    static async create(userData) {
        try {
            const pool = await sql.connect();
            const hashedPassword = await bcrypt.hash(userData.password, 10);
            
            const result = await pool.request()
                .input('name', sql.NVarChar(100), userData.name)
                .input('email', sql.NVarChar(255), userData.email)
                .input('password', sql.NVarChar(255), hashedPassword)
                .input('phone', sql.NVarChar(20), userData.phone)
                .input('role', sql.NVarChar(20), userData.role || 'customer')
                .input('avatar_url', sql.NVarChar(500), userData.avatar_url)
                .input('address', sql.NText, userData.address)
                .input('date_of_birth', sql.Date, userData.date_of_birth)
                .query(`
                    INSERT INTO users (name, email, password, phone, role, avatar_url, address, date_of_birth)
                    OUTPUT INSERTED.*
                    VALUES (@name, @email, @password, @phone, @role, @avatar_url, @address, @date_of_birth)
                `);
            
            return new User(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    // Tìm user theo email
    static async findByEmail(email) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('email', sql.NVarChar(255), email)
                .query('SELECT * FROM users WHERE email = @email AND is_active = 1');
            
            return result.recordset.length > 0 ? new User(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Tìm user theo ID
    static async findById(id) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, id)
                .query('SELECT * FROM users WHERE id = @id AND is_active = 1');
            
            return result.recordset.length > 0 ? new User(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tất cả users
    static async findAll(filters = {}) {
        try {
            const pool = await sql.connect();
            let query = 'SELECT * FROM users WHERE is_active = 1';
            const request = pool.request();

            if (filters.role) {
                query += ' AND role = @role';
                request.input('role', sql.NVarChar(20), filters.role);
            }

            if (filters.search) {
                query += ' AND (name LIKE @search OR email LIKE @search)';
                request.input('search', sql.NVarChar(255), `%${filters.search}%`);
            }

            query += ' ORDER BY created_at DESC';

            const result = await request.query(query);
            return result.recordset.map(user => new User(user));
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật user
    async update(updateData) {
        try {
            const pool = await sql.connect();
            const request = pool.request().input('id', sql.UniqueIdentifier, this.id);
            
            let setClause = [];
            let queryParts = [];

            if (updateData.name !== undefined) {
                setClause.push('name = @name');
                request.input('name', sql.NVarChar(100), updateData.name);
                queryParts.push('name');
            }

            if (updateData.phone !== undefined) {
                setClause.push('phone = @phone');
                request.input('phone', sql.NVarChar(20), updateData.phone);
                queryParts.push('phone');
            }

            if (updateData.avatar_url !== undefined) {
                setClause.push('avatar_url = @avatar_url');
                request.input('avatar_url', sql.NVarChar(500), updateData.avatar_url);
                queryParts.push('avatar_url');
            }

            if (updateData.address !== undefined) {
                setClause.push('address = @address');
                request.input('address', sql.NText, updateData.address);
                queryParts.push('address');
            }

            if (updateData.date_of_birth !== undefined) {
                setClause.push('date_of_birth = @date_of_birth');
                request.input('date_of_birth', sql.Date, updateData.date_of_birth);
                queryParts.push('date_of_birth');
            }

            if (updateData.loyalty_points !== undefined) {
                setClause.push('loyalty_points = @loyalty_points');
                request.input('loyalty_points', sql.Int, updateData.loyalty_points);
                queryParts.push('loyalty_points');
            }

            if (setClause.length === 0) {
                return this;
            }

            const result = await request.query(`
                UPDATE users 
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

    // Xóa user (soft delete)
    async delete() {
        try {
            const pool = await sql.connect();
            await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .query('UPDATE users SET is_active = 0 WHERE id = @id');
            
            this.is_active = false;
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Kiểm tra mật khẩu
    async comparePassword(password) {
        return await bcrypt.compare(password, this.password);
    }

    // Cập nhật mật khẩu
    async updatePassword(newPassword) {
        try {
            const hashedPassword = await bcrypt.hash(newPassword, 10);
            const pool = await sql.connect();
            
            await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .input('password', sql.NVarChar(255), hashedPassword)
                .query('UPDATE users SET password = @password WHERE id = @id');
            
            this.password = hashedPassword;
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật điểm thưởng
    async updateLoyaltyPoints(points) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .input('points', sql.Int, points)
                .query(`
                    UPDATE users 
                    SET loyalty_points = @points
                    OUTPUT INSERTED.loyalty_points
                    WHERE id = @id
                `);
            
            this.loyalty_points = result.recordset[0].loyalty_points;
            return this;
        } catch (error) {
            throw error;
        }
    }

    // Chuyển đổi thành JSON (loại bỏ password)
    toJSON() {
        const { password, ...userWithoutPassword } = this;
        return userWithoutPassword;
    }
}

module.exports = User;