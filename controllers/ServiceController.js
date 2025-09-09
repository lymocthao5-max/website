const { Service } = require('../models');

class ServiceController {
    // Lấy tất cả services
    static async getAllServices(req, res) {
        try {
            const { category, is_active, page = 1, limit = 50, search } = req.query;
            const pool = req.app.locals.db;

            let services;
            
            if (search) {
                services = await Service.search(pool, search);
            } else {
                const options = {
                    category,
                    is_active: is_active !== undefined ? is_active === 'true' : true,
                    page: parseInt(page),
                    limit: parseInt(limit)
                };
                services = await Service.findAll(pool, options);
            }

            res.json({
                success: true,
                data: services,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: services.length
                }
            });

        } catch (error) {
            console.error('Get all services error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy danh sách dịch vụ',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy service theo ID
    static async getServiceById(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const service = await Service.findById(pool, id);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy dịch vụ'
                });
            }

            res.json({
                success: true,
                data: service
            });

        } catch (error) {
            console.error('Get service by ID error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy thông tin dịch vụ',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy services theo category
    static async getServicesByCategory(req, res) {
        try {
            const { category } = req.params;
            const pool = req.app.locals.db;

            const services = await Service.findByCategory(pool, category);

            res.json({
                success: true,
                data: services
            });

        } catch (error) {
            console.error('Get services by category error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy dịch vụ theo danh mục',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy tất cả categories
    static async getCategories(req, res) {
        try {
            const pool = req.app.locals.db;
            const categories = await Service.getCategories(pool);

            res.json({
                success: true,
                data: categories
            });

        } catch (error) {
            console.error('Get categories error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy danh sách danh mục',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Tạo service mới (Admin only)
    static async createService(req, res) {
        try {
            const { name, description, price, duration, category, image_url, display_order } = req.body;

            // Validation
            if (!name || !price || !duration || !category) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin bắt buộc (tên, giá, thời gian, danh mục)'
                });
            }

            if (price <= 0 || duration <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Giá và thời gian phải lớn hơn 0'
                });
            }

            const pool = req.app.locals.db;

            const serviceData = new Service({
                name,
                description,
                price: parseFloat(price),
                duration: parseInt(duration),
                category,
                image_url,
                display_order: display_order ? parseInt(display_order) : 0
            });

            const newService = await serviceData.create(pool);

            res.status(201).json({
                success: true,
                message: 'Tạo dịch vụ thành công',
                data: newService
            });

        } catch (error) {
            console.error('Create service error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi tạo dịch vụ',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Cập nhật service (Admin only)
    static async updateService(req, res) {
        try {
            const { id } = req.params;
            const { name, description, price, duration, category, image_url, display_order, is_active } = req.body;

            const pool = req.app.locals.db;

            const service = await Service.findById(pool, id);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy dịch vụ'
                });
            }

            // Validation
            if (price !== undefined && price <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Giá phải lớn hơn 0'
                });
            }

            if (duration !== undefined && duration <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Thời gian phải lớn hơn 0'
                });
            }

            // Cập nhật thông tin
            if (name !== undefined) service.name = name;
            if (description !== undefined) service.description = description;
            if (price !== undefined) service.price = parseFloat(price);
            if (duration !== undefined) service.duration = parseInt(duration);
            if (category !== undefined) service.category = category;
            if (image_url !== undefined) service.image_url = image_url;
            if (display_order !== undefined) service.display_order = parseInt(display_order);
            if (is_active !== undefined) service.is_active = is_active;

            const updatedService = await service.update(pool);

            res.json({
                success: true,
                message: 'Cập nhật dịch vụ thành công',
                data: updatedService
            });

        } catch (error) {
            console.error('Update service error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật dịch vụ',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Xóa service (Admin only)
    static async deleteService(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const service = await Service.findById(pool, id);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy dịch vụ'
                });
            }

            // Kiểm tra xem service có đang được sử dụng không
            const isInUse = await service.isInUse(pool);
            if (isInUse) {
                return res.status(400).json({
                    success: false,
                    message: 'Không thể xóa dịch vụ đang được sử dụng. Vui lòng vô hiệu hóa thay vì xóa.'
                });
            }

            await service.delete(pool);

            res.json({
                success: true,
                message: 'Xóa dịch vụ thành công'
            });

        } catch (error) {
            console.error('Delete service error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi xóa dịch vụ',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy thống kê booking của service (Admin only)
    static async getServiceStats(req, res) {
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

            const service = await Service.findById(pool, id);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy dịch vụ'
                });
            }

            const stats = await service.getBookingStats(pool, start_date, end_date);

            res.json({
                success: true,
                data: {
                    service: service,
                    stats: stats,
                    period: {
                        start_date,
                        end_date
                    }
                }
            });

        } catch (error) {
            console.error('Get service stats error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy thống kê dịch vụ',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Tìm kiếm services
    static async searchServices(req, res) {
        try {
            const { q } = req.query;

            if (!q || q.trim().length < 2) {
                return res.status(400).json({
                    success: false,
                    message: 'Từ khóa tìm kiếm phải có ít nhất 2 ký tự'
                });
            }

            const pool = req.app.locals.db;
            const services = await Service.search(pool, q.trim());

            res.json({
                success: true,
                data: services,
                query: q.trim()
            });

        } catch (error) {
            console.error('Search services error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi tìm kiếm dịch vụ',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Toggle trạng thái active/inactive (Admin only)
    static async toggleServiceStatus(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const service = await Service.findById(pool, id);
            if (!service) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy dịch vụ'
                });
            }

            // Toggle trạng thái
            service.is_active = !service.is_active;
            const updatedService = await service.update(pool);

            res.json({
                success: true,
                message: `${updatedService.is_active ? 'Kích hoạt' : 'Vô hiệu hóa'} dịch vụ thành công`,
                data: updatedService
            });

        } catch (error) {
            console.error('Toggle service status error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi thay đổi trạng thái dịch vụ',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }
}

module.exports = ServiceController;