-- =============================================
-- Vietnamese Barbershop Database Schema (Chuẩn hóa)
-- Database: barbershop_db2
-- Version: 2.0
-- =============================================

-- Sử dụng database
USE barbershop_db2;

-- Xóa các bảng cũ nếu tồn tại (theo thứ tự dependency)
IF OBJECT_ID('reviews', 'U') IS NOT NULL DROP TABLE reviews;
IF OBJECT_ID('working_hours', 'U') IS NOT NULL DROP TABLE working_hours;
IF OBJECT_ID('bookings', 'U') IS NOT NULL DROP TABLE bookings;
IF OBJECT_ID('barbers', 'U') IS NOT NULL DROP TABLE barbers;
IF OBJECT_ID('services', 'U') IS NOT NULL DROP TABLE services;
IF OBJECT_ID('users', 'U') IS NOT NULL DROP TABLE users;

-- =============================================
-- 1. BẢNG USERS (Khách hàng và Admin)
-- =============================================
CREATE TABLE users (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) UNIQUE NOT NULL,
    password NVARCHAR(255) NOT NULL,
    phone NVARCHAR(20),
    role NVARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'staff')),
    loyalty_points INT DEFAULT 0,
    is_active BIT DEFAULT 1,
    avatar_url NVARCHAR(500),
    address NTEXT,
    date_of_birth DATE,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- =============================================
