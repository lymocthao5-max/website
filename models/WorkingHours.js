const sql = require('mssql');

class WorkingHours {
    constructor(data) {
        this.id = data.id;
        this.barber_id = data.barber_id;
        this.day_of_week = data.day_of_week;
        this.start_time = data.start_time;
        this.end_time = data.end_time;
        this.break_start_time = data.break_start_time;
        this.break_end_time = data.break_end_time;
        this.is_available = data.is_available !== undefined ? data.is_available : true;
    }

    // Tạo working hours mới
    static async create(workingHoursData) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('barber_id', sql.UniqueIdentifier, workingHoursData.barber_id)
                .input('day_of_week', sql.Int, workingHoursData.day_of_week)
                .input('start_time', sql.Time, workingHoursData.start_time)
                .input('end_time', sql.Time, workingHoursData.end_time)
                .input('break_start_time', sql.Time, workingHoursData.break_start_time)
                .input('break_end_time', sql.Time, workingHoursData.break_end_time)
                .input('is_available', sql.Bit, workingHoursData.is_available !== undefined ? workingHoursData.is_available : true)
                .query(`
                    INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time, break_start_time, break_end_time, is_available)
                    OUTPUT INSERTED.*
                    VALUES (@barber_id, @day_of_week, @start_time, @end_time, @break_start_time, @break_end_time, @is_available)
                `);
            
