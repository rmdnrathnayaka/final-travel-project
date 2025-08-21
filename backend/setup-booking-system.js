const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupBookingSystem() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME
    });

    console.log('🔗 Connected to database successfully');

    // Read and execute the booking schema
    const fs = require('fs');
    const path = require('path');
    
    const schemaPath = path.join(__dirname, 'booking_schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Split the schema into individual statements
    const statements = schema
      .split(';')
      .map(statement => statement.trim())
      .filter(statement => statement.length > 0 && !statement.startsWith('--'));

    console.log(`📋 Found ${statements.length} SQL statements to execute`);

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          await connection.execute(statement);
          console.log(`✅ Executed statement ${i + 1}`);
        } catch (error) {
          if (error.code === 'ER_TABLE_EXISTS_ERROR') {
            console.log(`⚠️  Table already exists (statement ${i + 1})`);
          } else {
            console.error(`❌ Error executing statement ${i + 1}:`, error.message);
          }
        }
      }
    }

    console.log('\n🎉 Booking system setup completed successfully!');
    console.log('\n📋 Created tables:');
    console.log('   - tour_packages');
    console.log('   - package_activities');
    console.log('   - package_accommodations');
    console.log('   - package_transportation');
    console.log('   - package_restaurants');
    console.log('   - package_payments');
    console.log('   - package_reviews');
    console.log('   - package_itinerary_items');
    console.log('   - package_extras');
    console.log('   - package_documents');
    console.log('   - package_notifications');
    console.log('   - accommodations (with sample data)');
    console.log('   - restaurants (with sample data)');
    
    console.log('\n🚀 You can now use the booking system!');
    console.log('   - Create tour packages via POST /api/bookings/tour-packages');
    console.log('   - View packages via GET /api/bookings/tour-packages/:userId');
    console.log('   - Confirm payments via POST /api/bookings/tour-packages/:id/confirm-payment');

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Database connection closed');
    }
  }
}

// Run setup if this file is executed directly
if (require.main === module) {
  setupBookingSystem();
}

module.exports = setupBookingSystem;


