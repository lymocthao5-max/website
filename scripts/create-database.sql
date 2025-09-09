-- Barbershop Database Creation Script
-- This script will create tables in the existing barbershop_db3 database

USE barbershop_db3;
GO

-- Create Users table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='users' AND xtype='U')
BEGIN
    CREATE TABLE users (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        name NVARCHAR(100) NOT NULL,
        email NVARCHAR(255) NOT NULL UNIQUE,
        password_hash NVARCHAR(255) NOT NULL,
        phone NVARCHAR(20),
        role NVARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'staff')),
        avatar_url NVARCHAR(500),
        address NVARCHAR(500),
        date_of_birth DATE,
        loyalty_points INT NOT NULL DEFAULT 0,
        is_active BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Table users created successfully';
END
ELSE
BEGIN
    PRINT 'Table users already exists';
END
GO

-- Create Services table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='services' AND xtype='U')
BEGIN
    CREATE TABLE services (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        name NVARCHAR(100) NOT NULL,
        description NVARCHAR(1000),
        price DECIMAL(10,2) NOT NULL,
        duration INT NOT NULL, -- in minutes
        category NVARCHAR(50) NOT NULL,
        image_url NVARCHAR(500),
        is_active BIT NOT NULL DEFAULT 1,
        display_order INT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Table services created successfully';
END
ELSE
BEGIN
    PRINT 'Table services already exists';
END
GO

-- Create Barbers table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='barbers' AND xtype='U')
BEGIN
    CREATE TABLE barbers (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        name NVARCHAR(100) NOT NULL,
        email NVARCHAR(255),
        phone NVARCHAR(20) NOT NULL,
        specialties NVARCHAR(500),
        experience_years INT NOT NULL DEFAULT 0,
        avatar_url NVARCHAR(500),
        bio NVARCHAR(1000),
        rating DECIMAL(3,2) NOT NULL DEFAULT 0.00,
        total_reviews INT NOT NULL DEFAULT 0,
        hire_date DATE,
        salary DECIMAL(10,2),
        commission_rate DECIMAL(5,4) NOT NULL DEFAULT 0.0000,
        is_active BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Table barbers created successfully';
END
ELSE
BEGIN
    PRINT 'Table barbers already exists';
END
GO

-- Create Working Hours table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='working_hours' AND xtype='U')
BEGIN
    CREATE TABLE working_hours (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        barber_id UNIQUEIDENTIFIER NOT NULL,
        day_of_week INT NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0=Sunday, 6=Saturday
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        break_start_time TIME,
        break_end_time TIME,
        is_available BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        FOREIGN KEY (barber_id) REFERENCES barbers(id) ON DELETE CASCADE,
        UNIQUE (barber_id, day_of_week)
    );
    PRINT 'Table working_hours created successfully';
END
ELSE
BEGIN
    PRINT 'Table working_hours already exists';
END
GO

-- Create Bookings table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='bookings' AND xtype='U')
BEGIN
    CREATE TABLE bookings (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id UNIQUEIDENTIFIER NOT NULL,
        service_id UNIQUEIDENTIFIER NOT NULL,
        barber_id UNIQUEIDENTIFIER,
        booking_date DATE NOT NULL,
        booking_time TIME NOT NULL,
        end_time TIME NOT NULL,
        status NVARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
        total_price DECIMAL(10,2) NOT NULL,
        final_price DECIMAL(10,2) NOT NULL,
        discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        payment_status NVARCHAR(20) NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
        payment_method NVARCHAR(50),
        notes NVARCHAR(1000),
        cancellation_reason NVARCHAR(500),
        created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (service_id) REFERENCES services(id),
        FOREIGN KEY (barber_id) REFERENCES barbers(id)
    );
    PRINT 'Table bookings created successfully';
END
ELSE
BEGIN
    PRINT 'Table bookings already exists';
END
GO

-- Create Reviews table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='reviews' AND xtype='U')
BEGIN
    CREATE TABLE reviews (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        booking_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        barber_id UNIQUEIDENTIFIER,
        rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
        comment NVARCHAR(1000),
        is_anonymous BIT NOT NULL DEFAULT 0,
        is_approved BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (barber_id) REFERENCES barbers(id),
        UNIQUE (booking_id) -- One review per booking
    );
    PRINT 'Table reviews created successfully';
END
ELSE
BEGIN
    PRINT 'Table reviews already exists';
END
GO

