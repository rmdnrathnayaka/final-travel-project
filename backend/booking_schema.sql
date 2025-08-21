-- Enhanced Booking System Database Schema for Sri Lanka Travel App

-- Tour Packages table
CREATE TABLE IF NOT EXISTS tour_packages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    package_name VARCHAR(255) NOT NULL,
    destination_country VARCHAR(100) DEFAULT 'Sri Lanka',
    destination_city VARCHAR(100) NOT NULL,
    attraction_type ENUM('Beach', 'Mountain', 'Cultural', 'Adventure', 'Religious', 'Wildlife', 'Mixed') NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    duration INT NOT NULL,
    total_cost DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Package Activities table
CREATE TABLE IF NOT EXISTS package_activities (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    day_number INT NOT NULL,
    activity_description TEXT NOT NULL,
    location VARCHAR(255),
    time_slot VARCHAR(100),
    estimated_cost DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Package Accommodations table
CREATE TABLE IF NOT EXISTS package_accommodations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    accommodation_id INT NOT NULL,
    room_type ENUM('Single Bed', 'Double Bed', 'Twin Bed', 'Suite', 'Family Room') NOT NULL,
    num_nights INT NOT NULL,
    check_in DATE NOT NULL,
    check_out DATE NOT NULL,
    room_cost_per_night DECIMAL(10, 2) NOT NULL,
    total_room_cost DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE,
    FOREIGN KEY (accommodation_id) REFERENCES accommodations(id) ON DELETE CASCADE
);

