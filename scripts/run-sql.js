const fs = require('fs');
const path = require('path');
const sql = require('mssql');
require('dotenv').config();

// Database configuration
const dbConfig = {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'your_password',
    server: process.env.DB_SERVER || 'localhost',
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
        encrypt: process.env.DB_ENCRYPT === 'true' || false,
        trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || true,
        enableArithAbort: true
    }
};

async function runSqlScript(scriptPath) {
    try {
        console.log(`Running SQL script: ${scriptPath}`);
        
        // Read SQL file
        const sqlScript = fs.readFileSync(scriptPath, 'utf8');
        
        // Connect to SQL Server
        const pool = await sql.connect(dbConfig);
        
        // Split script by GO statements and execute each batch
        const batches = sqlScript.split(/^\s*GO\s*$/gmi);
        
        for (let i = 0; i < batches.length; i++) {
            const batch = batches[i].trim();
            if (batch) {
                console.log(`Executing batch ${i + 1}/${batches.length}...`);
                try {
                    await pool.request().query(batch);
                } catch (error) {
                    console.error(`Error in batch ${i + 1}:`, error.message);
                    // Continue with next batch for non-critical errors
                }
            }
        }
        
        console.log('SQL script executed successfully!');
        await pool.close();
        
    } catch (error) {
        console.error('Error running SQL script:', error);
        process.exit(1);
    }
}

// Get script path from command line arguments
const scriptPath = process.argv[2];

if (!scriptPath) {
    console.error('Usage: node run-sql.js <path-to-sql-file>');
    process.exit(1);
}

const fullPath = path.resolve(scriptPath);

if (!fs.existsSync(fullPath)) {
    console.error(`SQL file not found: ${fullPath}`);
    process.exit(1);
}

runSqlScript(fullPath);