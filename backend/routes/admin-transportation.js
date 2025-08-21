const express = require("express");
const router = express.Router();
const connection = require("../db");
const { authenticateToken } = require("../middlewares/auth");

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

// Get all transportation options (admin)
router.get("/", authenticateToken, isAdmin, async (req, res) => {
  try {
    const [transportation] = await connection.promise().query(
      `SELECT * FROM transportation ORDER BY created_at DESC`
    );
    
    res.status(200).json(transportation);
  } catch (error) {
    console.error("Error fetching transportation:", error);
    res.status(500).json({
      message: "Failed to fetch transportation",
      error: error.message
    });
  }
});

// Get transportation by ID (admin)
router.get("/:id", authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const [transport] = await connection.promise().query(
      "SELECT * FROM transportation WHERE id = ?",
      [id]
    );
    
    if (transport.length === 0) {
      return res.status(404).json({ message: "Transportation not found" });
    }
    
    res.status(200).json(transport[0]);
  } catch (error) {
    console.error("Error fetching transportation:", error);
    res.status(500).json({
      message: "Failed to fetch transportation",
      error: error.message
    });
  }
});

// Create new transportation (admin)
router.post("/", authenticateToken, isAdmin, async (req, res) => {
  try {
    const {
      type,
      provider,
      description,
      price,
      duration,
      departure_time,
      arrival_time,
      pickup_location,
      drop_location,
      capacity,
      amenities,
      contact_info,
      website
    } = req.body;

    // Validate required fields
    if (!type || !provider || !price || !duration) {
      return res.status(400).json({ message: "Type, provider, price, and duration are required" });
    }

    const [result] = await connection.promise().query(
      `INSERT INTO transportation (
        type, provider, description, price, duration, departure_time, 
        arrival_time, pickup_location, drop_location, capacity, 
        amenities, contact_info, website, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        type, provider, description, price, duration, departure_time,
        arrival_time, pickup_location, drop_location, capacity || 0,
        amenities, contact_info, website
      ]
    );

    res.status(201).json({
      message: "Transportation created successfully",
      id: result.insertId
    });

  } catch (error) {
    console.error("Error creating transportation:", error);
    res.status(500).json({
      message: "Failed to create transportation",
      error: error.message
    });
  }
});

// Update transportation (admin)
router.put("/:id", authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      type,
      provider,
      description,
      price,
      duration,
      departure_time,
      arrival_time,
      pickup_location,
      drop_location,
      capacity,
      amenities,
      contact_info,
      website
    } = req.body;

    // Check if transportation exists
    const [existing] = await connection.promise().query(
      "SELECT * FROM transportation WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: "Transportation not found" });
    }

    await connection.promise().query(
      `UPDATE transportation SET 
        type = ?, provider = ?, description = ?, price = ?, duration = ?, 
        departure_time = ?, arrival_time = ?, pickup_location = ?, 
        drop_location = ?, capacity = ?, amenities = ?, contact_info = ?, 
        website = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        type, provider, description, price, duration, departure_time,
        arrival_time, pickup_location, drop_location, capacity || 0,
        amenities, contact_info, website, id
      ]
    );

    res.status(200).json({ message: "Transportation updated successfully" });

  } catch (error) {
    console.error("Error updating transportation:", error);
    res.status(500).json({
      message: "Failed to update transportation",
      error: error.message
    });
  }
});

// Delete transportation (admin)
router.delete("/:id", authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if transportation exists
    const [existing] = await connection.promise().query(
      "SELECT * FROM transportation WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: "Transportation not found" });
    }

    // Check if transportation is being used in any packages
    const [usageCheck] = await connection.promise().query(
      "SELECT COUNT(*) as count FROM package_transportation WHERE transportation_type = ?",
      [existing[0].type]
    );

    if (usageCheck[0].count > 0) {
      return res.status(400).json({ 
        message: "Cannot delete transportation as it is being used in tour packages" 
      });
    }

    await connection.promise().query(
      "DELETE FROM transportation WHERE id = ?",
      [id]
    );

    res.status(200).json({ message: "Transportation deleted successfully" });

  } catch (error) {
    console.error("Error deleting transportation:", error);
    res.status(500).json({
      message: "Failed to delete transportation",
      error: error.message
    });
  }
});

module.exports = router;
