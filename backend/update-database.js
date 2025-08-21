const mysql = require('mysql2/promise');
require('dotenv').config();

async function updateDatabase() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sri_lanka_travel',
      multipleStatements: true
    });

    console.log('Connected to database successfully!');

    // Drop existing tables
    console.log('Dropping existing tables...');
    await connection.execute('DROP TABLE IF EXISTS transportation');
    await connection.execute('DROP TABLE IF EXISTS accommodations');
    await connection.execute('DROP TABLE IF EXISTS restaurants');
    console.log('Existing tables dropped successfully!');

    // Create updated accommodations table
    console.log('Creating updated accommodations table...');
    await connection.execute(`
      CREATE TABLE accommodations (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        location VARCHAR(255),
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        website VARCHAR(255),
        price_range ENUM('Budget', 'Mid-range', 'Luxury'),
        rating INT DEFAULT 0,
        amenities JSON,
        contact_info TEXT,
        image_url VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Accommodations table created successfully!');

    // Create updated restaurants table
    console.log('Creating updated restaurants table...');
    await connection.execute(`
      CREATE TABLE restaurants (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        cuisine_type VARCHAR(100),
        location VARCHAR(255),
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        website VARCHAR(255),
        price_range ENUM('Budget', 'Mid-range', 'High-end'),
        rating INT DEFAULT 0,
        contact_info TEXT,
        opening_hours VARCHAR(100),
        image_url VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Restaurants table created successfully!');

    // Create new transportation table
    console.log('Creating transportation table...');
    await connection.execute(`
      CREATE TABLE transportation (
        id INT PRIMARY KEY AUTO_INCREMENT,
        type VARCHAR(100) NOT NULL,
        provider VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL,
        duration VARCHAR(100),
        departure_time TIME,
        arrival_time TIME,
        pickup_location VARCHAR(255),
        drop_location VARCHAR(255),
        capacity INT DEFAULT 0,
        amenities JSON,
        contact_info TEXT,
        website VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Transportation table created successfully!');

    // Create indexes
    console.log('Creating indexes...');
    await connection.execute('CREATE INDEX idx_accommodations_location ON accommodations(location)');
    await connection.execute('CREATE INDEX idx_accommodations_price_range ON accommodations(price_range)');
    await connection.execute('CREATE INDEX idx_restaurants_cuisine ON restaurants(cuisine_type)');
    await connection.execute('CREATE INDEX idx_restaurants_price_range ON restaurants(price_range)');
    await connection.execute('CREATE INDEX idx_transportation_type ON transportation(type)');
    await connection.execute('CREATE INDEX idx_transportation_provider ON transportation(provider)');
    console.log('Indexes created successfully!');

    console.log('\n✅ Database updated successfully!');
    console.log('The admin panel should now work without errors.');

  } catch (error) {
    console.error('❌ Error updating database:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed.');
    }
  }
}

// Run the update
updateDatabase();