-- 2. BẢNG SERVICES (Dịch vụ)
-- =============================================
CREATE TABLE services (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(100) NOT NULL,
    description NTEXT,
    price DECIMAL(10,2) NOT NULL,
    duration INT NOT NULL, -- thời gian (phút)
    category NVARCHAR(50) NOT NULL,
    image_url NVARCHAR(500),
    is_active BIT DEFAULT 1,
    display_order INT DEFAULT 0,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- =============================================
-- 3. BẢNG BARBERS (Thợ cắt tóc)
-- =============================================
CREATE TABLE barbers (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) UNIQUE,
    phone NVARCHAR(20),
    specialties NTEXT,
    experience_years INT DEFAULT 0,
    rating DECIMAL(3,2) DEFAULT 0.00,
    avatar_url NVARCHAR(500),
    bio NTEXT,
    is_active BIT DEFAULT 1,
    hire_date DATE,
    salary DECIMAL(10,2),
    commission_rate DECIMAL(5,2) DEFAULT 0.00,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- =============================================
-- 4. BẢNG BOOKINGS (Đặt lịch)
-- =============================================
CREATE TABLE bookings (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    service_id UNIQUEIDENTIFIER NOT NULL,
    barber_id UNIQUEIDENTIFIER,
    booking_date DATE NOT NULL,
    booking_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status NVARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
    total_price DECIMAL(10,2) NOT NULL,
    discount_amount DECIMAL(10,2) DEFAULT 0.00,
    final_price DECIMAL(10,2) NOT NULL,
    payment_status NVARCHAR(20) DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
    payment_method NVARCHAR(50),
    notes NTEXT,
    cancellation_reason NTEXT,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    
    -- Foreign Keys
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
    FOREIGN KEY (barber_id) REFERENCES barbers(id) ON DELETE SET NULL
);

-- =============================================
-- 5. BẢNG REVIEWS (Đánh giá)
-- =============================================
CREATE TABLE reviews (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    booking_id UNIQUEIDENTIFIER NOT NULL,
    user_id UNIQUEIDENTIFIER NOT NULL,
    barber_id UNIQUEIDENTIFIER,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment NTEXT,
    is_anonymous BIT DEFAULT 0,
    is_approved BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    
    -- Foreign Keys
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (barber_id) REFERENCES barbers(id) ON DELETE SET NULL
);

-- =============================================
-- 6. BẢNG WORKING_HOURS (Giờ làm việc)
-- =============================================
CREATE TABLE working_hours (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    barber_id UNIQUEIDENTIFIER NOT NULL,
    day_of_week INT NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0=Chủ nhật, 6=Thứ 7
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    break_start_time TIME,
    break_end_time TIME,
    is_available BIT DEFAULT 1,
    
    -- Foreign Key
    FOREIGN KEY (barber_id) REFERENCES barbers(id) ON DELETE CASCADE,
    
    -- Unique constraint
    UNIQUE (barber_id, day_of_week)
);

-- =============================================
-- 7. BẢNG PROMOTIONS (Khuyến mãi) - Bổ sung
-- =============================================
CREATE TABLE promotions (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(100) NOT NULL,
    description NTEXT,
    discount_type NVARCHAR(20) CHECK (discount_type IN ('percentage', 'fixed_amount')),
    discount_value DECIMAL(10,2) NOT NULL,
    min_order_amount DECIMAL(10,2) DEFAULT 0.00,
    max_discount_amount DECIMAL(10,2),
    start_date DATETIME2 NOT NULL,
    end_date DATETIME2 NOT NULL,
    usage_limit INT,
    used_count INT DEFAULT 0,
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- =============================================
-- 8. BẢNG LOYALTY_TRANSACTIONS (Giao dịch điểm thưởng)
-- =============================================
CREATE TABLE loyalty_transactions (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    booking_id UNIQUEIDENTIFIER,
    transaction_type NVARCHAR(20) CHECK (transaction_type IN ('earned', 'redeemed', 'expired')),
    points INT NOT NULL,
    description NVARCHAR(255),
    created_at DATETIME2 DEFAULT GETDATE(),
    
    -- Foreign Keys
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL
);

-- =============================================
-- INDEXES cho hiệu suất
-- =============================================

-- Users indexes
CREATE INDEX IX_users_email ON users(email);
CREATE INDEX IX_users_role ON users(role);
CREATE INDEX IX_users_is_active ON users(is_active);

-- Services indexes
CREATE INDEX IX_services_category ON services(category);
CREATE INDEX IX_services_is_active ON services(is_active);
CREATE INDEX IX_services_price ON services(price);

-- Barbers indexes
CREATE INDEX IX_barbers_is_active ON barbers(is_active);
CREATE INDEX IX_barbers_rating ON barbers(rating DESC);

-- Bookings indexes
CREATE INDEX IX_bookings_user_id ON bookings(user_id);
CREATE INDEX IX_bookings_service_id ON bookings(service_id);
CREATE INDEX IX_bookings_barber_id ON bookings(barber_id);
CREATE INDEX IX_bookings_date ON bookings(booking_date);
CREATE INDEX IX_bookings_status ON bookings(status);
CREATE INDEX IX_bookings_payment_status ON bookings(payment_status);

-- Reviews indexes
CREATE INDEX IX_reviews_booking_id ON reviews(booking_id);
CREATE INDEX IX_reviews_user_id ON reviews(user_id);
CREATE INDEX IX_reviews_barber_id ON reviews(barber_id);
CREATE INDEX IX_reviews_rating ON reviews(rating);

-- Working hours indexes
CREATE INDEX IX_working_hours_barber_id ON working_hours(barber_id);
CREATE INDEX IX_working_hours_day ON working_hours(day_of_week);

-- =============================================
-- DỮ LIỆU MẪU
-- =============================================

-- 1. Thêm Admin và khách hàng mẫu
INSERT INTO users (name, email, password, phone, role, is_active) VALUES
('Admin Barbershop', 'admin@barbershop.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0901234567', 'admin', 1),
('Nguyễn Văn An', 'customer1@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0912345678', 'customer', 1),
('Trần Thị Bình', 'customer2@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0923456789', 'customer', 1),
('Lê Văn Cường', 'customer3@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0934567890', 'customer', 1);

-- 2. Thêm dịch vụ
INSERT INTO services (name, description, price, duration, category, display_order) VALUES
('Cắt tóc nam cơ bản', 'Cắt tóc nam theo yêu cầu, gội đầu cơ bản', 80000, 30, 'haircut', 1),
('Cắt tóc nam cao cấp', 'Cắt tóc nam chuyên nghiệp, gội massage, tạo kiểu', 150000, 45, 'haircut', 2),
('Cắt tóc trẻ em', 'Cắt tóc cho trẻ em dưới 12 tuổi', 60000, 25, 'haircut', 3),
('Cạo râu cổ điển', 'Cạo râu bằng dao cạo, massage mặt', 70000, 25, 'shaving', 4),
('Cạo râu + massage', 'Cạo râu kết hợp massage mặt thư giãn', 100000, 35, 'shaving', 5),
('Gội đầu massage', 'Gội đầu thư giãn với tinh dầu thiên nhiên', 60000, 25, 'washing', 6),
('Gội + massage cổ vai', 'Gội đầu kết hợp massage cổ vai gáy', 90000, 40, 'washing', 7),
('Nhuộm tóc nam', 'Nhuộm tóc theo yêu cầu, bao gồm tẩy và nhuộm', 300000, 90, 'coloring', 8),
('Uốn tóc nam', 'Uốn tóc theo xu hướng mới nhất', 250000, 75, 'styling', 9),
('Duỗi tóc nam', 'Duỗi thẳng tóc tự nhiên', 200000, 60, 'styling', 10);

-- 3. Thêm thợ cắt tóc
INSERT INTO barbers (name, email, phone, specialties, experience_years, rating, bio, hire_date, salary) VALUES
('Nguyễn Văn Thành', 'thanh@barbershop.com', '0934567890', 'Cắt tóc nam, tạo kiểu cổ điển', 8, 4.8, 'Thợ cắt tóc với 8 năm kinh nghiệm, chuyên về các kiểu tóc cổ điển và hiện đại', '2016-01-15', 12000000),
('Lê Minh Tuấn', 'tuan@barbershop.com', '0945678901', 'Nhuộm tóc, uốn tóc, tạo kiểu', 5, 4.6, 'Chuyên gia về nhuộm và tạo kiểu tóc, luôn cập nhật xu hướng mới nhất', '2019-03-20', 10000000),
('Phạm Đức Hải', 'hai@barbershop.com', '0956789012', 'Cạo râu, massage, cắt tóc cổ điển', 10, 4.9, 'Bậc thầy cạo râu với kỹ thuật truyền thống, 10 năm kinh nghiệm', '2014-06-10', 15000000),
('Trần Quốc Dũng', 'dung@barbershop.com', '0967890123', 'Cắt tóc trẻ em, tạo kiểu hiện đại', 3, 4.5, 'Thợ trẻ năng động, chuyên cắt tóc cho trẻ em và các kiểu tóc hiện đại', '2021-09-01', 8000000);

-- 4. Thêm giờ làm việc (Thứ 2 - Thứ 7: 8:00-20:00, Chủ nhật: 9:00-18:00)
DECLARE @barber_cursor CURSOR;
DECLARE @barber_id UNIQUEIDENTIFIER;

SET @barber_cursor = CURSOR FOR SELECT id FROM barbers;
OPEN @barber_cursor;
FETCH NEXT FROM @barber_cursor INTO @barber_id;

WHILE @@FETCH_STATUS = 0
BEGIN
    -- Thứ 2 đến Thứ 7 (1-6): 8:00-20:00
    DECLARE @day INT = 1;
    WHILE @day <= 6
    BEGIN
        INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time, break_start_time, break_end_time) 
        VALUES (@barber_id, @day, '08:00:00', '20:00:00', '12:00:00', '13:00:00');
        SET @day = @day + 1;
    END
    
    -- Chủ nhật (0): 9:00-18:00
    INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time, break_start_time, break_end_time) 
    VALUES (@barber_id, 0, '09:00:00', '18:00:00', '12:00:00', '13:00:00');
    
    FETCH NEXT FROM @barber_cursor INTO @barber_id;