            return new WorkingHours(result.recordset[0]);
        } catch (error) {
            throw error;
        }
    }

    // Tìm working hours theo ID
    static async findById(id) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('id', sql.UniqueIdentifier, id)
                .query('SELECT * FROM working_hours WHERE id = @id');
            
            return result.recordset.length > 0 ? new WorkingHours(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Lấy working hours theo barber
    static async findByBarber(barberId) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('barber_id', sql.UniqueIdentifier, barberId)
                .query(`
                    SELECT wh.*, b.name as barber_name
                    FROM working_hours wh
                    LEFT JOIN barbers b ON wh.barber_id = b.id
                    WHERE wh.barber_id = @barber_id
                    ORDER BY wh.day_of_week
                `);
            
            return result.recordset.map(wh => new WorkingHours(wh));
        } catch (error) {
            throw error;
        }
    }

    // Lấy working hours theo barber và ngày trong tuần
    static async findByBarberAndDay(barberId, dayOfWeek) {
        try {
            const pool = await sql.connect();
            const result = await pool.request()
                .input('barber_id', sql.UniqueIdentifier, barberId)
                .input('day_of_week', sql.Int, dayOfWeek)
                .query(`
                    SELECT * FROM working_hours 
                    WHERE barber_id = @barber_id AND day_of_week = @day_of_week
                `);
            
            return result.recordset.length > 0 ? new WorkingHours(result.recordset[0]) : null;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tất cả working hours
    static async findAll(filters = {}) {
        try {
            const pool = await sql.connect();
            let query = `
                SELECT wh.*, b.name as barber_name
                FROM working_hours wh
                LEFT JOIN barbers b ON wh.barber_id = b.id
                WHERE 1=1
            `;
            const request = pool.request();

            if (filters.barber_id) {
                query += ' AND wh.barber_id = @barber_id';
                request.input('barber_id', sql.UniqueIdentifier, filters.barber_id);
            }

            if (filters.day_of_week !== undefined) {
                query += ' AND wh.day_of_week = @day_of_week';
                request.input('day_of_week', sql.Int, filters.day_of_week);
            }

            if (filters.is_available !== undefined) {
                query += ' AND wh.is_available = @is_available';
                request.input('is_available', sql.Bit, filters.is_available);
            }

            query += ' ORDER BY b.name, wh.day_of_week';

            const result = await request.query(query);
            return result.recordset.map(wh => new WorkingHours(wh));
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật working hours
    async update(updateData) {
        try {
            const pool = await sql.connect();
            const request = pool.request().input('id', sql.UniqueIdentifier, this.id);
            
            let setClause = [];

            if (updateData.start_time !== undefined) {
                setClause.push('start_time = @start_time');
                request.input('start_time', sql.Time, updateData.start_time);
            }

            if (updateData.end_time !== undefined) {
                setClause.push('end_time = @end_time');
                request.input('end_time', sql.Time, updateData.end_time);
            }

            if (updateData.break_start_time !== undefined) {
                setClause.push('break_start_time = @break_start_time');
                request.input('break_start_time', sql.Time, updateData.break_start_time);
            }

            if (updateData.break_end_time !== undefined) {
                setClause.push('break_end_time = @break_end_time');
                request.input('break_end_time', sql.Time, updateData.break_end_time);
            }

            if (updateData.is_available !== undefined) {
                setClause.push('is_available = @is_available');
                request.input('is_available', sql.Bit, updateData.is_available);
            }

            if (setClause.length === 0) {
                return this;
            }

            const result = await request.query(`
                UPDATE working_hours 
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

    // Xóa working hours
    async delete() {
        try {
            const pool = await sql.connect();
            await pool.request()
                .input('id', sql.UniqueIdentifier, this.id)
                .query('DELETE FROM working_hours WHERE id = @id');
            
            return true;
        } catch (error) {
            throw error;
        }
    }

    // Tạo working hours cho tất cả các ngày trong tuần
    static async createWeeklySchedule(barberId, scheduleData) {
        try {
            const results = [];
            
            for (let day = 0; day <= 6; day++) {
                const daySchedule = scheduleData[day] || scheduleData.default;
                
                if (daySchedule && daySchedule.is_available) {
                    const workingHours = await WorkingHours.create({
                        barber_id: barberId,
                        day_of_week: day,
                        start_time: daySchedule.start_time,
                        end_time: daySchedule.end_time,
                        break_start_time: daySchedule.break_start_time,
                        break_end_time: daySchedule.break_end_time,
                        is_available: true
                    });
                    results.push(workingHours);
                } else {
                    // Tạo entry với is_available = false
                    const workingHours = await WorkingHours.create({
                        barber_id: barberId,
                        day_of_week: day,
                        start_time: '00:00:00',
                        end_time: '00:00:00',
                        is_available: false
                    });
                    results.push(workingHours);
                }
            }
            
            return results;
        } catch (error) {
            throw error;
        }
    }

    // Cập nhật toàn bộ lịch làm việc trong tuần
    static async updateWeeklySchedule(barberId, scheduleData) {
        try {
            const results = [];
            
            for (let day = 0; day <= 6; day++) {
                const daySchedule = scheduleData[day] || scheduleData.default;
                const existingWH = await WorkingHours.findByBarberAndDay(barberId, day);
                
                if (existingWH) {
                    if (daySchedule && daySchedule.is_available) {
                        await existingWH.update({
                            start_time: daySchedule.start_time,
                            end_time: daySchedule.end_time,
                            break_start_time: daySchedule.break_start_time,
                            break_end_time: daySchedule.break_end_time,
                            is_available: true
                        });
                    } else {
                        await existingWH.update({ is_available: false });
                    }
                    results.push(existingWH);
                } else {
                    // Tạo mới nếu chưa có
                    const newWH = await WorkingHours.create({
                        barber_id: barberId,
                        day_of_week: day,
                        start_time: daySchedule?.start_time || '00:00:00',
                        end_time: daySchedule?.end_time || '00:00:00',
                        break_start_time: daySchedule?.break_start_time,
                        break_end_time: daySchedule?.break_end_time,
                        is_available: daySchedule?.is_available || false
                    });
                    results.push(newWH);
                }
            }
            
            return results;
        } catch (error) {
            throw error;
        }
    }

    // Kiểm tra barber có làm việc trong ngày không
    static async isBarberAvailable(barberId, date) {
        try {
            const dayOfWeek = new Date(date).getDay();
            const workingHours = await WorkingHours.findByBarberAndDay(barberId, dayOfWeek);
            
            return workingHours && workingHours.is_available;
        } catch (error) {
            throw error;
        }
    }

    // Lấy khung giờ có thể đặt lịch
    static async getAvailableTimeSlots(barberId, date, serviceDuration) {
        try {
            const dayOfWeek = new Date(date).getDay();
            const workingHours = await WorkingHours.findByBarberAndDay(barberId, dayOfWeek);
            
            if (!workingHours || !workingHours.is_available) {
                return [];
            }

            // Lấy các booking đã có trong ngày
            const pool = await sql.connect();
            const bookings = await pool.request()
                .input('barber_id', sql.UniqueIdentifier, barberId)
                .input('date', sql.Date, date)
                .query(`
                    SELECT booking_time, end_time
                    FROM bookings
                    WHERE barber_id = @barber_id
                    AND booking_date = @date
                    AND status NOT IN ('cancelled', 'no_show')
                    ORDER BY booking_time
                `);

            // Tạo danh sách time slots
            const timeSlots = [];
            const startTime = new Date(`1970-01-01T${workingHours.start_time}`);
            const endTime = new Date(`1970-01-01T${workingHours.end_time}`);
            const breakStart = workingHours.break_start_time ? new Date(`1970-01-01T${workingHours.break_start_time}`) : null;
            const breakEnd = workingHours.break_end_time ? new Date(`1970-01-01T${workingHours.break_end_time}`) : null;

            const slotDuration = 30; // 30 phút mỗi slot
            let currentTime = new Date(startTime);

            while (currentTime < endTime) {
                const slotEnd = new Date(currentTime.getTime() + serviceDuration * 60000);
                
                // Kiểm tra không trùng với break time
                let isBreakTime = false;
                if (breakStart && breakEnd) {
                    isBreakTime = (currentTime < breakEnd && slotEnd > breakStart);
                }

                // Kiểm tra không trùng với booking đã có
                let isBooked = false;
                for (const booking of bookings.recordset) {
                    const bookingStart = new Date(`1970-01-01T${booking.booking_time}`);
                    const bookingEnd = new Date(`1970-01-01T${booking.end_time}`);
                    
                    if (currentTime < bookingEnd && slotEnd > bookingStart) {
                        isBooked = true;
                        break;
                    }
                }

                if (!isBreakTime && !isBooked && slotEnd <= endTime) {
                    timeSlots.push({
                        start_time: currentTime.toTimeString().substr(0, 5),
                        end_time: slotEnd.toTimeString().substr(0, 5)
                    });
                }

                currentTime = new Date(currentTime.getTime() + slotDuration * 60000);
            }

            return timeSlots;
        } catch (error) {
            throw error;
        }
    }

    // Lấy tên ngày trong tuần
    getDayName() {
        const dayNames = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
        return dayNames[this.day_of_week];
    }

    // Format time cho hiển thị
    getFormattedTime() {
        return {
            start_time: this.start_time ? this.start_time.substr(0, 5) : null,
            end_time: this.end_time ? this.end_time.substr(0, 5) : null,
            break_start_time: this.break_start_time ? this.break_start_time.substr(0, 5) : null,
            break_end_time: this.break_end_time ? this.break_end_time.substr(0, 5) : null
        };
    }
}

module.exports = WorkingHours;