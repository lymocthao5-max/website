-- Vietnamese Barbershop Database Schema
-- Database: barbershop_db2

USE barbershop_db2;

-- Create Users table
CREATE TABLE users (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) UNIQUE NOT NULL,
    password NVARCHAR(255) NOT NULL,
    phone NVARCHAR(20),
    role NVARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'staff')),
    loyalty_points INT DEFAULT 0,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- Create Services table
CREATE TABLE services (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(100) NOT NULL,
    description NTEXT,
    price DECIMAL(10,2) NOT NULL,
    duration INT NOT NULL, -- in minutes
    category NVARCHAR(50),
    image_url NVARCHAR(500),
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- Create Barbers table
CREATE TABLE barbers (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) UNIQUE,
    phone NVARCHAR(20),
    specialties NTEXT,
    experience_years INT DEFAULT 0,
    rating DECIMAL(3,2) DEFAULT 0.00,
    avatar_url NVARCHAR(500),
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- Create Bookings table
CREATE TABLE bookings (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    service_id UNIQUEIDENTIFIER NOT NULL,
    barber_id UNIQUEIDENTIFIER,
    booking_date DATE NOT NULL,
    booking_time TIME NOT NULL,
    status NVARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    total_price DECIMAL(10,2),
    notes NTEXT,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (service_id) REFERENCES services(id),
    FOREIGN KEY (barber_id) REFERENCES barbers(id)
);

-- Create Reviews table
CREATE TABLE reviews (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    booking_id UNIQUEIDENTIFIER NOT NULL,
    user_id UNIQUEIDENTIFIER NOT NULL,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    comment NTEXT,
    created_at DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (booking_id) REFERENCES bookings(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Create Working Hours table
CREATE TABLE working_hours (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    barber_id UNIQUEIDENTIFIER,
    day_of_week INT CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0=Sunday, 6=Saturday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_available BIT DEFAULT 1,
    FOREIGN KEY (barber_id) REFERENCES barbers(id)
);

-- Insert sample data

-- Insert admin user
INSERT INTO users (name, email, password, phone, role) VALUES
('Admin User', 'admin@barbershop.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0901234567', 'admin'),
('Nguyễn Văn An', 'customer@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0912345678', 'customer'),
('Trần Thị Bình', 'customer2@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0923456789', 'customer');

-- Insert services
INSERT INTO services (name, description, price, duration, category) VALUES
('Cắt tóc nam cơ bản', 'Cắt tóc nam theo yêu cầu, gội đầu, tạo kiểu', 80000, 30, 'haircut'),
('Cắt tóc nam cao cấp', 'Cắt tóc nam chuyên nghiệp, gội massage, tạo kiểu', 150000, 45, 'haircut'),
('Cạo râu', 'Cạo râu sạch sẽ, massage mặt', 50000, 20, 'shaving'),
('Gội đầu massage', 'Gội đầu thư giãn với tinh dầu thiên nhiên', 60000, 25, 'washing'),
('Nhuộm tóc', 'Nhuộm tóc theo yêu cầu, bao gồm tẩy và nhuộm', 300000, 90, 'coloring'),
('Uốn tóc', 'Uốn tóc theo xu hướng mới nhất', 250000, 75, 'styling');

-- Insert barbers
INSERT INTO barbers (name, email, phone, specialties, experience_years, rating) VALUES
('Nguyễn Văn Thành', 'thanh@barbershop.com', '0934567890', 'Cắt tóc nam, tạo kiểu', 5, 4.8),
('Lê Minh Tuấn', 'tuan@barbershop.com', '0945678901', 'Nhuộm tóc, uốn tóc', 3, 4.6),
('Phạm Đức Hải', 'hai@barbershop.com', '0956789012', 'Cạo râu, massage', 7, 4.9);

-- Insert working hours (Monday to Saturday, 8AM to 8PM)
DECLARE @barber_cursor CURSOR;
DECLARE @barber_id UNIQUEIDENTIFIER;

SET @barber_cursor = CURSOR FOR SELECT id FROM barbers;
OPEN @barber_cursor;
FETCH NEXT FROM @barber_cursor INTO @barber_id;

WHILE @@FETCH_STATUS = 0
BEGIN
    -- Monday to Saturday (1-6)
    DECLARE @day INT = 1;
    WHILE @day <= 6
    BEGIN
        INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time) 
        VALUES (@barber_id, @day, '08:00:00', '20:00:00');
        SET @day = @day + 1;
    END
    
    FETCH NEXT FROM @barber_cursor INTO @barber_id;
END

CLOSE @barber_cursor;
DEALLOCATE @barber_cursor;

-- Create indexes for better performance
CREATE INDEX IX_bookings_user_id ON bookings(user_id);
CREATE INDEX IX_bookings_service_id ON bookings(service_id);
CREATE INDEX IX_bookings_barber_id ON bookings(barber_id);
CREATE INDEX IX_bookings_date ON bookings(booking_date);
CREATE INDEX IX_reviews_booking_id ON reviews(booking_id);
CREATE INDEX IX_working_hours_barber_id ON working_hours(barber_id);

PRINT 'Database schema and sample data created successfully!';