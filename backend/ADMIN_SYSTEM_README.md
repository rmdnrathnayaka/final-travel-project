# Sri Lanka Travel App - Admin System

This document describes the admin system for managing accommodations, restaurants, and transportation in the Sri Lanka Travel App.

## Overview

The admin system provides comprehensive CRUD (Create, Read, Update, Delete) operations for managing:
- **Accommodations**: Hotels, resorts, guesthouses, etc.
- **Restaurants**: Various dining establishments with cuisine types
- **Transportation**: Travel options including buses, trains, private cars, etc.

## Features

### 🔐 Authentication & Authorization
- JWT-based authentication
- Admin role verification middleware
- Secure API endpoints

### 📱 Admin Dashboard
- Centralized management interface
- Easy navigation between different sections
- Real-time data updates

### 🏨 Accommodation Management
- Add/edit/delete accommodation details
- Image upload support
- Amenities selection (WiFi, Pool, Gym, Spa, etc.)
- Price range categorization (Budget, Mid-range, Luxury)
- Rating system (0-5 stars)
- Location coordinates (latitude/longitude)

### 🍽️ Restaurant Management
- Add/edit/delete restaurant information
- Cuisine type categorization
- Opening hours management
- Price range and rating system
- Image upload support
- Location coordinates

### 🚗 Transportation Management
- Add/edit/delete transportation options
- Multiple transport types (Bus, Train, Private Car, etc.)
- Pricing and duration management
- Pickup/drop location tracking
- Capacity and amenities information

## API Endpoints

### Base URL
```
http://localhost:5001/api/admin
```

### Authentication
All admin endpoints require a valid JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

### Accommodations API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/accommodations` | Get all accommodations |
| GET | `/accommodations/:id` | Get accommodation by ID |
| POST | `/accommodations` | Create new accommodation |
| PUT | `/accommodations/:id` | Update accommodation |
| DELETE | `/accommodations/:id` | Delete accommodation |

### Restaurants API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/restaurants` | Get all restaurants |
| GET | `/restaurants/:id` | Get restaurant by ID |
| POST | `/restaurants` | Create new restaurant |
| PUT | `/restaurants/:id` | Update restaurant |
| DELETE | `/restaurants/:id` | Delete restaurant |

### Transportation API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/transportation` | Get all transportation options |
| GET | `/transportation/:id` | Get transportation by ID |
| POST | `/transportation` | Create new transportation |
| PUT | `/transportation/:id` | Update transportation |
| DELETE | `/transportation/:id` | Delete transportation |

## Database Schema

