const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const sql = require('mssql');

class AuthController {
    // Đăng ký
    static async register(req, res) {
        try {
            const { name, email, password, phone, role = 'customer' } = req.body;

            // Validation
            if (!name || !email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin bắt buộc'
                });
            }

            // Kiểm tra email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({
                    success: false,
                    message: 'Email không hợp lệ'
                });
            }

            // Kiểm tra độ dài password
            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Mật khẩu phải có ít nhất 6 ký tự'
                });
            }

            const pool = req.app.locals.db;

            // Kiểm tra email đã tồn tại
            const existingUser = await User.findByEmail(pool, email);
            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: 'Email đã được sử dụng'
                });
            }

            // Tạo user mới
            const userData = new User({
                name,
                email,
                password,
                phone,
                role
            });

            const newUser = await userData.create(pool);

            // Tạo JWT token
            const token = jwt.sign(
                { 
                    userId: newUser.id, 
                    email: newUser.email, 
                    role: newUser.role 
                },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '7d' }
            );

            res.status(201).json({
                success: true,
                message: 'Đăng ký thành công',
                data: {
                    user: newUser.toJSON(),
                    token
                }
            });

        } catch (error) {
            console.error('Register error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi đăng ký',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Đăng nhập
    static async login(req, res) {
        try {
            const { email, password } = req.body;

            // Validation
            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng nhập email và mật khẩu'
                });
            }

            const pool = req.app.locals.db;

            // Tìm user theo email
            const user = await User.findByEmail(pool, email);
            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Email hoặc mật khẩu không đúng'
                });
            }

            // Kiểm tra mật khẩu
            const isValidPassword = await user.comparePassword(password);
            if (!isValidPassword) {
                return res.status(401).json({
                    success: false,
                    message: 'Email hoặc mật khẩu không đúng'
                });
            }

            // Kiểm tra tài khoản có bị khóa không
            if (!user.is_active) {
                return res.status(403).json({
                    success: false,
                    message: 'Tài khoản đã bị khóa'
                });
            }

            // Tạo JWT token
            const token = jwt.sign(
                { 
                    userId: user.id, 
                    email: user.email, 
                    role: user.role 
                },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '7d' }
            );

            res.json({
                success: true,
                message: 'Đăng nhập thành công',
                data: {
                    user: user.toJSON(),
                    token
                }
            });

        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi đăng nhập',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy thông tin user hiện tại
    static async getProfile(req, res) {
        try {
            const pool = req.app.locals.db;
            const user = await User.findById(pool, req.user.userId);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thông tin người dùng'
                });
            }

            res.json({
                success: true,
                data: user.toJSON()
            });

        } catch (error) {
            console.error('Get profile error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy thông tin người dùng',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Cập nhật thông tin user
    static async updateProfile(req, res) {
        try {
            const { name, phone, address, date_of_birth, avatar_url } = req.body;
            const pool = req.app.locals.db;

            const user = await User.findById(pool, req.user.userId);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thông tin người dùng'
                });
            }

            // Cập nhật thông tin
            if (name !== undefined) user.name = name;
            if (phone !== undefined) user.phone = phone;
            if (address !== undefined) user.address = address;
            if (date_of_birth !== undefined) user.date_of_birth = date_of_birth;
            if (avatar_url !== undefined) user.avatar_url = avatar_url;

            const updatedUser = await user.update(pool);

            res.json({
                success: true,
                message: 'Cập nhật thông tin thành công',
                data: updatedUser.toJSON()
            });

        } catch (error) {
            console.error('Update profile error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật thông tin',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Đổi mật khẩu
    static async changePassword(req, res) {
        try {
            const { currentPassword, newPassword } = req.body;

            // Validation
            if (!currentPassword || !newPassword) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới'
                });
            }

            if (newPassword.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Mật khẩu mới phải có ít nhất 6 ký tự'
                });
            }

            const pool = req.app.locals.db;
            const user = await User.findById(pool, req.user.userId);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thông tin người dùng'
                });
            }

            // Kiểm tra mật khẩu hiện tại
            const isValidCurrentPassword = await user.comparePassword(currentPassword);
            if (!isValidCurrentPassword) {
                return res.status(401).json({
                    success: false,
                    message: 'Mật khẩu hiện tại không đúng'
                });
            }

            // Cập nhật mật khẩu mới
            await user.updatePassword(pool, newPassword);

            res.json({
                success: true,
                message: 'Đổi mật khẩu thành công'
            });

        } catch (error) {
            console.error('Change password error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi đổi mật khẩu',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Refresh token
    static async refreshToken(req, res) {
        try {
            const { token } = req.body;

            if (!token) {
                return res.status(400).json({
                    success: false,
                    message: 'Token không được cung cấp'
                });
            }

            // Verify token (có thể expired)
            let decoded;
            try {
                decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
            } catch (error) {
                if (error.name === 'TokenExpiredError') {
                    // Decode token expired để lấy thông tin user
                    decoded = jwt.decode(token);
                } else {
                    return res.status(401).json({
                        success: false,
                        message: 'Token không hợp lệ'
                    });
                }
            }

            const pool = req.app.locals.db;
            const user = await User.findById(pool, decoded.userId);

            if (!user || !user.is_active) {
                return res.status(401).json({
                    success: false,
                    message: 'Người dùng không tồn tại hoặc đã bị khóa'
                });
            }

            // Tạo token mới
            const newToken = jwt.sign(
                { 
                    userId: user.id, 
                    email: user.email, 
                    role: user.role 
                },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '7d' }
            );

            res.json({
                success: true,
                message: 'Làm mới token thành công',
                data: {
                    user: user.toJSON(),
                    token: newToken
                }
            });

        } catch (error) {
            console.error('Refresh token error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi làm mới token',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Đăng xuất (có thể implement blacklist token nếu cần)
    static async logout(req, res) {
        try {
            // Trong trường hợp đơn giản, chỉ cần client xóa token
            // Có thể implement blacklist token để bảo mật hơn
            
            res.json({
                success: true,
                message: 'Đăng xuất thành công'
            });

        } catch (error) {
            console.error('Logout error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi đăng xuất',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }
}

module.exports = AuthController;