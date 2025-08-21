-- Enhanced Sri Lanka Travel App Database Schema

-- Drop existing tables to ensure clean recreation
DROP TABLE IF EXISTS transportation;
DROP TABLE IF EXISTS accommodations;
DROP TABLE IF EXISTS restaurants;

-- Users table (updated with role and is_active)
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

-- Tourism places table (existing)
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

-- Place images table (existing)
CREATE TABLE IF NOT EXISTS place_images (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tourism_place_id INT,
    image_url VARCHAR(255) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tourism_place_id) REFERENCES tourism_places(id) ON DELETE CASCADE
);

-- Facilities table (existing)
CREATE TABLE IF NOT EXISTS facilities (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tourism_place_id INT,
    facility_name VARCHAR(100) NOT NULL,
    FOREIGN KEY (tourism_place_id) REFERENCES tourism_places(id) ON DELETE CASCADE
);

-- Bookings table (existing)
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

-- NEW TABLES FOR ENHANCED FEATURES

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
    website VARCHAR(255),
    price_range ENUM('Budget', 'Mid-range', 'High-end'),
    rating INT DEFAULT 0,
    contact_info TEXT,
    opening_hours VARCHAR(100),
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Transportation table
CREATE TABLE IF NOT EXISTS transportation (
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

-- Create indexes for better performance
CREATE INDEX idx_tourism_places_category ON tourism_places(category);
CREATE INDEX idx_tourism_places_location ON tourism_places(location);
CREATE INDEX idx_reviews_tourism_place ON reviews(tourism_place_id);
CREATE INDEX idx_events_date ON events(start_date, end_date);
CREATE INDEX idx_accommodations_location ON accommodations(location);
CREATE INDEX idx_accommodations_price_range ON accommodations(price_range);
CREATE INDEX idx_restaurants_cuisine ON restaurants(cuisine_type);
CREATE INDEX idx_restaurants_price_range ON restaurants(price_range);
CREATE INDEX idx_transportation_type ON transportation(type);
CREATE INDEX idx_transportation_provider ON transportation(provider);
CREATE INDEX idx_user_favorites_user ON user_favorites(user_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_analytics_event_type ON analytics(event_type);
CREATE INDEX idx_offline_cache_expires ON offline_cache(expires_at);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_email ON users(email); 