### Accommodations Table
```sql
CREATE TABLE accommodations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  location VARCHAR(255) NOT NULL,
  description TEXT,
  price_range ENUM('Budget', 'Mid-range', 'Luxury') NOT NULL,
  rating INT DEFAULT 0,
  amenities JSON,
  contact_info TEXT,
  website VARCHAR(255),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  image_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Restaurants Table
```sql
CREATE TABLE restaurants (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  cuisine_type VARCHAR(100) NOT NULL,
  location VARCHAR(255) NOT NULL,
  description TEXT,
  price_range ENUM('Budget', 'Mid-range', 'Luxury') NOT NULL,
  rating INT DEFAULT 0,
  contact_info TEXT,
  website VARCHAR(255),
  opening_hours VARCHAR(100),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  image_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Transportation Table
```sql
CREATE TABLE transportation (
  id INT PRIMARY KEY AUTO_INCREMENT,
  type VARCHAR(100) NOT NULL,
  provider VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  duration VARCHAR(100) NOT NULL,
  departure_time VARCHAR(10),
  arrival_time VARCHAR(10),
  pickup_location VARCHAR(255),
  drop_location VARCHAR(255),
  capacity INT DEFAULT 0,
  amenities TEXT,
  contact_info TEXT,
  website VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

## Frontend Components

### Admin Dashboard (`/app/(admin)/index.tsx`)
- Main navigation hub
- Quick access to all management sections
- User authentication status

### Accommodation Management (`/app/(admin)/accommodations/index.tsx`)
- List view of all accommodations
- Add/Edit modal with form validation
- Image picker integration
- Amenities selection interface
- Delete confirmation dialogs

### Restaurant Management (`/app/(admin)/restaurants/index.tsx`)
- Restaurant listing with details
- Cuisine type selection
- Opening hours management
- Image upload support
- CRUD operations

### Transportation Management (`/app/(admin)/transportation/index.tsx`)
- Transportation options listing
- Type and provider management
- Pricing and duration fields
- Route information (pickup/drop locations)
- Capacity and amenities

## Setup Instructions

### 1. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create database tables
node setup-database.js

# Start the server
npm start
```

### 2. Frontend Setup
```bash
# Navigate to frontend directory
cd travel-frontend

# Install dependencies
npm install

# Start the development server
npm start
```

### 3. Environment Variables
Create a `.env` file in the backend directory:
```env
# Database
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=travel_app

# JWT
JWT_SECRET=your_jwt_secret_key

# Email (for notifications)
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Server
PORT=5001
NODE_ENV=development
```

## Usage Examples

### Creating a New Accommodation
1. Navigate to Admin Dashboard
2. Click "Manage Accommodations"
3. Click the "+" button to add new
4. Fill in required fields:
   - Name: "Luxury Hotel Colombo"
   - Location: "Colombo, Sri Lanka"
   - Price Range: "Luxury"
   - Rating: 5
   - Select amenities: WiFi, Pool, Gym, Spa
   - Upload image
5. Click "Create"

### Updating a Restaurant
1. Go to Restaurant Management
2. Click "Edit" on the desired restaurant
3. Modify fields as needed
4. Click "Update"

### Deleting Transportation
1. Access Transportation Management
2. Click "Delete" on the item
3. Confirm deletion in the dialog

## Security Features

### Admin Middleware
```javascript
const isAdmin = async (req, res, next) => {
  try {
    const [userResult] = await connection.promise().query(
      "SELECT role FROM users WHERE id = ?",
      [req.user.id]
    );
    
    if (userResult.length === 0 || userResult[0].role !== 'admin') {
      return res.status(403).json({ message: "Access denied. Admin only." });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: "Error checking admin status" });
  }
};
```

### File Upload Security
- File type validation (images only)
- File size limits (5MB max)
- Secure file naming
- Upload directory isolation

## Error Handling

### Common Error Responses
```json
{
  "message": "Error description",
  "error": "Detailed error message (development only)"
}
```

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## Testing with Postman

1. Import the `ADMIN_API_COLLECTION.json` file
2. Set the `base_url` variable to your server URL
3. Set the `auth_token` variable with a valid JWT token
4. Test all CRUD operations for each entity

### Sample Request Headers
```
Authorization: Bearer <your_jwt_token>
Content-Type: application/json
```

## Future Enhancements

### Planned Features
- Bulk import/export functionality
- Advanced search and filtering
- Analytics dashboard
- User activity logging
- Backup and restore functionality
- Multi-language support

### Integration Possibilities
- Google Maps integration
- Payment gateway integration
- SMS notification system
- Advanced reporting tools
- Mobile app admin panel

## Troubleshooting

### Common Issues

1. **Authentication Errors**
   - Verify JWT token is valid
   - Check user has admin role
   - Ensure token hasn't expired

2. **File Upload Issues**
   - Check file size (max 5MB)
   - Verify file type is image
   - Ensure uploads directory exists

3. **Database Connection**
   - Verify database credentials
   - Check database server is running
   - Ensure tables exist

4. **CORS Issues**
   - Check frontend URL in CORS configuration
   - Verify environment variables

### Debug Mode
Enable debug logging by setting:
```env
NODE_ENV=development
DEBUG=app:*
```

## Support

For technical support or questions about the admin system:
- Check the API documentation
- Review error logs
- Test with Postman collection
- Verify database schema

## License

This admin system is part of the Sri Lanka Travel App project.




