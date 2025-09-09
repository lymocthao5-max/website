const { WorkingHours, Barber } = require('../models');
const sql = require('mssql');

class WorkingHoursController {
    // Lấy lịch làm việc theo barber
    static async getBarberWorkingHours(req, res) {
        try {
            const { barber_id } = req.params;
            const pool = await sql.connect();

            // Kiểm tra barber tồn tại
            const barber = await Barber.findById(pool, barber_id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            const workingHours = await WorkingHours.findByBarberId(pool, barber_id);

            // Format dữ liệu để dễ sử dụng
            const formattedSchedule = workingHours.map(wh => ({
                ...wh,
                day_name: WorkingHours.getDayName(wh.day_of_week),
                formatted_times: {
                    start_time: WorkingHours.formatTime(wh.start_time),
                    end_time: WorkingHours.formatTime(wh.end_time),
                    break_start_time: WorkingHours.formatTime(wh.break_start_time),
                    break_end_time: WorkingHours.formatTime(wh.break_end_time)
                }
            }));

            res.json({
                success: true,
                data: formattedSchedule,
                barber: {
                    id: barber.id,
                    name: barber.name
                }
            });
        } catch (error) {
            console.error('Error getting barber working hours:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy lịch làm việc'
            });
        }
    }

    // Lấy lịch làm việc theo barber và ngày
    static async getBarberWorkingHoursByDay(req, res) {
        try {
            const { barber_id, day_of_week } = req.params;
            const pool = await sql.connect();

            // Validation
            const dayOfWeekNum = parseInt(day_of_week);
            if (isNaN(dayOfWeekNum) || dayOfWeekNum < 0 || dayOfWeekNum > 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Ngày trong tuần không hợp lệ (0-6)'
                });
            }

            const workingHours = await WorkingHours.findByBarberAndDay(pool, barber_id, dayOfWeekNum);

