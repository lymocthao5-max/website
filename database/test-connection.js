const { connectDB } = require('../config/database');

const testConnection = async () => {
  console.log('🔍 Testing SQL Server connection...');
  console.log('📋 Connection details:');
  console.log(`   Host: ${process.env.DB_SERVER}`);
  console.log(`   Port: ${process.env.DB_PORT}`);
  console.log(`   Database: ${process.env.DB_DATABASE}`);
  console.log(`   User: ${process.env.DB_USER}`);
  console.log('');

  try {
    const pool = await connectDB();
    console.log('✅ Connection successful!');
    
    // Test a simple query
    const result = await pool.request().query('SELECT @@VERSION as version');
    console.log('📊 SQL Server Version:', result.recordset[0].version);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    
    console.log('\n🔧 Troubleshooting suggestions:');
    console.log('1. Check if SQL Server is running and accessible');
    console.log('2. Verify firewall allows port 1433');
    console.log('3. Confirm SQL Server Authentication is enabled');
    console.log('4. Check if TCP/IP protocol is enabled');
    console.log('5. Verify credentials are correct');
    
    process.exit(1);
  }
};

testConnection();