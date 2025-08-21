// backend/routes/admin-accommodations.js
const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const connection = require("../db");
const { authenticateToken } = require("../middlewares/auth");

// ---------- Upload setup ----------
const UPLOAD_DIR = path.join(__dirname, "..", "uploads", "accommodations");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "");
    const name = `image-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, name);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) =>
    file.mimetype.startsWith("image/") ? cb(null, true) : cb(new Error("Only image files allowed")),
});

// ---------- Admin guard ----------
const isAdmin = async (req, res, next) => {
  try {
    const [rows] = await connection.promise().query(
      "SELECT role FROM users WHERE id = ?",
      [req.user.id]
    );
    if (!rows.length || rows[0].role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admin only." });
    }
    next();
  } catch (err) {
    console.error("Admin check error:", err);
    res.status(500).json({ message: "Error checking admin status" });
  }
};

// ---------- Helpers ----------
const toNumOrNull = (v) => (v === undefined || v === null || v === "" ? null : Number(v));
const parseJSONishArray = (v) => {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(v)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
};
const publicImagePath = (filename) => `/uploads/accommodations/${filename}`;

// ---------- LIST ----------
router.get("/", authenticateToken, isAdmin, async (req, res) => {
  try {
    const [rows] = await connection
      .promise()
      .query("SELECT * FROM accommodations ORDER BY created_at DESC");
    // Optionally parse JSON for convenience
    const data = rows.map((r) => ({
      ...r,
      amenities: typeof r.amenities === "string" ? JSON.parse(r.amenities || "[]") : r.amenities,
      images: typeof r.images === "string" ? JSON.parse(r.images || "[]") : r.images,
    }));
    res.status(200).json(data);
  } catch (error) {
    console.error("Error fetching accommodations:", error);
    res.status(500).json({ message: "Failed to fetch accommodations", error: error.message });
  }
});

// ---------- GET ONE ----------
router.get("/:id", authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await connection
      .promise()
      .query("SELECT * FROM accommodations WHERE id = ?", [id]);
    if (!rows.length) return res.status(404).json({ message: "Accommodation not found" });

    const r = rows[0];
    r.amenities = typeof r.amenities === "string" ? JSON.parse(r.amenities || "[]") : r.amenities;
    r.images = typeof r.images === "string" ? JSON.parse(r.images || "[]") : r.images;

    res.status(200).json(r);
  } catch (error) {
    console.error("Error fetching accommodation:", error);
    res.status(500).json({ message: "Failed to fetch accommodation", error: error.message });
  }
});

// ---------- CREATE ----------
router.post("/", authenticateToken, isAdmin, upload.single('image'), async (req, res) => {
  try {
    const {
      name, location, description, price_range, rating, amenities, phone_number, website, email, latitude, longitude, category,
    } = req.body;

    // Validate required fields
    if (!name || !location || !price_range) {
      return res.status(400).json({ message: "Name, location, and price range are required" });
    }

    // Build images JSON array (even if only one) 
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null; 
    const imagesJson = JSON.stringify(imagePath ? [imagePath] : []); 
    // Amenities must be valid JSON too (array of strings) 
    let amenitiesArr = []; 
    if (amenities) { try { amenitiesArr = Array.isArray(amenities) ? amenities : JSON.parse(amenities); 
    // supports form-data string 
    } catch { 
      // fallback if comma-separated text was sent 
      amenitiesArr = String(amenities) .split(",") .map((s) => s.trim()) .filter(Boolean); } } const amenitiesJson = JSON.stringify(amenitiesArr);
      // Coerce numerics 
      const ratingNum = rating === undefined || rating === null || rating === "" ? 0 : Number(rating); const latNum = latitude ? Number(latitude) : null; const lngNum = longitude ? Number(longitude) : null;

    const [result] = await connection.promise().query(
      `INSERT INTO accommodations (
        name, description, category, location, latitude, longitude, phone_number, email, website, price_range, amenities, images, rating, review_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        name, 
        description || null,
         category || null, 
         location, 
         latNum, 
         lngNum, 
         phone_number || null, 
         email || null, 
         website || null, 
         price_range, 
         amenitiesJson, 
         imagesJson, // <-- JSON array
          ratingNum,
           0,
      ]
    );

    res.status(201).json({
      message: "Accommodation created successfully",
      id: result.insertId
    });

  } catch (error) {
    console.error("Error creating accommodation:", error);
    res.status(500).json({
      message: "Failed to create accommodation",
      error: error.message
    });
  }
});

