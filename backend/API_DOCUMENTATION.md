# Sri Lanka Travel App API Documentation

## Base URL
```
http://localhost:5001
```

## Authentication
All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 🔐 Authentication Endpoints

### 1. Register User
**POST** `/api/auth/register`

**Request Body:**
```json
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123",
  "full_name": "Test User",
  "phone_number": "+94123456789"
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "full_name": "Test User",
    "phone_number": "+94123456789",
    "profile_image": null,
    "preferences": "{}",
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

### 2. Login User
**POST** `/api/auth/login`

**Request Body:**
```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "full_name": "Test User",
    "phone_number": "+94123456789",
    "profile_image": null,
    "preferences": "{}",
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
}
```

### 3. Get Profile
**GET** `/api/auth/profile` *(Protected)*

**Response:**
```json
{
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "full_name": "Test User",
    "phone_number": "+94123456789",
    "profile_image": null,
    "preferences": "{}",
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
}
```

### 4. Update Profile
**PUT** `/api/auth/profile` *(Protected)*

**Request Body:**
```json
{
  "full_name": "Updated Test User",
  "phone_number": "+94123456789",
  "preferences": {
    "favorite_categories": ["Nature", "Historical"],
    "language": "en"
  }
}
```

### 5. Change Password
**PUT** `/api/auth/change-password` *(Protected)*

**Request Body:**
```json
{
  "currentPassword": "password123",
  "newPassword": "newpassword123"
}
```

### 6. Verify Token
**GET** `/api/auth/verify` *(Protected)*

### 7. Logout
**POST** `/api/auth/logout` *(Protected)*

---

## 🏛️ Tourism Places Endpoints

### 1. Get All Tourism Places
**GET** `/api/tourism/tourism-places`

**Query Parameters:**
- `category` - Filter by category (Nature, Historical, Adventure, etc.)
- `location` - Filter by location
- `is_rural` - Filter rural places (true/false)
- `eco_friendly` - Filter eco-friendly places (true/false)
- `min_rating` - Minimum rating filter
- `max_price` - Maximum price filter
- `search` - Search in name, description, location
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)
- `sort` - Sort field (default: created_at)

**Example:**
```
GET /api/tourism/tourism-places?category=Historical&page=1&limit=10
```

**Response:**
```json
{
  "places": [
    {
      "id": 1,
      "name": "Sigiriya Rock Fortress",
      "description": "Ancient palace and fortress complex",
      "category": "Historical",
      "location": "Sigiriya, Central Province",
      "latitude": 7.9570,
      "longitude": 80.7603,
      "is_rural": true,
      "eco_friendly": true,
      "price_per_night": 150.00,
      "max_guests": 10,
      "entry_fee": 30.00,
      "images": ["uploads/1234567890_image1.jpg"],
      "primary_image": "uploads/1234567890_image1.jpg",
      "facilities": ["Parking", "Restaurant", "Guided Tours"],
      "review_count": 25,
      "average_rating": 4.5,
      "created_at": "2024-01-15T10:30:00.000Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_places": 100,
    "has_next": true
  }
}
```

### 2. Get Tourism Place by ID
**GET** `/api/tourism/tourism-places/:id`

**Response:**
```json
{
  "id": 1,
  "name": "Sigiriya Rock Fortress",
  "description": "Ancient palace and fortress complex",
  "category": "Historical",
  "location": "Sigiriya, Central Province",
  "latitude": 7.9570,
  "longitude": 80.7603,
  "is_rural": true,
  "eco_friendly": true,
  "price_per_night": 150.00,
  "max_guests": 10,
  "entry_fee": 30.00,
  "images": ["uploads/1234567890_image1.jpg"],
  "primary_image": "uploads/1234567890_image1.jpg",
  "facilities": ["Parking", "Restaurant", "Guided Tours"],
  "reviews": [
    {
      "id": 1,
      "rating": 5,
      "review_text": "Amazing place!",
      "images": ["uploads/review1.jpg"],
      "helpful_count": 3,
      "created_at": "2024-01-15T10:30:00.000Z",
      "user": {
        "id": 1,
        "username": "testuser",
        "full_name": "Test User",
        "profile_image": null
      }
    }
  ],
  "review_stats": {
    "total_reviews": 25,
    "average_rating": 4.5
  }
}
```

### 3. Create Tourism Place
**POST** `/api/tourism/tourism-places`

**Request Body (multipart/form-data):**
```
name: Sigiriya Rock Fortress
description: Ancient palace and fortress complex
category: Historical
location: Sigiriya, Central Province
latitude: 7.9570
longitude: 80.7603
is_rural: true
eco_friendly: true
price_per_night: 150.00
max_guests: 10
entry_fee: 30.00
facilities: ["Parking", "Restaurant", "Guided Tours"]
images: [file1.jpg, file2.jpg]
```

### 4. Update Tourism Place
**PUT** `/api/tourism/tourism-places/:id`

### 5. Delete Tourism Place
**DELETE** `/api/tourism/tourism-places/:id`

### 6. Get Places by Category
**GET** `/api/tourism/tourism-places/category/:category`

### 7. Get Recommended Places
**GET** `/api/tourism/recommended-places?limit=5`

---

## 📅 Bookings Endpoints

### 1. Create Booking
**POST** `/api/tourism/bookings`

**Request Body:**
```json
{
  "userid": 1,
  "locationid": 1,
  "checkin": "2024-02-15",
  "checkout": "2024-02-17",
  "noofpersons": 2,
  "paid_amount": 300.00,
  "payment_type": "card",
  "status": "confirmed"
}
```

### 2. Get User Bookings
**GET** `/api/tourism/bookings/user/:userid`

**Query Parameters:**
- `status` - Filter by status (pending, confirmed, cancelled, completed)
- `page` - Page number
- `limit` - Items per page

### 3. Update Booking Status
**PUT** `/api/tourism/bookings/:bookingid`

**Request Body:**
```json
{
  "status": "completed"
}
```

---

## ⭐ Reviews Endpoints

### 1. Get Reviews for Place
**GET** `/api/reviews/places/:placeId/reviews`

**Query Parameters:**
- `page` - Page number
- `limit` - Items per page

### 2. Add Review
**POST** `/api/reviews/places/:placeId/reviews`

**Request Body (multipart/form-data):**
```
rating: 5
review_text: Amazing place! Highly recommended.
user_id: 1
images: [file1.jpg, file2.jpg]
```

### 3. Update Review
**PUT** `/api/reviews/reviews/:reviewId`

### 4. Delete Review
**DELETE** `/api/reviews/reviews/:reviewId`

**Request Body:**
```json
{
  "user_id": 1
}
```

### 5. Mark Review as Helpful
**POST** `/api/reviews/reviews/:reviewId/helpful`

---

## 🎉 Events Endpoints

### 1. Get All Events
**GET** `/api/events/events`

**Query Parameters:**
- `category` - Filter by category
- `location` - Filter by location
- `start_date` - Filter by start date
- `end_date` - Filter by end date
- `is_featured` - Filter featured events
- `page` - Page number
- `limit` - Items per page

### 2. Get Featured Events
**GET** `/api/events/events/featured`

### 3. Get Upcoming Events
**GET** `/api/events/events/upcoming?limit=10`

### 4. Get Event by ID
**GET** `/api/events/events/:eventId`

### 5. Create Event
**POST** `/api/events/events`

**Request Body (multipart/form-data):**
```
title: Kandy Esala Perahera
description: The grand procession of the Temple of the Tooth
location: Kandy
start_date: 2024-08-15
end_date: 2024-08-25
category: religious
ticket_price: 0
organizer: Temple of the Tooth
is_featured: true
image: event_image.jpg
```

### 6. Update Event
**PUT** `/api/events/events/:eventId`

### 7. Delete Event
**DELETE** `/api/events/events/:eventId`

### 8. Get Events by Category
**GET** `/api/events/events/category/:category`

### 9. Search Events
**GET** `/api/events/events/search?q=Kandy`

---

## 🗺️ Itineraries Endpoints

### 1. Get User Itineraries
**GET** `/api/itineraries/itineraries?user_id=1`

### 2. Get Itinerary by ID
**GET** `/api/itineraries/itineraries/:itineraryId?user_id=1`

### 3. Create Itinerary
**POST** `/api/itineraries/itineraries`

**Request Body:**
```json
{
  "user_id": 1,
  "title": "Sri Lanka Adventure",
  "description": "A 7-day adventure across Sri Lanka",
  "start_date": "2024-03-01",
  "end_date": "2024-03-07",
  "is_public": true
}
```

### 4. Update Itinerary
**PUT** `/api/itineraries/itineraries/:itineraryId`

### 5. Delete Itinerary
**DELETE** `/api/itineraries/itineraries/:itineraryId`

**Request Body:**
```json
{
  "user_id": 1
}
```

### 6. Add Item to Itinerary
**POST** `/api/itineraries/itineraries/:itineraryId/items`

**Request Body:**
```json
{
  "user_id": 1,
  "item_type": "place",
  "item_id": 1,
  "day_number": 1,
  "order_in_day": 1,
  "notes": "Visit in the morning"
}
```

### 7. Update Itinerary Item
**PUT** `/api/itineraries/itineraries/:itineraryId/items/:itemId`

### 8. Remove Item from Itinerary
**DELETE** `/api/itineraries/itineraries/:itineraryId/items/:itemId`

### 9. Get Suggested Itineraries
**GET** `/api/itineraries/itineraries/suggestions?user_id=1&days=7&start_date=2024-03-01`

---

## 🔧 Health Check

### Health Check
**GET** `/health`

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "version": "1.0.0"
}
```

---

## 📝 Error Responses

### 400 Bad Request
```json
{
  "message": "Missing required fields"
}
```

### 401 Unauthorized
```json
{
  "message": "Invalid email or password"
}
```

### 403 Forbidden
```json
{
  "message": "Invalid or expired token"
}
```

### 404 Not Found
```json
{
  "message": "Tourism place not found"
}
```

### 500 Internal Server Error
```json
{
  "message": "Internal server error",
  "error": "Error details"
}
```

---

## 🔐 Authentication Flow

1. **Register** - Create a new user account
2. **Login** - Get JWT token
3. **Use token** - Include in Authorization header for protected endpoints
4. **Verify** - Check if token is still valid
5. **Logout** - Client-side token removal

---

## 📊 Database Schema

The API works with the following main tables:
- `users` - User accounts and profiles
- `tourism_places` - Tourist destinations
- `place_images` - Images for tourism places
- `facilities` - Facilities available at tourism places
- `bookings` - User bookings
- `reviews` - User reviews and ratings
- `events` - Events and festivals
- `itineraries` - User travel plans
- `itinerary_items` - Items in itineraries

---

## 🚀 Getting Started

1. **Import Postman Collection**
   - Import the `Sri_Lanka_Travel_API.postman_collection.json` file
   - Set the `base_url` variable to `http://localhost:5001`

2. **Test Authentication**
   - Register a new user
   - Login to get a token
   - Set the `auth_token` variable with the received token

3. **Test Endpoints**
   - Start with public endpoints (GET requests)
   - Test protected endpoints with authentication
   - Use the provided examples for request bodies

---

## 📱 Frontend Integration

### Example API calls from React Native:

```javascript
// Login
const login = async (email, password) => {
  const response = await fetch('http://localhost:5001/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  return response.json();
};

// Get tourism places
const getTourismPlaces = async (token) => {
  const response = await fetch('http://localhost:5001/api/tourism/tourism-places', {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });
  return response.json();
};

// Add review
const addReview = async (placeId, reviewData, token) => {
  const formData = new FormData();
  formData.append('rating', reviewData.rating);
  formData.append('review_text', reviewData.text);
  formData.append('user_id', reviewData.userId);
  
  const response = await fetch(`http://localhost:5001/api/reviews/places/${placeId}/reviews`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  });
  return response.json();
};
```

---

## 🔧 Environment Variables

Create a `.env` file in the backend directory:

```env
PORT=5001
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=your_db_name
JWT_SECRET=your_jwt_secret_key
```

---

## 📈 Performance Tips

1. **Use pagination** for large datasets
2. **Implement caching** for frequently accessed data
3. **Optimize images** before upload
4. **Use indexes** on frequently queried columns
5. **Implement rate limiting** for API protection

---

## 🛡️ Security Considerations

1. **Always validate input** on both client and server
2. **Use HTTPS** in production
3. **Implement rate limiting** to prevent abuse
4. **Sanitize user inputs** to prevent SQL injection
5. **Use strong JWT secrets** and rotate them regularly
6. **Implement proper error handling** without exposing sensitive information 