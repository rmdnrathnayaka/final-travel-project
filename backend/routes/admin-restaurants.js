const express = require("express");
const router = express.Router();
const connection = require("../db");
const { authenticateToken } = require("../middlewares/auth");
const multer = require("multer");
const path = require("path");

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Middleware to check if user is admin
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
    console.error("Admin check error:", error);
    res.status(500).json({ message: "Error checking admin status" });
  }
};

// Get all restaurants (admin)
router.get("/", authenticateToken, isAdmin, async (req, res) => {
  try {
    const [restaurants] = await connection.promise().query(
      `SELECT * FROM restaurants ORDER BY created_at DESC`
    );
    
    res.status(200).json(restaurants);
  } catch (error) {
    console.error("Error fetching restaurants:", error);
    res.status(500).json({
      message: "Failed to fetch restaurants",
      error: error.message
    });
  }
});

// Get restaurant by ID (admin)
router.get("/:id", authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const [restaurant] = await connection.promise().query(
      "SELECT * FROM restaurants WHERE id = ?",
      [id]
    );
    
    if (restaurant.length === 0) {
      return res.status(404).json({ message: "Restaurant not found" });
    }
    
    res.status(200).json(restaurant[0]);
  } catch (error) {
    console.error("Error fetching restaurant:", error);
    res.status(500).json({
      message: "Failed to fetch restaurant",
      error: error.message
    });
  }
});

// Create new restaurant (admin)
router.post("/", authenticateToken, isAdmin, upload.single('image'), async (req, res) => {
  try {
    const {
      name,
      cuisine_type,
      location,
      description,
      price_range,
      rating,
      contact_info,
      website,
      opening_hours,
      latitude,
      longitude
    } = req.body;

    // Validate required fields
    if (!name || !cuisine_type || !location || !price_range) {
      return res.status(400).json({ message: "Name, cuisine type, location, and price range are required" });
    }

    const image_url = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await connection.promise().query(
      `INSERT INTO restaurants (
        name, cuisine_type, location, description, price_range, 
        rating, contact_info, website, opening_hours, 
        latitude, longitude, image_url, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        name, cuisine_type, location, description, price_range, 
        rating || 0, contact_info, website, opening_hours,
        latitude, longitude, image_url
      ]
    );

    res.status(201).json({
      message: "Restaurant created successfully",
      id: result.insertId
    });

  } catch (error) {
    console.error("Error creating restaurant:", error);
    res.status(500).json({
      message: "Failed to create restaurant",
      error: error.message
    });
  }
});

// Update restaurant (admin)
router.put("/:id", authenticateToken, isAdmin, upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      cuisine_type,
      location,
      description,
      price_range,
      rating,
      contact_info,
      website,
      opening_hours,
      latitude,
      longitude
    } = req.body;

    // Check if restaurant exists
    const [existing] = await connection.promise().query(
      "SELECT * FROM restaurants WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const image_url = req.file ? `/uploads/${req.file.filename}` : existing[0].image_url;

    await connection.promise().query(
      `UPDATE restaurants SET 
        name = ?, cuisine_type = ?, location = ?, description = ?, 
        price_range = ?, rating = ?, contact_info = ?, website = ?, 
        opening_hours = ?, latitude = ?, longitude = ?, image_url = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        name, cuisine_type, location, description, price_range, 
        rating || 0, contact_info, website, opening_hours,
        latitude, longitude, image_url, id
      ]
    );

    res.status(200).json({ message: "Restaurant updated successfully" });

  } catch (error) {
    console.error("Error updating restaurant:", error);
    res.status(500).json({
      message: "Failed to update restaurant",
      error: error.message
    });
  }
});

// Delete restaurant (admin)
router.delete("/:id", authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if restaurant exists
    const [existing] = await connection.promise().query(
      "SELECT * FROM restaurants WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    // Delete the restaurant
    await connection.promise().query(
      "DELETE FROM restaurants WHERE id = ?",
      [id]
    );

    res.status(200).json({ message: "Restaurant deleted successfully" });

  } catch (error) {
    console.error("Error deleting restaurant:", error);
    res.status(500).json({
      message: "Failed to delete restaurant",
      error: error.message
    });
  }
});

module.exports = router;