            if (!workingHours) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy lịch làm việc cho ngày này'
                });
            }

            const formattedWH = {
                ...workingHours,
                day_name: WorkingHours.getDayName(workingHours.day_of_week),
                formatted_times: {
                    start_time: WorkingHours.formatTime(workingHours.start_time),
                    end_time: WorkingHours.formatTime(workingHours.end_time),
                    break_start_time: WorkingHours.formatTime(workingHours.break_start_time),
                    break_end_time: WorkingHours.formatTime(workingHours.break_end_time)
                }
            };

            res.json({
                success: true,
                data: formattedWH
            });
        } catch (error) {
            console.error('Error getting barber working hours by day:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy lịch làm việc theo ngày'
            });
        }
    }

    // Lấy barbers có làm việc trong ngày
    static async getAvailableBarbersForDay(req, res) {
        try {
            const { day_of_week } = req.params;
            const pool = await sql.connect();

            // Validation
            const dayOfWeekNum = parseInt(day_of_week);
            if (isNaN(dayOfWeekNum) || dayOfWeekNum < 0 || dayOfWeekNum > 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Ngày trong tuần không hợp lệ (0-6)'
                });
            }

            const availableBarbers = await WorkingHours.getAvailableBarbersForDay(pool, dayOfWeekNum);

            const formattedData = availableBarbers.map(item => ({
                ...item,
                day_name: WorkingHours.getDayName(item.day_of_week),
                formatted_times: {
                    start_time: WorkingHours.formatTime(item.start_time),
                    end_time: WorkingHours.formatTime(item.end_time),
                    break_start_time: WorkingHours.formatTime(item.break_start_time),
                    break_end_time: WorkingHours.formatTime(item.break_end_time)
                }
            }));

            res.json({
                success: true,
                data: formattedData,
                day_of_week: dayOfWeekNum,
                day_name: WorkingHours.getDayName(dayOfWeekNum)
            });
        } catch (error) {
            console.error('Error getting available barbers for day:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi lấy barbers có sẵn trong ngày'
            });
        }
    }

    // Tạo working hours mới (Admin only)
    static async createWorkingHours(req, res) {
        try {
            const { barber_id, day_of_week, start_time, end_time, break_start_time, break_end_time, is_available = true } = req.body;

            // Validation
            if (!barber_id || day_of_week === undefined || !start_time || !end_time) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin bắt buộc'
                });
            }

            if (day_of_week < 0 || day_of_week > 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Ngày trong tuần không hợp lệ (0-6)'
                });
            }

            // Validate time range
            const validation = WorkingHours.isValidTimeRange(start_time, end_time, break_start_time, break_end_time);
            if (!validation.valid) {
                return res.status(400).json({
                    success: false,
                    message: validation.message
                });
            }

            const pool = await sql.connect();

            // Kiểm tra barber tồn tại
            const barber = await Barber.findById(pool, barber_id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            // Kiểm tra đã có lịch cho ngày này chưa
            const existingWH = await WorkingHours.findByBarberAndDay(pool, barber_id, day_of_week);
            if (existingWH) {
                return res.status(409).json({
                    success: false,
                    message: 'Đã có lịch làm việc cho ngày này'
                });
            }

            const workingHoursData = new WorkingHours({
                barber_id,
                day_of_week: parseInt(day_of_week),
                start_time,
                end_time,
                break_start_time,
                break_end_time,
                is_available: Boolean(is_available)
            });

            const newWorkingHours = await workingHoursData.create(pool);

            res.status(201).json({
                success: true,
                message: 'Tạo lịch làm việc thành công',
                data: {
                    ...newWorkingHours,
                    day_name: WorkingHours.getDayName(newWorkingHours.day_of_week)
                }
            });
        } catch (error) {
            console.error('Error creating working hours:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi tạo lịch làm việc'
            });
        }
    }

    // Cập nhật working hours (Admin only)
    static async updateWorkingHours(req, res) {
        try {
            const { id } = req.params;
            const { start_time, end_time, break_start_time, break_end_time, is_available } = req.body;
            const pool = await sql.connect();

            const workingHours = await WorkingHours.findById(pool, id);
            if (!workingHours) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy lịch làm việc'
                });
            }

            // Validate time range nếu có thay đổi thời gian
            if (start_time || end_time || break_start_time || break_end_time) {
                const newStartTime = start_time || workingHours.start_time;
                const newEndTime = end_time || workingHours.end_time;
                const newBreakStart = break_start_time !== undefined ? break_start_time : workingHours.break_start_time;
                const newBreakEnd = break_end_time !== undefined ? break_end_time : workingHours.break_end_time;

                const validation = WorkingHours.isValidTimeRange(newStartTime, newEndTime, newBreakStart, newBreakEnd);
                if (!validation.valid) {
                    return res.status(400).json({
                        success: false,
                        message: validation.message
                    });
                }
            }

            // Cập nhật thông tin
            const wh = new WorkingHours(workingHours);
            Object.assign(wh, {
                start_time: start_time !== undefined ? start_time : wh.start_time,
                end_time: end_time !== undefined ? end_time : wh.end_time,
                break_start_time: break_start_time !== undefined ? break_start_time : wh.break_start_time,
                break_end_time: break_end_time !== undefined ? break_end_time : wh.break_end_time,
                is_available: is_available !== undefined ? Boolean(is_available) : wh.is_available
            });

            const updatedWorkingHours = await wh.update(pool);

            res.json({
                success: true,
                message: 'Cập nhật lịch làm việc thành công',
                data: {
                    ...updatedWorkingHours,
                    day_name: WorkingHours.getDayName(updatedWorkingHours.day_of_week)
                }
            });
        } catch (error) {
            console.error('Error updating working hours:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật lịch làm việc'
            });
        }
    }

    // Cập nhật hàng loạt lịch làm việc cho barber (Admin only)
    static async updateBarberSchedule(req, res) {
        try {
            const { barber_id } = req.params;
            const { schedule } = req.body;

            // Validation
            if (!Array.isArray(schedule) || schedule.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng cung cấp lịch làm việc hợp lệ'
                });
            }

            // Validate từng ngày
            for (const daySchedule of schedule) {
                if (daySchedule.day_of_week < 0 || daySchedule.day_of_week > 6) {
                    return res.status(400).json({
                        success: false,
                        message: `Ngày trong tuần không hợp lệ: ${daySchedule.day_of_week}`
                    });
                }

                if (daySchedule.is_available && (!daySchedule.start_time || !daySchedule.end_time)) {
                    return res.status(400).json({
                        success: false,
                        message: `Thiếu thời gian làm việc cho ${WorkingHours.getDayName(daySchedule.day_of_week)}`
                    });
                }

                if (daySchedule.is_available) {
                    const validation = WorkingHours.isValidTimeRange(
                        daySchedule.start_time, 
                        daySchedule.end_time, 
                        daySchedule.break_start_time, 
                        daySchedule.break_end_time
                    );
                    if (!validation.valid) {
                        return res.status(400).json({
                            success: false,
                            message: `${WorkingHours.getDayName(daySchedule.day_of_week)}: ${validation.message}`
                        });
                    }
                }
            }

            const pool = await sql.connect();

            // Kiểm tra barber tồn tại
            const barber = await Barber.findById(pool, barber_id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            // Cập nhật lịch làm việc
            const success = await WorkingHours.updateBulk(pool, barber_id, schedule);
            if (!success) {
                return res.status(500).json({
                    success: false,
                    message: 'Không thể cập nhật lịch làm việc'
                });
            }

            // Lấy lịch làm việc mới
            const updatedSchedule = await WorkingHours.findByBarberId(pool, barber_id);

            res.json({
                success: true,
                message: 'Cập nhật lịch làm việc thành công',
                data: updatedSchedule.map(wh => ({
                    ...wh,
                    day_name: WorkingHours.getDayName(wh.day_of_week)
                }))
            });
        } catch (error) {
            console.error('Error updating barber schedule:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi cập nhật lịch làm việc'
            });
        }
    }

    // Tạo lịch làm việc mặc định cho barber (Admin only)
    static async createDefaultSchedule(req, res) {
        try {
            const { barber_id } = req.params;
            const pool = await sql.connect();

            // Kiểm tra barber tồn tại
            const barber = await Barber.findById(pool, barber_id);
            if (!barber) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy thợ cắt tóc'
                });
            }

            // Kiểm tra đã có lịch làm việc chưa
            const existingSchedule = await WorkingHours.findByBarberId(pool, barber_id);
            if (existingSchedule.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Thợ cắt tóc đã có lịch làm việc'
                });
            }

            const success = await WorkingHours.createDefaultSchedule(pool, barber_id);
            if (!success) {
                return res.status(500).json({
                    success: false,
                    message: 'Không thể tạo lịch làm việc mặc định'
                });
            }

            // Lấy lịch làm việc vừa tạo
            const newSchedule = await WorkingHours.findByBarberId(pool, barber_id);

            res.status(201).json({
                success: true,
                message: 'Tạo lịch làm việc mặc định thành công',
                data: newSchedule.map(wh => ({
                    ...wh,
                    day_name: WorkingHours.getDayName(wh.day_of_week)
                }))
            });
        } catch (error) {
            console.error('Error creating default schedule:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi tạo lịch làm việc mặc định'
            });
        }
    }

    // Xóa working hours (Admin only)
    static async deleteWorkingHours(req, res) {
        try {
            const { id } = req.params;
            const pool = await sql.connect();

            const workingHours = await WorkingHours.findById(pool, id);
            if (!workingHours) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy lịch làm việc'
                });
            }

            const wh = new WorkingHours(workingHours);
            await wh.delete(pool);

            res.json({
                success: true,
                message: 'Xóa lịch làm việc thành công'
            });
        } catch (error) {
            console.error('Error deleting working hours:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi xóa lịch làm việc'
            });
        }
    }

    // Kiểm tra barber có làm việc trong ngày không
    static async checkBarberAvailability(req, res) {
        try {
            const { barber_id, date } = req.query;

            if (!barber_id || !date) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng cung cấp barber_id và date'
                });
            }

            const pool = await sql.connect();
            const availability = await WorkingHours.isBarberAvailable(pool, barber_id, date);

            res.json({
                success: true,
                data: {
                    is_available: !!availability,
                    working_hours: availability,
                    date,
                    barber_id
                }
            });
        } catch (error) {
            console.error('Error checking barber availability:', error);
            res.status(500).json({
                success: false,
                message: 'Lỗi server khi kiểm tra tình trạng làm việc'
            });
        }
    }
}

module.exports = WorkingHoursController;