// ---------- UPDATE ----------
router.put(
  "/:id",
  authenticateToken,
  isAdmin,
  upload.array("images", 10), // append new images if provided
  async (req, res) => {
    try {
      const { id } = req.params;
      const {
        name,
        description,
        category,
        location,
        latitude,
        longitude,
        phone_number,
        email,
        website,
        price_range,
        amenities,
        rating,
        review_count,
        replace_images, // optional flag: if "true" replace images instead of appending
      } = req.body;

      const [rows] = await connection
        .promise()
        .query("SELECT * FROM accommodations WHERE id = ?", [id]);
      if (!rows.length) return res.status(404).json({ message: "Accommodation not found" });

      const existing = rows[0];
      const existingImages = typeof existing.images === "string"
        ? JSON.parse(existing.images || "[]")
        : existing.images || [];

      const newImages = (req.files || []).map((f) => publicImagePath(f.filename));
      const imagesArr =
        String(replace_images) === "true" ? newImages : [...existingImages, ...newImages];

      const lat = toNumOrNull(latitude);
      const lng = toNumOrNull(longitude);
      const ratingNum = rating === undefined ? existing.rating : Number(rating || 0);
      const reviewCountNum =
        review_count === undefined ? existing.review_count : Number(review_count || 0);

      const amenitiesArr =
        amenities === undefined ? existing.amenities : parseJSONishArray(amenities);

      await connection.promise().query(
        `
        UPDATE accommodations SET
          name = ?, description = ?, category = ?, location = ?,
          latitude = ?, longitude = ?, phone_number = ?, email = ?, website = ?,
          price_range = ?, amenities = ?, images = ?, rating = ?, review_count = ?,
          updated_at = NOW()
        WHERE id = ?
        `,
        [
          name ?? existing.name,
          description ?? existing.description,
          category ?? existing.category,
          location ?? existing.location,
          lat ?? existing.latitude,
          lng ?? existing.longitude,
          phone_number ?? existing.phone_number,
          email ?? existing.email,
          website ?? existing.website,
          price_range ?? existing.price_range,
          JSON.stringify(amenitiesArr),
          JSON.stringify(imagesArr),
          ratingNum,
          reviewCountNum,
          id,
        ]
      );

      res.status(200).json({ message: "Accommodation updated successfully" });
    } catch (error) {
      console.error("Error updating accommodation:", error);
      res.status(500).json({ message: "Failed to update accommodation", error: error.message });
    }
  }
);

// ---------- DELETE ----------
router.delete("/:id", authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await connection
      .promise()
      .query("SELECT * FROM accommodations WHERE id = ?", [id]);
    if (!rows.length) return res.status(404).json({ message: "Accommodation not found" });

    const [usage] = await connection
      .promise()
      .query(
        "SELECT COUNT(*) AS cnt FROM package_accommodations WHERE accommodation_id = ?",
        [id]
      );
    if (usage[0].cnt > 0) {
      return res
        .status(400)
        .json({ message: "Cannot delete: accommodation is used in tour packages" });
    }

    await connection.promise().query("DELETE FROM accommodations WHERE id = ?", [id]);
    res.status(200).json({ message: "Accommodation deleted successfully" });
  } catch (error) {
    console.error("Error deleting accommodation:", error);
    res.status(500).json({ message: "Failed to delete accommodation", error: error.message });
  }
});

module.exports = router;
