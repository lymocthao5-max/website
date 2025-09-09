const { Review, Booking, Barber } = require('../models');

class ReviewController {
    // Tạo review mới
    static async createReview(req, res) {
        try {
            const { booking_id, barber_id, rating, comment, is_anonymous = false } = req.body;
            const user_id = req.user.userId;

            // Validation
            if (!booking_id || !barber_id || !rating) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin bắt buộc'
                });
            }

            if (rating < 1 || rating > 5) {
                return res.status(400).json({
                    success: false,
                    message: 'Rating phải từ 1 đến 5 sao'
                });
            }

            const pool = req.app.locals.db;

            // Kiểm tra quyền review
            const canReview = await Review.canReview(pool, user_id, booking_id);
            if (!canReview.canReview) {
                return res.status(400).json({
                    success: false,
                    message: canReview.reason
                });
            }

            // Tạo review
            const reviewData = new Review({
                booking_id,
                user_id,
                barber_id,
                rating: parseInt(rating),
                comment,
                is_anonymous: Boolean(is_anonymous)
            });

            const newReview = await reviewData.create(pool);

            // Cập nhật rating của barber
            const barber = await Barber.findById(pool, barber_id);
            if (barber) {
                await barber.updateRating(pool);
            }

            res.status(201).json({
                success: true,
                message: 'Tạo đánh giá thành công',
                data: newReview
            });

        } catch (error) {
            console.error('Create review error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi tạo đánh giá',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy review theo ID
    static async getReviewById(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const review = await Review.findById(pool, id);
            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy đánh giá'
                });
            }

            res.json({
                success: true,
                data: review
            });

        } catch (error) {
            console.error('Get review by ID error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy thông tin đánh giá',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy reviews theo barber
    static async getReviewsByBarber(req, res) {
        try {
            const { barber_id } = req.params;
            const { is_approved = true, page = 1, limit = 10 } = req.query;
            const pool = req.app.locals.db;

            const options = {
                is_approved: is_approved === 'true',
                page: parseInt(page),
                limit: parseInt(limit)
            };

            const reviews = await Review.findByBarberId(pool, barber_id, options);

            res.json({
                success: true,
                data: reviews,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: reviews.length
                }
            });

        } catch (error) {
            console.error('Get reviews by barber error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy đánh giá của thợ cắt tóc',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy reviews của user hiện tại
    static async getUserReviews(req, res) {
        try {
            const { page = 1, limit = 10 } = req.query;
            const user_id = req.user.userId;
            const pool = req.app.locals.db;

            const options = {
                page: parseInt(page),
                limit: parseInt(limit)
            };

            const reviews = await Review.findByUserId(pool, user_id, options);

            res.json({
                success: true,
                data: reviews,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: reviews.length
                }
            });

        } catch (error) {
            console.error('Get user reviews error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy đánh giá của người dùng',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy tất cả reviews (Admin only)
    static async getAllReviews(req, res) {
        try {
            const { is_approved, rating, page = 1, limit = 20 } = req.query;
            const pool = req.app.locals.db;

            const options = {
                is_approved: is_approved !== undefined ? is_approved === 'true' : undefined,
                rating: rating ? parseInt(rating) : undefined,
                page: parseInt(page),
                limit: parseInt(limit)
            };

            const reviews = await Review.findAll(pool, options);

            res.json({
                success: true,
                data: reviews,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: reviews.length
                }
            });

        } catch (error) {
            console.error('Get all reviews error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy tất cả đánh giá',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy reviews mới nhất
    static async getRecentReviews(req, res) {
        try {
            const { limit = 5 } = req.query;
            const pool = req.app.locals.db;

            const reviews = await Review.getRecent(pool, parseInt(limit));

            res.json({
                success: true,
                data: reviews
            });

        } catch (error) {
            console.error('Get recent reviews error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy đánh giá mới nhất',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Cập nhật review
    static async updateReview(req, res) {
        try {
            const { id } = req.params;
            const { rating, comment, is_anonymous } = req.body;
            const pool = req.app.locals.db;

            const review = await Review.findById(pool, id);
            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy đánh giá'
                });
            }

            // Kiểm tra quyền sửa
            if (req.user.role !== 'admin' && review.user_id !== req.user.userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền sửa đánh giá này'
                });
            }

            // Validation
            if (rating !== undefined && (rating < 1 || rating > 5)) {
                return res.status(400).json({
                    success: false,
                    message: 'Rating phải từ 1 đến 5 sao'
                });
            }

            // Cập nhật thông tin
            if (rating !== undefined) review.rating = parseInt(rating);
            if (comment !== undefined) review.comment = comment;
            if (is_anonymous !== undefined) review.is_anonymous = Boolean(is_anonymous);

            const updatedReview = await review.update(pool);

            // Cập nhật lại rating của barber nếu rating thay đổi
            if (rating !== undefined) {
                const barber = await Barber.findById(pool, review.barber_id);
                if (barber) {
                    await barber.updateRating(pool);
                }
            }

            res.json({
                success: true,
                message: 'Cập nhật đánh giá thành công',
                data: updatedReview
            });

        } catch (error) {
            console.error('Update review error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật đánh giá',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Duyệt/từ chối review (Admin only)
    static async approveReview(req, res) {
        try {
            const { id } = req.params;
            const { is_approved } = req.body;
            const pool = req.app.locals.db;

            if (is_approved === undefined) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng cung cấp trạng thái duyệt'
                });
            }

            const review = await Review.findById(pool, id);
            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy đánh giá'
                });
            }

            const success = await review.approve(pool, Boolean(is_approved));
            if (!success) {
                return res.status(500).json({
                    success: false,
                    message: 'Không thể cập nhật trạng thái duyệt'
                });
            }

            // Cập nhật lại rating của barber
            const barber = await Barber.findById(pool, review.barber_id);
            if (barber) {
                await barber.updateRating(pool);
            }

            res.json({
                success: true,
                message: `${is_approved ? 'Duyệt' : 'Từ chối'} đánh giá thành công`,
                data: review
            });

        } catch (error) {
            console.error('Approve review error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi duyệt đánh giá',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Xóa review
    static async deleteReview(req, res) {
        try {
            const { id } = req.params;
            const pool = req.app.locals.db;

            const review = await Review.findById(pool, id);
            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy đánh giá'
                });
            }

            // Kiểm tra quyền xóa
            if (req.user.role !== 'admin' && review.user_id !== req.user.userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Không có quyền xóa đánh giá này'
                });
            }

            const barber_id = review.barber_id;
            await review.delete(pool);

            // Cập nhật lại rating của barber
            const barber = await Barber.findById(pool, barber_id);
            if (barber) {
                await barber.updateRating(pool);
            }

            res.json({
                success: true,
                message: 'Xóa đánh giá thành công'
            });

        } catch (error) {
            console.error('Delete review error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi xóa đánh giá',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Lấy thống kê rating
    static async getRatingStats(req, res) {
        try {
            const { barber_id } = req.query;
            const pool = req.app.locals.db;

            const stats = await Review.getRatingStats(pool, barber_id || null);

            res.json({
                success: true,
                data: stats,
                barber_id: barber_id || 'all'
            });

        } catch (error) {
            console.error('Get rating stats error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy thống kê rating',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // Kiểm tra user có thể review booking không
    static async canReviewBooking(req, res) {
        try {
            const { booking_id } = req.params;
            const user_id = req.user.userId;
            const pool = req.app.locals.db;

            const result = await Review.canReview(pool, user_id, booking_id);

            res.json({
                success: true,
                data: result
            });

        } catch (error) {
            console.error('Can review booking error:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi kiểm tra quyền đánh giá',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }
}

module.exports = ReviewController;