END

CLOSE @barber_cursor;
DEALLOCATE @barber_cursor;

-- 5. Thêm một số booking mẫu
DECLARE @user1_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM users WHERE email = 'customer1@example.com');
DECLARE @user2_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM users WHERE email = 'customer2@example.com');
DECLARE @service1_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM services WHERE name = 'Cắt tóc nam cơ bản');
DECLARE @service2_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM services WHERE name = 'Cắt tóc nam cao cấp');
DECLARE @barber1_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM barbers WHERE name = 'Nguyễn Văn Thành');
DECLARE @barber2_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM barbers WHERE name = 'Lê Minh Tuấn');

INSERT INTO bookings (user_id, service_id, barber_id, booking_date, booking_time, end_time, status, total_price, final_price, payment_status) VALUES
(@user1_id, @service1_id, @barber1_id, '2024-01-15', '10:00:00', '10:30:00', 'completed', 80000, 80000, 'paid'),
(@user2_id, @service2_id, @barber2_id, '2024-01-16', '14:00:00', '14:45:00', 'completed', 150000, 150000, 'paid'),
(@user1_id, @service1_id, @barber1_id, '2024-01-20', '09:00:00', '09:30:00', 'confirmed', 80000, 80000, 'unpaid');

-- 6. Thêm reviews mẫu
DECLARE @booking1_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM bookings WHERE status = 'completed' AND user_id = @user1_id);
DECLARE @booking2_id UNIQUEIDENTIFIER = (SELECT TOP 1 id FROM bookings WHERE status = 'completed' AND user_id = @user2_id);

