-- Barbershop Sample Data Script
-- Run this after creating the database to populate with sample data

USE barbershop_db;
GO

-- Insert sample admin user
IF NOT EXISTS (SELECT * FROM users WHERE email = 'admin@barbershop.com')
BEGIN
    INSERT INTO users (name, email, password_hash, phone, role, is_active) VALUES 
    ('Admin User', 'admin@barbershop.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0123456789', 'admin', 1);
END
GO

-- Insert sample customers
INSERT INTO users (name, email, password_hash, phone, role, loyalty_points) VALUES 
('Nguyễn Văn An', 'customer1@example.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0987654321', 'customer', 50),
('Trần Thị Bình', 'customer2@example.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0987654322', 'customer', 25),
('Lê Văn Cường', 'customer3@example.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0987654323', 'customer', 100);
GO

-- Insert sample services
INSERT INTO services (name, description, price, duration, category, display_order) VALUES 
('Cắt tóc nam cơ bản', 'Cắt tóc nam phong cách đơn giản, gọn gàng', 50000, 30, 'Cắt tóc nam', 1),
('Cắt tóc nam cao cấp', 'Cắt tóc nam theo xu hướng, tạo kiểu chuyên nghiệp', 100000, 45, 'Cắt tóc nam', 2),
('Cắt tóc nữ', 'Cắt tóc nữ theo yêu cầu, tư vấn kiểu dáng phù hợp', 80000, 60, 'Cắt tóc nữ', 3),
('Gội đầu massage', 'Gội đầu thư giãn với massage da đầu', 30000, 20, 'Gội đầu', 4),
('Nhuộm tóc', 'Nhuộm tóc màu theo yêu cầu, sử dụng thuốc nhuộm cao cấp', 200000, 120, 'Nhuộm tóc', 5),
('Uốn tóc', 'Uốn tóc xoăn hoặc duỗi theo yêu cầu', 300000, 150, 'Uốn tóc', 6),
('Cạo râu', 'Cạo râu sạch sẽ, massage mặt thư giãn', 25000, 15, 'Cạo râu', 7);
GO

-- Insert sample barbers
DECLARE @barber1_id UNIQUEIDENTIFIER = NEWID();
DECLARE @barber2_id UNIQUEIDENTIFIER = NEWID();
DECLARE @barber3_id UNIQUEIDENTIFIER = NEWID();

INSERT INTO barbers (id, name, email, phone, specialties, experience_years, bio, rating, total_reviews, hire_date, salary) VALUES 
(@barber1_id, 'Nguyễn Văn Đức', 'duc@barbershop.com', '0901234567', 'Cắt tóc nam, Cạo râu', 5, 'Thợ cắt tóc nam chuyên nghiệp với 5 năm kinh nghiệm', 4.5, 120, '2019-01-15', 8000000),
(@barber2_id, 'Trần Thị Hoa', 'hoa@barbershop.com', '0901234568', 'Cắt tóc nữ, Nhuộm tóc, Uốn tóc', 8, 'Chuyên gia tóc nữ với nhiều năm kinh nghiệm', 4.8, 200, '2016-03-20', 12000000),
(@barber3_id, 'Lê Minh Tuấn', 'tuan@barbershop.com', '0901234569', 'Cắt tóc nam, Gội đầu massage', 3, 'Thợ trẻ năng động, phong cách hiện đại', 4.2, 80, '2021-06-10', 6000000);
GO

-- Insert working hours for barbers (Monday to Saturday, 8:00-18:00)
INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time, break_start_time, break_end_time) VALUES 
-- Barber 1 (Đức) - Works Monday to Saturday
(@barber1_id, 1, '08:00:00', '18:00:00', '12:00:00', '13:00:00'),
(@barber1_id, 2, '08:00:00', '18:00:00', '12:00:00', '13:00:00'),
(@barber1_id, 3, '08:00:00', '18:00:00', '12:00:00', '13:00:00'),
(@barber1_id, 4, '08:00:00', '18:00:00', '12:00:00', '13:00:00'),
(@barber1_id, 5, '08:00:00', '18:00:00', '12:00:00', '13:00:00'),
(@barber1_id, 6, '08:00:00', '17:00:00', '12:00:00', '13:00:00'),

-- Barber 2 (Hoa) - Works Tuesday to Sunday
(@barber2_id, 0, '09:00:00', '17:00:00', '12:00:00', '13:00:00'),
(@barber2_id, 2, '09:00:00', '19:00:00', '12:00:00', '13:00:00'),
(@barber2_id, 3, '09:00:00', '19:00:00', '12:00:00', '13:00:00'),
(@barber2_id, 4, '09:00:00', '19:00:00', '12:00:00', '13:00:00'),
(@barber2_id, 5, '09:00:00', '19:00:00', '12:00:00', '13:00:00'),
(@barber2_id, 6, '09:00:00', '18:00:00', '12:00:00', '13:00:00'),

-- Barber 3 (Tuấn) - Works Monday to Friday
(@barber3_id, 1, '08:30:00', '17:30:00', '12:00:00', '13:00:00'),
(@barber3_id, 2, '08:30:00', '17:30:00', '12:00:00', '13:00:00'),
(@barber3_id, 3, '08:30:00', '17:30:00', '12:00:00', '13:00:00'),
(@barber3_id, 4, '08:30:00', '17:30:00', '12:00:00', '13:00:00'),
(@barber3_id, 5, '08:30:00', '17:30:00', '12:00:00', '13:00:00');
GO

-- Insert sample bookings (using customer IDs from above)
DECLARE @customer1_id UNIQUEIDENTIFIER = (SELECT id FROM users WHERE email = 'customer1@example.com');
DECLARE @customer2_id UNIQUEIDENTIFIER = (SELECT id FROM users WHERE email = 'customer2@example.com');
DECLARE @service1_id UNIQUEIDENTIFIER = (SELECT id FROM services WHERE name = 'Cắt tóc nam cơ bản');
DECLARE @service2_id UNIQUEIDENTIFIER = (SELECT id FROM services WHERE name = 'Cắt tóc nam cao cấp');

INSERT INTO bookings (user_id, service_id, barber_id, booking_date, booking_time, end_time, status, total_price, final_price, payment_status) VALUES 
(@customer1_id, @service1_id, @barber1_id, '2024-01-15', '09:00:00', '09:30:00', 'completed', 50000, 50000, 'paid'),
(@customer2_id, @service2_id, @barber1_id, '2024-01-16', '10:00:00', '10:45:00', 'completed', 100000, 100000, 'paid'),
(@customer1_id, @service1_id, @barber3_id, '2024-01-20', '14:00:00', '14:30:00', 'confirmed', 50000, 50000, 'pending');
GO

-- Insert sample reviews
DECLARE @booking1_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM bookings WHERE status = 'completed' ORDER BY created_at);
DECLARE @booking2_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM bookings WHERE status = 'completed' AND id != @booking1_id ORDER BY created_at);

INSERT INTO reviews (booking_id, user_id, barber_id, rating, comment) VALUES 
(@booking1_id, @customer1_id, @barber1_id, 5, 'Cắt tóc rất đẹp, thợ tay nghề cao, sẽ quay lại lần sau!'),
(@booking2_id, @customer2_id, @barber1_id, 4, 'Dịch vụ tốt, không gian sạch sẽ. Giá cả hợp lý.');
GO

PRINT 'Sample data inserted successfully!';
PRINT 'Default admin login: admin@barbershop.com / password';
PRINT 'Default customer login: customer1@example.com / password';