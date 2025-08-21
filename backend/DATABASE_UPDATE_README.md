# Database Update Instructions

## Problem
The admin panel was encountering database errors because the existing database schema didn't match what the new admin routes expected:

1. **Accommodations table**: Missing `contact_info`, `image_url` columns, wrong `rating` type
2. **Restaurants table**: Missing `contact_info`, `image_url` columns, wrong `rating` type and `opening_hours` format
3. **Transportation table**: Completely missing from the database

## Solution
I've updated the database schema and created an update script to fix these issues.

## What Changed

### Accommodations Table
- ✅ Added `contact_info TEXT` (replaces `phone_number` and `email`)
- ✅ Added `image_url VARCHAR(255)` (replaces `images JSON`)
- ✅ Changed `rating` from `DECIMAL(3,2)` to `INT`
- ✅ Removed `category`, `review_count`, `is_eco_friendly` columns

### Restaurants Table
- ✅ Added `contact_info TEXT` (replaces `phone_number` and `email`)
- ✅ Added `image_url VARCHAR(255)` (replaces `images JSON`)
- ✅ Changed `rating` from `DECIMAL(3,2)` to `INT`
- ✅ Changed `opening_hours` from `JSON` to `VARCHAR(100)`
- ✅ Removed `specialties`, `review_count`, `is_vegetarian_friendly`, `is_halal` columns

### Transportation Table
- ✅ Created new table with all required columns for admin management

## How to Update Your Database

### Option 1: Use the Update Script (Recommended)
1. Make sure your backend server is stopped
2. Run the update script:
   ```bash
   cd backend
   node update-database.js
   ```
3. The script will automatically drop and recreate the tables with the correct schema

### Option 2: Manual Database Update
1. Stop your backend server
2. Connect to your MySQL database
3. Run the updated schema from `database_schema.sql`
4. Or manually execute the DROP and CREATE statements

## After Update
1. Start your backend server
2. Test the admin panel - it should now work without database errors
3. You can start adding accommodations, restaurants, and transportation options

## Important Notes
- **Data Loss**: This update will delete existing data in the `accommodations` and `restaurants` tables
- **Backup**: Consider backing up your database before running the update
- **Environment**: Make sure your `.env` file has the correct database credentials

## Verification
After the update, you should be able to:
- ✅ Create new accommodations without "Unknown column 'contact_info'" errors
- ✅ Create new restaurants without "Unknown column 'contact_info'" errors  
- ✅ Create new transportation options without "Table doesn't exist" errors
- ✅ Use all admin panel features for managing these entities