-- Package Transportation table
CREATE TABLE IF NOT EXISTS package_transportation (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    transportation_type ENUM('Bus', 'Train', 'Private Car', 'Flight', 'Boat', 'Tuk-tuk') NOT NULL,
    pickup_location VARCHAR(255) NOT NULL,
    drop_location VARCHAR(255) NOT NULL,
    pickup_time DATETIME NOT NULL,
    estimated_duration VARCHAR(100),
    transportation_cost DECIMAL(10, 2) NOT NULL,
    provider_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Package Restaurants table
CREATE TABLE IF NOT EXISTS package_restaurants (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    restaurant_id INT NOT NULL,
    meal_type ENUM('Breakfast', 'Lunch', 'Dinner', 'Snack') NOT NULL,
    day_number INT NOT NULL,
    estimated_cost_per_person DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

-- Package Payments table
CREATE TABLE IF NOT EXISTS package_payments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method ENUM('Credit Card', 'Debit Card', 'Bank Transfer', 'PayPal', 'Cash') NOT NULL,
    payment_details JSON,
    status ENUM('pending', 'confirmed', 'failed', 'refunded') DEFAULT 'pending',
    transaction_id VARCHAR(255),
    confirmed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Package Reviews table
CREATE TABLE IF NOT EXISTS package_reviews (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    user_id INT NOT NULL,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    review_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_package_review (user_id, package_id)
);

-- Package Itinerary Items table (for detailed day-by-day planning)
CREATE TABLE IF NOT EXISTS package_itinerary_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    day_number INT NOT NULL,
    order_in_day INT NOT NULL,
    item_type ENUM('place', 'accommodation', 'restaurant', 'transportation', 'activity') NOT NULL,
    item_id INT,
    item_name VARCHAR(255) NOT NULL,
    start_time TIME,
    end_time TIME,
    location VARCHAR(255),
    description TEXT,
    estimated_cost DECIMAL(10, 2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Package Extras table (for additional services)
CREATE TABLE IF NOT EXISTS package_extras (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    extra_type ENUM('Guide', 'Insurance', 'Visa', 'Airport Transfer', 'Photography', 'Other') NOT NULL,
    extra_name VARCHAR(255) NOT NULL,
    description TEXT,
    cost DECIMAL(10, 2) NOT NULL,
    is_included BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Package Documents table (for storing travel documents)
CREATE TABLE IF NOT EXISTS package_documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    document_type ENUM('Itinerary', 'Voucher', 'Ticket', 'Insurance', 'Visa', 'Other') NOT NULL,
    document_name VARCHAR(255) NOT NULL,
    document_url VARCHAR(500) NOT NULL,
    file_size INT,
    mime_type VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Package Notifications table (for booking updates)
CREATE TABLE IF NOT EXISTS package_notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    package_id INT NOT NULL,
    user_id INT NOT NULL,
    notification_type ENUM('booking_update', 'payment_reminder', 'travel_reminder', 'cancellation', 'modification') NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    data JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (package_id) REFERENCES tour_packages(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_tour_packages_user ON tour_packages(user_id);
CREATE INDEX idx_tour_packages_status ON tour_packages(status);
CREATE INDEX idx_tour_packages_dates ON tour_packages(start_date, end_date);
CREATE INDEX idx_package_activities_package ON package_activities(package_id);
CREATE INDEX idx_package_accommodations_package ON package_accommodations(package_id);
CREATE INDEX idx_package_transportation_package ON package_transportation(package_id);
CREATE INDEX idx_package_restaurants_package ON package_restaurants(package_id);
CREATE INDEX idx_package_payments_package ON package_payments(package_id);
CREATE INDEX idx_package_reviews_package ON package_reviews(package_id);
CREATE INDEX idx_package_itinerary_items_package ON package_itinerary_items(package_id);
CREATE INDEX idx_package_extras_package ON package_extras(package_id);
CREATE INDEX idx_package_documents_package ON package_documents(package_id);
CREATE INDEX idx_package_notifications_package ON package_notifications(package_id);

-- Insert sample data for accommodations if table is empty
INSERT IGNORE INTO accommodations (name, description, category, location, latitude, longitude, phone_number, email, website, price_range, amenities, images, rating, review_count) VALUES
('Cinnamon Grand Colombo', 'Luxury 5-star hotel in the heart of Colombo', 'Hotel', 'Colombo', 6.9271, 79.8612, '+94 11 243 7437', 'info@cinnamongrand.com', 'https://www.cinnamonhotels.com', 'Luxury', '["WiFi", "Pool", "Spa", "Restaurant", "Gym", "Double Bed", "Single Bed"]', '["hotel1.jpg", "hotel2.jpg"]', 4.8, 1250),
('Jetwing Beach', 'Beachfront resort in Negombo', 'Resort', 'Negombo', 7.2091, 79.8386, '+94 11 494 1000', 'info@jetwingbeach.com', 'https://www.jetwinghotels.com', 'Luxury', '["WiFi", "Pool", "Beach Access", "Restaurant", "Spa", "Double Bed", "Family Room"]', '["resort1.jpg", "resort2.jpg"]', 4.6, 890),
('Queens Hotel Kandy', 'Historic hotel overlooking Kandy Lake', 'Hotel', 'Kandy', 7.2906, 80.6337, '+94 81 223 3026', 'info@queenshotelkandy.com', 'https://www.queenshotelkandy.com', 'Mid-range', '["WiFi", "Restaurant", "Lake View", "Garden", "Single Bed", "Double Bed"]', '["queens1.jpg", "queens2.jpg"]', 4.3, 567),
('Ella Gap Hotel', 'Mountain retreat with stunning views', 'Hotel', 'Ella', 6.8667, 81.0500, '+94 57 222 2888', 'info@ellagaphotel.com', 'https://www.ellagaphotel.com', 'Mid-range', '["WiFi", "Mountain View", "Restaurant", "Garden", "Hiking", "Single Bed", "Double Bed"]', '["ella1.jpg", "ella2.jpg"]', 4.4, 423);

-- Insert sample data for restaurants if table is empty
INSERT IGNORE INTO restaurants (name, description, cuisine_type, location, latitude, longitude, phone_number, email, website, price_range, opening_hours, specialties, images, rating, review_count) VALUES
('Ministry of Crab', 'Famous seafood restaurant in Colombo', 'Seafood', 'Colombo', 6.9271, 79.8612, '+94 11 234 2722', 'info@ministryofcrab.com', 'https://www.ministryofcrab.com', 'High-end', '{"monday": "12:00-23:00", "tuesday": "12:00-23:00", "wednesday": "12:00-23:00", "thursday": "12:00-23:00", "friday": "12:00-23:00", "saturday": "12:00-23:00", "sunday": "12:00-23:00"}', '["Crab Curry", "Prawn Curry", "Lobster"]', '["restaurant1.jpg", "restaurant2.jpg"]', 4.7, 890),
('Upali\'s by Nawaloka', 'Traditional Sri Lankan cuisine', 'Sri Lankan', 'Colombo', 6.9271, 79.8612, '+94 11 255 6611', 'info@upalis.com', 'https://www.upalis.com', 'Mid-range', '{"monday": "11:00-22:00", "tuesday": "11:00-22:00", "wednesday": "11:00-22:00", "thursday": "11:00-22:00", "friday": "11:00-22:00", "saturday": "11:00-22:00", "sunday": "11:00-22:00"}', '["Rice and Curry", "Hoppers", "String Hoppers"]', '["upalis1.jpg", "upalis2.jpg"]', 4.5, 567),
('The Kandy House', 'Fine dining in Kandy', 'International', 'Kandy', 7.2906, 80.6337, '+94 81 492 1394', 'info@thekandyhouse.com', 'https://www.thekandyhouse.com', 'High-end', '{"monday": "18:00-22:00", "tuesday": "18:00-22:00", "wednesday": "18:00-22:00", "thursday": "18:00-22:00", "friday": "18:00-22:00", "saturday": "18:00-22:00", "sunday": "18:00-22:00"}', '["Fusion Cuisine", "Wine Pairing", "Local Ingredients"]', '["kandyhouse1.jpg", "kandyhouse2.jpg"]', 4.6, 345);

