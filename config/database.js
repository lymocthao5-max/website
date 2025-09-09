const sql = require('mssql');
const Logger = require('../utils/Logger');

// Database configuration
const dbConfig = {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'your_password',
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_NAME || 'barbershop_db',
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
        encrypt: process.env.DB_ENCRYPT === 'true' || false, // Use encryption for Azure
        trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || true, // For local development
        enableArithAbort: true,
        connectionTimeout: 30000,
        requestTimeout: 30000,
        pool: {
            max: 10,
            min: 0,
            idleTimeoutMillis: 30000
        }
    }
};

// Connection pool
let pool = null;

// Connect to database
const connectDB = async () => {
    try {
        if (pool) {
            return pool;
        }

        Logger.info('Connecting to SQL Server database...');
        
        pool = await sql.connect(dbConfig);
        
        Logger.info(`Connected to SQL Server: ${dbConfig.server}/${dbConfig.database}`);
        
        // Test connection
        const result = await pool.request().query('SELECT 1 as test');
        Logger.info('Database connection test successful');
        
        return pool;
    } catch (error) {
        Logger.error('Database connection failed:', error);
        throw error;
    }
};

// Get connection pool
const getPool = () => {
    if (!pool) {
        throw new Error('Database not connected. Call connectDB() first.');
    }
    return pool;
};

// Close database connection
const closeDB = async () => {
    try {
        if (pool) {
            await pool.close();
            pool = null;
            Logger.info('Database connection closed');
        }
    } catch (error) {
        Logger.error('Error closing database connection:', error);
        throw error;
    }
};

// Handle connection errors
const handleConnectionError = (error) => {
    Logger.error('Database connection error:', error);
    
    if (error.code === 'ECONNRESET' || error.code === 'ESOCKET') {
        Logger.info('Attempting to reconnect to database...');
        pool = null;
        return connectDB();
    }
    
    throw error;
};

// Graceful shutdown
process.on('SIGINT', async () => {
    Logger.info('Received SIGINT, closing database connection...');
    await closeDB();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    Logger.info('Received SIGTERM, closing database connection...');
    await closeDB();
    process.exit(0);
});

module.exports = {
    connectDB,
    getPool,
    closeDB,
    handleConnectionError,
    sql
};