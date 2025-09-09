const fs = require('fs');
const path = require('path');
const { connectDB, sql } = require('../config/database');

const initializeDatabase = async () => {
  try {
    console.log('🔄 Connecting to database...');
    const pool = await connectDB();
    
    console.log('📖 Reading SQL schema file...');
    const schemaPath = path.join(__dirname, 'schema.sql');
    const sqlScript = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('🚀 Executing database schema...');
    
    // Split the script by GO statements and execute each batch
    const batches = sqlScript.split(/^\s*GO\s*$/gim);
    
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i].trim();
      if (batch.length > 0) {
        console.log(`📝 Executing batch ${i + 1}/${batches.length}...`);
        await pool.request().query(batch);
      }
    }
    
    console.log('✅ Database initialized successfully!');
    console.log('📊 Sample data has been inserted.');
    console.log('🔐 Default admin login: admin@barbershop.com / password');
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    
    if (error.message.includes('socket hang up')) {
      console.error('🔌 Connection issue: Please check if SQL Server is accessible');
      console.error('📋 Verify: Host, Port, Credentials, and Firewall settings');
    }
    
    process.exit(1);
  }
};

// Run initialization
initializeDatabase();