-- Create indexes for better performance (only if they don't exist)
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_users_email')
    CREATE NONCLUSTERED INDEX IX_users_email ON users(email);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_users_role')
    CREATE NONCLUSTERED INDEX IX_users_role ON users(role);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_services_category')
    CREATE NONCLUSTERED INDEX IX_services_category ON services(category);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_services_active')
    CREATE NONCLUSTERED INDEX IX_services_active ON services(is_active);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_barbers_active')
    CREATE NONCLUSTERED INDEX IX_barbers_active ON barbers(is_active);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_barbers_rating')
    CREATE NONCLUSTERED INDEX IX_barbers_rating ON barbers(rating DESC);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_working_hours_barber_day')
    CREATE NONCLUSTERED INDEX IX_working_hours_barber_day ON working_hours(barber_id, day_of_week);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_bookings_user')
    CREATE NONCLUSTERED INDEX IX_bookings_user ON bookings(user_id);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_bookings_barber')
    CREATE NONCLUSTERED INDEX IX_bookings_barber ON bookings(barber_id);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_bookings_date')
    CREATE NONCLUSTERED INDEX IX_bookings_date ON bookings(booking_date);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_bookings_status')
    CREATE NONCLUSTERED INDEX IX_bookings_status ON bookings(status);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_reviews_barber')
    CREATE NONCLUSTERED INDEX IX_reviews_barber ON reviews(barber_id);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_reviews_approved')
    CREATE NONCLUSTERED INDEX IX_reviews_approved ON reviews(is_approved);

PRINT 'All indexes created successfully';
GO

-- Create triggers for updated_at columns
IF NOT EXISTS (SELECT * FROM sys.triggers WHERE name = 'trg_users_updated_at')
BEGIN
    EXEC('CREATE TRIGGER trg_users_updated_at ON users
    AFTER UPDATE AS
    BEGIN
        UPDATE users SET updated_at = GETDATE() WHERE id IN (SELECT id FROM inserted);
    END');
    PRINT 'Trigger trg_users_updated_at created';
END
GO

IF NOT EXISTS (SELECT * FROM sys.triggers WHERE name = 'trg_services_updated_at')
BEGIN
    EXEC('CREATE TRIGGER trg_services_updated_at ON services
    AFTER UPDATE AS
    BEGIN
        UPDATE services SET updated_at = GETDATE() WHERE id IN (SELECT id FROM inserted);
    END');
    PRINT 'Trigger trg_services_updated_at created';
END
GO

IF NOT EXISTS (SELECT * FROM sys.triggers WHERE name = 'trg_barbers_updated_at')
BEGIN
    EXEC('CREATE TRIGGER trg_barbers_updated_at ON barbers
    AFTER UPDATE AS
    BEGIN
        UPDATE barbers SET updated_at = GETDATE() WHERE id IN (SELECT id FROM inserted);
    END');
    PRINT 'Trigger trg_barbers_updated_at created';
END
GO

IF NOT EXISTS (SELECT * FROM sys.triggers WHERE name = 'trg_working_hours_updated_at')
BEGIN
    EXEC('CREATE TRIGGER trg_working_hours_updated_at ON working_hours
    AFTER UPDATE AS
    BEGIN
        UPDATE working_hours SET updated_at = GETDATE() WHERE id IN (SELECT id FROM inserted);
    END');
    PRINT 'Trigger trg_working_hours_updated_at created';
END
GO

IF NOT EXISTS (SELECT * FROM sys.triggers WHERE name = 'trg_bookings_updated_at')
BEGIN
    EXEC('CREATE TRIGGER trg_bookings_updated_at ON bookings
    AFTER UPDATE AS
    BEGIN
        UPDATE bookings SET updated_at = GETDATE() WHERE id IN (SELECT id FROM inserted);
    END');
    PRINT 'Trigger trg_bookings_updated_at created';
END
GO

IF NOT EXISTS (SELECT * FROM sys.triggers WHERE name = 'trg_reviews_updated_at')
BEGIN
    EXEC('CREATE TRIGGER trg_reviews_updated_at ON reviews
    AFTER UPDATE AS
    BEGIN
        UPDATE reviews SET updated_at = GETDATE() WHERE id IN (SELECT id FROM inserted);
    END');
    PRINT 'Trigger trg_reviews_updated_at created';
END
GO

PRINT 'Database schema setup completed successfully!';
PRINT 'Ready to insert sample data.';