INSERT INTO reviews (booking_id, user_id, barber_id, rating, comment) VALUES
(@booking1_id, @user1_id, @barber1_id, 5, 'Dịch vụ tuyệt vời, thợ cắt rất khéo tay!'),
(@booking2_id, @user2_id, @barber2_id, 4, 'Hài lòng với dịch vụ, sẽ quay lại lần sau.');

-- 7. Thêm khuyến mãi mẫu
INSERT INTO promotions (name, description, discount_type, discount_value, min_order_amount, start_date, end_date, usage_limit) VALUES
('Khuyến mãi tháng 1', 'Giảm 10% cho khách hàng mới', 'percentage', 10.00, 100000, '2024-01-01', '2024-01-31', 100),
('Combo cắt + gội', 'Giảm 20k khi đặt combo cắt tóc + gội đầu', 'fixed_amount', 20000, 150000, '2024-01-01', '2024-12-31', NULL);

-- =============================================
-- TRIGGERS cho tự động cập nhật
-- =============================================

-- Trigger cập nhật updated_at cho users
CREATE TRIGGER tr_users_updated_at
ON users
AFTER UPDATE
AS
BEGIN
    UPDATE users 
    SET updated_at = GETDATE()
    FROM users u
    INNER JOIN inserted i ON u.id = i.id;
END;

-- Trigger cập nhật updated_at cho services
CREATE TRIGGER tr_services_updated_at
ON services
AFTER UPDATE
AS
BEGIN
    UPDATE services 
    SET updated_at = GETDATE()
    FROM services s
    INNER JOIN inserted i ON s.id = i.id;
END;

-- Trigger cập nhật updated_at cho barbers
CREATE TRIGGER tr_barbers_updated_at
ON barbers
AFTER UPDATE
AS
BEGIN
    UPDATE barbers 
    SET updated_at = GETDATE()
    FROM barbers b
    INNER JOIN inserted i ON b.id = i.id;
END;

-- Trigger cập nhật updated_at cho bookings
CREATE TRIGGER tr_bookings_updated_at
ON bookings
AFTER UPDATE
AS
BEGIN
    UPDATE bookings 
    SET updated_at = GETDATE()
    FROM bookings b
    INNER JOIN inserted i ON b.id = i.id;
END;

-- =============================================
-- STORED PROCEDURES hữu ích
-- =============================================

-- Procedure lấy lịch trống của barber
CREATE PROCEDURE sp_GetAvailableSlots
    @barber_id UNIQUEIDENTIFIER,
    @date DATE
AS
BEGIN
    SELECT 
        wh.start_time,
        wh.end_time,
        wh.break_start_time,
        wh.break_end_time
    FROM working_hours wh
    WHERE wh.barber_id = @barber_id 
    AND wh.day_of_week = DATEPART(WEEKDAY, @date) - 1
    AND wh.is_available = 1;
    
    -- Lấy các booking đã có trong ngày
    SELECT 
        b.booking_time,
        b.end_time
    FROM bookings b
    WHERE b.barber_id = @barber_id
    AND b.booking_date = @date
    AND b.status NOT IN ('cancelled', 'no_show');
END;

-- Procedure thống kê doanh thu
CREATE PROCEDURE sp_GetRevenueStats
    @start_date DATE,
    @end_date DATE
AS
BEGIN
    SELECT 
        COUNT(*) as total_bookings,
        SUM(final_price) as total_revenue,
        AVG(final_price) as avg_booking_value,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_bookings,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_bookings
    FROM bookings
    WHERE booking_date BETWEEN @start_date AND @end_date;
    
    -- Doanh thu theo barber
    SELECT 
        b.name as barber_name,
        COUNT(bk.id) as total_bookings,
        SUM(bk.final_price) as revenue
    FROM barbers b
    LEFT JOIN bookings bk ON b.id = bk.barber_id 
        AND bk.booking_date BETWEEN @start_date AND @end_date
        AND bk.status = 'completed'
    GROUP BY b.id, b.name
    ORDER BY revenue DESC;
END;

PRINT '✅ Database schema hoàn chỉnh đã được tạo thành công!';
PRINT '📊 Dữ liệu mẫu đã được thêm vào.';
PRINT '🔐 Tài khoản admin: admin@barbershop.com / password';
PRINT '👥 Có 4 khách hàng mẫu và 4 thợ cắt tóc.';
PRINT '🛠️ Đã tạo indexes, triggers và stored procedures.';