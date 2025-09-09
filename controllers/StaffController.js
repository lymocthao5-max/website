const Staff = require('../models/Staff');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const Logger = require('../utils/Logger');

class StaffController {
    static async getAllStaff(req, res, next) {
        try {
            const filters = {
                is_active: req.query.is_active !== undefined ? req.query.is_active === 'true' : undefined,
                specialty: req.query.specialty
            };

            const staff = await Staff.findAll(filters);

            res.json(
                ApiResponse.success(staff, 'Staff retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get all staff error:', error);
            next(error);
        }
    }

    static async getStaffById(req, res, next) {
        try {
            const { id } = req.params;
            const staff = await Staff.findById(parseInt(id));

            if (!staff) {
                throw new AppError('Staff not found', 404);
            }

            res.json(
                ApiResponse.success(staff, 'Staff retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get staff by ID error:', error);
            next(error);
        }
    }

    static async createStaff(req, res, next) {
        try {
            // Only admin can create staff
            if (req.user.role !== 'admin') {
                throw new AppError('Access denied', 403);
            }

            const { full_name, email, phone, specialties, experience_years, is_active, avatar_url, bio } = req.body;

            const staffData = {
                full_name,
                email,
                phone,
                specialties: specialties || '',
                experience_years: experience_years ? parseInt(experience_years) : 0,
                is_active: is_active !== undefined ? is_active : true,
                avatar_url: avatar_url || '',
                bio: bio || ''
            };

            const staff = await Staff.create(staffData);

            Logger.info(`Staff created: ${staff.full_name}`);

            res.status(201).json(
                ApiResponse.success(staff, 'Staff created successfully')
            );
        } catch (error) {
            Logger.error('Create staff error:', error);
            next(error);
        }
    }

    static async updateStaff(req, res, next) {
        try {
            // Only admin can update staff
            if (req.user.role !== 'admin') {
                throw new AppError('Access denied', 403);
            }

            const { id } = req.params;
            const staff = await Staff.findById(parseInt(id));

            if (!staff) {
                throw new AppError('Staff not found', 404);
            }

            const updateData = {};
            const { full_name, email, phone, specialties, experience_years, is_active, avatar_url, bio } = req.body;

            if (full_name !== undefined) updateData.full_name = full_name;
            if (email !== undefined) updateData.email = email;
            if (phone !== undefined) updateData.phone = phone;
            if (specialties !== undefined) updateData.specialties = specialties;
            if (experience_years !== undefined) updateData.experience_years = parseInt(experience_years);
            if (is_active !== undefined) updateData.is_active = is_active;
            if (avatar_url !== undefined) updateData.avatar_url = avatar_url;
            if (bio !== undefined) updateData.bio = bio;

            const updatedStaff = await staff.update(updateData);

            Logger.info(`Staff updated: ${staff.full_name}`);

            res.json(
                ApiResponse.success(updatedStaff, 'Staff updated successfully')
            );
        } catch (error) {
            Logger.error('Update staff error:', error);
            next(error);
        }
    }

    static async deleteStaff(req, res, next) {
        try {
            // Only admin can delete staff
            if (req.user.role !== 'admin') {
                throw new AppError('Access denied', 403);
            }

            const { id } = req.params;
            const staff = await Staff.findById(parseInt(id));

            if (!staff) {
                throw new AppError('Staff not found', 404);
            }

            await staff.delete();

            Logger.info(`Staff deleted: ${staff.full_name}`);

            res.json(
                ApiResponse.success(null, 'Staff deleted successfully')
            );
        } catch (error) {
            Logger.error('Delete staff error:', error);
            next(error);
        }
    }

    static async toggleStaffStatus(req, res, next) {
        try {
            // Only admin can toggle staff status
            if (req.user.role !== 'admin') {
                throw new AppError('Access denied', 403);
            }

            const { id } = req.params;
            const staff = await Staff.findById(parseInt(id));

            if (!staff) {
                throw new AppError('Staff not found', 404);
            }

            const updatedStaff = await staff.update({
                is_active: !staff.is_active
            });

            Logger.info(`Staff status toggled: ${staff.full_name} - ${updatedStaff.is_active ? 'Active' : 'Inactive'}`);

            res.json(
                ApiResponse.success(updatedStaff, 'Staff status updated successfully')
            );
        } catch (error) {
            Logger.error('Toggle staff status error:', error);
            next(error);
        }
    }

    static async getAvailableStaff(req, res, next) {
        try {
            const { date, time, duration } = req.query;

            if (!date || !time || !duration) {
                throw new AppError('Missing required parameters: date, time, duration', 400);
            }

            const availableStaff = await Staff.getAvailableStaff(
                date,
                time,
                parseInt(duration)
            );

            res.json(
                ApiResponse.success(availableStaff, 'Available staff retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get available staff error:', error);
            next(error);
        }
    }

    static async getStaffStats(req, res, next) {
        try {
            // Only admin can access staff stats
            if (req.user.role !== 'admin') {
                throw new AppError('Access denied', 403);
            }

            const { id } = req.params;
            const { date_from, date_to } = req.query;

            if (!date_from || !date_to) {
                throw new AppError('Missing required parameters: date_from, date_to', 400);
            }

            const staff = await Staff.findById(parseInt(id));
            if (!staff) {
                throw new AppError('Staff not found', 404);
            }

            const stats = await staff.getBookingStats(date_from, date_to);

            res.json(
                ApiResponse.success({
                    staff: staff,
                    stats: stats
                }, 'Staff statistics retrieved successfully')
            );
        } catch (error) {
            Logger.error('Get staff stats error:', error);
            next(error);
        }
    }
}

module.exports = StaffController;