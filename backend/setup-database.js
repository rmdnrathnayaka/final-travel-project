// setup-database.js
const mysql = require('mysql2');
require("dotenv").config();

// Create connection without database first
const connection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
});

async function setupDatabase() {
    try {
        console.log('🔧 Setting up database...');
        
        await connection.promise().query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'travel_app'}`);
        await connection.promise().query(`USE ${process.env.DB_NAME || 'travel_app'}`);

        const createTablesSQL = `
        -- Users table (with role management)
        CREATE TABLE IF NOT EXISTS users (
            id INT PRIMARY KEY AUTO_INCREMENT,
            username VARCHAR(50) UNIQUE NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            full_name VARCHAR(100),
            phone_number VARCHAR(20),
            profile_image VARCHAR(255),
            preferences JSON,
            role ENUM('user', 'admin') DEFAULT 'user',
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );

        -- Tourism places table
        CREATE TABLE IF NOT EXISTS tourism_places (
            id INT PRIMARY KEY AUTO_INCREMENT,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            category ENUM('Nature', 'Historical', 'Adventure', 'Religious', 'Cultural', 'Beach', 'Mountain', 'City') NOT NULL,
            location VARCHAR(255),
            latitude DECIMAL(10, 8),
            longitude DECIMAL(11, 8),
            is_rural BOOLEAN DEFAULT FALSE,
            eco_friendly BOOLEAN DEFAULT FALSE,
            review_count INT DEFAULT 0,
            average_rating DECIMAL(3, 2) DEFAULT 0.00,
            phone_number VARCHAR(20),
            email VARCHAR(100),
            website VARCHAR(255),
            price_per_night DECIMAL(10, 2),
            max_guests INT,
            best_time_to_visit VARCHAR(100),
            entry_fee DECIMAL(10, 2),
            opening_hours JSON,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );

        -- Place images table
        CREATE TABLE IF NOT EXISTS place_images (
            id INT PRIMARY KEY AUTO_INCREMENT,
            tourism_place_id INT,
            image_url VARCHAR(255) NOT NULL,
            is_primary BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (tourism_place_id) REFERENCES tourism_places(id) ON DELETE CASCADE
        );

        -- Facilities table
        CREATE TABLE IF NOT EXISTS facilities (
            id INT PRIMARY KEY AUTO_INCREMENT,
            tourism_place_id INT,
            facility_name VARCHAR(100) NOT NULL,
            FOREIGN KEY (tourism_place_id) REFERENCES tourism_places(id) ON DELETE CASCADE
        );

        -- Bookings table
        CREATE TABLE IF NOT EXISTS bookings (
            bookingid INT PRIMARY KEY AUTO_INCREMENT,
            userid INT,
            locationid INT,
            checkin DATE,
            checkout DATE,
            noofpersons INT,
            paid_amount DECIMAL(10, 2),
            payment_type VARCHAR(50),
            status ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (userid) REFERENCES users(id),
            FOREIGN KEY (locationid) REFERENCES tourism_places(id)
        );

        -- Reviews and Ratings table
        CREATE TABLE IF NOT EXISTS reviews (
            id INT PRIMARY KEY AUTO_INCREMENT,
            user_id INT,
            tourism_place_id INT,
            rating INT CHECK (rating >= 1 AND rating <= 5),
            review_text TEXT,
            images JSON,
            helpful_count INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (tourism_place_id) REFERENCES tourism_places(id) ON DELETE CASCADE,
            UNIQUE KEY unique_user_place_review (user_id, tourism_place_id)
        );

        -- Events table
        CREATE TABLE IF NOT EXISTS events (
            id INT PRIMARY KEY AUTO_INCREMENT,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            location VARCHAR(255),
            latitude DECIMAL(10, 8),
            longitude DECIMAL(11, 8),
            start_date DATETIME,
            end_date DATETIME,
            category ENUM('Festival', 'Cultural', 'Sports', 'Music', 'Food', 'Religious', 'Other'),
            image_url VARCHAR(255),
            ticket_price DECIMAL(10, 2),
            ticket_url VARCHAR(255),
            organizer VARCHAR(255),
            contact_phone VARCHAR(20),
            contact_email VARCHAR(100),
            is_featured BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );

        -- Accommodations table
        CREATE TABLE IF NOT EXISTS accommodations (
            id INT PRIMARY KEY AUTO_INCREMENT,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            category ENUM('Hotel', 'Guesthouse', 'Resort', 'Villa', 'Hostel', 'Camping'),
            location VARCHAR(255),
            latitude DECIMAL(10, 8),
            longitude DECIMAL(11, 8),
            phone_number VARCHAR(20),
            email VARCHAR(100),
            website VARCHAR(255),
            price_range ENUM('Budget', 'Mid-range', 'Luxury'),
            amenities JSON,
            images JSON,
            rating DECIMAL(3, 2) DEFAULT 0.00,
            review_count INT DEFAULT 0,
            is_eco_friendly BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );

        -- Restaurants table
        CREATE TABLE IF NOT EXISTS restaurants (
            id INT PRIMARY KEY AUTO_INCREMENT,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            cuisine_type VARCHAR(100),
            location VARCHAR(255),
            latitude DECIMAL(10, 8),
            longitude DECIMAL(11, 8),
            phone_number VARCHAR(20),
            email VARCHAR(100),
            website VARCHAR(255),
            price_range ENUM('Budget', 'Mid-range', 'High-end'),
            opening_hours JSON,
            specialties JSON,
            images JSON,
            rating DECIMAL(3, 2) DEFAULT 0.00,
            review_count INT DEFAULT 0,
            is_vegetarian_friendly BOOLEAN DEFAULT FALSE,
            is_halal BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );

        -- User Favorites table
        CREATE TABLE IF NOT EXISTS user_favorites (
            id INT PRIMARY KEY AUTO_INCREMENT,
            user_id INT,
            item_type ENUM('place', 'accommodation', 'restaurant', 'event'),
            item_id INT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE KEY unique_user_item (user_id, item_type, item_id)
        );

        -- Itineraries table
        CREATE TABLE IF NOT EXISTS itineraries (
            id INT PRIMARY KEY AUTO_INCREMENT,
            user_id INT,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            start_date DATE,
            end_date DATE,
            is_public BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        -- Itinerary Items table
        CREATE TABLE IF NOT EXISTS itinerary_items (
            id INT PRIMARY KEY AUTO_INCREMENT,
            itinerary_id INT,
            item_type ENUM('place', 'accommodation', 'restaurant', 'event'),
            item_id INT,
            day_number INT,
            order_in_day INT,
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (itinerary_id) REFERENCES itineraries(id) ON DELETE CASCADE
        );

        -- Notifications table
        CREATE TABLE IF NOT EXISTS notifications (
            id INT PRIMARY KEY AUTO_INCREMENT,
            user_id INT,
            title VARCHAR(255) NOT NULL,
            message TEXT,
            type ENUM('promotion', 'event', 'weather', 'booking', 'system'),
            is_read BOOLEAN DEFAULT FALSE,
            data JSON,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        -- Weather data table
        CREATE TABLE IF NOT EXISTS weather_data (
            id INT PRIMARY KEY AUTO_INCREMENT,
            location VARCHAR(255),
            latitude DECIMAL(10, 8),
            longitude DECIMAL(11, 8),
            temperature DECIMAL(5, 2),
            humidity INT,
            description VARCHAR(100),
            icon VARCHAR(50),
            forecast_data JSON,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- Analytics table
        CREATE TABLE IF NOT EXISTS analytics (
            id INT PRIMARY KEY AUTO_INCREMENT,
            event_type VARCHAR(100),
            user_id INT NULL,
            item_type VARCHAR(50),
            item_id INT,
            metadata JSON,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
        );

        -- Promotions table
        CREATE TABLE IF NOT EXISTS promotions (
            id INT PRIMARY KEY AUTO_INCREMENT,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            discount_percentage DECIMAL(5, 2),
            valid_from DATE,
            valid_until DATE,
            applicable_items JSON,
            image_url VARCHAR(255),
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );

        -- User Generated Content table
        CREATE TABLE IF NOT EXISTS user_generated_content (
            id INT PRIMARY KEY AUTO_INCREMENT,
            user_id INT,
            content_type ENUM('photo', 'video', 'review'),
            title VARCHAR(255),
            description TEXT,
            media_urls JSON,
            location VARCHAR(255),
            latitude DECIMAL(10, 8),
            longitude DECIMAL(11, 8),
            is_approved BOOLEAN DEFAULT FALSE,
            likes_count INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        -- Offline data cache table
        CREATE TABLE IF NOT EXISTS offline_cache (
            id INT PRIMARY KEY AUTO_INCREMENT,
            cache_key VARCHAR(255) UNIQUE NOT NULL,
            data JSON,
            expires_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        `;

        const statements = createTablesSQL.split(';').filter(stmt => stmt.trim());
        for (const statement of statements) {
            if (statement.trim()) {
                await connection.promise().query(statement);
            }
        }

        // Create indexes for better performance
        const indexesSQL = `
        CREATE INDEX IF NOT EXISTS idx_tourism_places_category ON tourism_places(category);
        CREATE INDEX IF NOT EXISTS idx_tourism_places_location ON tourism_places(location);
        CREATE INDEX IF NOT EXISTS idx_reviews_tourism_place ON reviews(tourism_place_id);
        CREATE INDEX IF NOT EXISTS idx_events_date ON events(start_date, end_date);
        CREATE INDEX IF NOT EXISTS idx_accommodations_location ON accommodations(location);
        CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine ON restaurants(cuisine_type);
        CREATE INDEX IF NOT EXISTS idx_user_favorites_user ON user_favorites(user_id);
        CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
        CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics(event_type);
        CREATE INDEX IF NOT EXISTS idx_offline_cache_expires ON offline_cache(expires_at);
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
        `;

        const indexStatements = indexesSQL.split(';').filter(stmt => stmt.trim());
        for (const statement of indexStatements) {
            if (statement.trim()) {
                try {
                    await connection.promise().query(statement);
                } catch (error) {
                    console.log(`Index might already exist: ${statement}`);
                }
            }
        }

        console.log('✅ Tables and indexes created successfully');
        
        // Insert sample data
        await insertSampleData();
        
        console.log('✅ Database setup completed successfully!');
        
    } catch (error) {
        console.error('❌ Database setup failed:', error);
    } finally {
        connection.end();
    }
}

async function insertSampleData() {
    try {
        console.log('📝 Inserting sample data...');
        
        // Insert sample admin user
        const adminPassword = await require('bcrypt').hash('admin123', 12);
        await connection.promise().query(
            `INSERT IGNORE INTO users (username, email, password, full_name, role) 
             VALUES (?, ?, ?, ?, ?)`,
            ['admin', 'admin@travelapp.com', adminPassword, 'System Administrator', 'admin']
        );

        // Insert sample regular user
        const userPassword = await require('bcrypt').hash('user123', 12);
        await connection.promise().query(
            `INSERT IGNORE INTO users (username, email, password, full_name, role) 
             VALUES (?, ?, ?, ?, ?)`,
            ['user', 'user@travelapp.com', userPassword, 'Regular User', 'user']
        );
        
        // Insert sample tourism places
        const samplePlaces = [
            {
                name: 'Sigiriya Rock Fortress',
                description: 'Ancient palace and fortress complex with stunning views',
                category: 'Historical',
                location: 'Sigiriya',
                latitude: 7.9570,
                longitude: 80.7600,
                entry_fee: 30.00,
                opening_hours: JSON.stringify({"monday": "7:00-17:30", "tuesday": "7:00-17:30", "wednesday": "7:00-17:30", "thursday": "7:00-17:30", "friday": "7:00-17:30", "saturday": "7:00-17:30", "sunday": "7:00-17:30"}),
                best_time_to_visit: 'Early morning or late afternoon'
            },
            {
                name: 'Temple of the Tooth',
                description: 'Sacred Buddhist temple housing the tooth relic',
                category: 'Religious',
                location: 'Kandy',
                latitude: 7.2906,
                longitude: 80.6337,
                entry_fee: 0.00,
                opening_hours: JSON.stringify({"monday": "5:30-20:00", "tuesday": "5:30-20:00", "wednesday": "5:30-20:00", "thursday": "5:30-20:00", "friday": "5:30-20:00", "saturday": "5:30-20:00", "sunday": "5:30-20:00"}),
                best_time_to_visit: 'Morning for ceremonies'
            },
            {
                name: 'Yala National Park',
                description: 'Famous wildlife sanctuary with diverse wildlife',
                category: 'Nature',
                location: 'Yala',
                latitude: 6.3695,
                longitude: 81.5247,
                entry_fee: 15.00,
                opening_hours: JSON.stringify({"monday": "6:00-18:00", "tuesday": "6:00-18:00", "wednesday": "6:00-18:00", "thursday": "6:00-18:00", "friday": "6:00-18:00", "saturday": "6:00-18:00", "sunday": "6:00-18:00"}),
                best_time_to_visit: 'Early morning for wildlife'
            }
        ];
        
        for (const place of samplePlaces) {
            await connection.promise().query(
                `INSERT IGNORE INTO tourism_places (name, description, category, location, latitude, longitude, entry_fee, opening_hours, best_time_to_visit) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [place.name, place.description, place.category, place.location, place.latitude, place.longitude, place.entry_fee, place.opening_hours, place.best_time_to_visit]
            );
        }
        
        // Insert sample events
        const sampleEvents = [
            {
                title: 'Kandy Esala Perahera',
                description: 'The grand procession of the Temple of the Tooth',
                location: 'Kandy',
                start_date: '2024-08-15 18:00:00',
                end_date: '2024-08-25 22:00:00',
                category: 'Religious',
                ticket_price: 0,
                organizer: 'Temple of the Tooth'
            },
            {
                title: 'Galle Literary Festival',
                description: 'International literary festival in historic Galle',
                location: 'Galle',
                start_date: '2024-01-20 09:00:00',
                end_date: '2024-01-25 18:00:00',
                category: 'Cultural',
                ticket_price: 50,
                organizer: 'Galle Literary Foundation'
            }
        ];
        
        for (const event of sampleEvents) {
            await connection.promise().query(
                `INSERT IGNORE INTO events (title, description, location, start_date, end_date, category, ticket_price, organizer) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [event.title, event.description, event.location, event.start_date, event.end_date, event.category, event.ticket_price, event.organizer]
            );
        }
        
        console.log('✅ Sample data inserted successfully');
        
    } catch (error) {
        console.error('❌ Error inserting sample data:', error);
    }
}

setupDatabase();

