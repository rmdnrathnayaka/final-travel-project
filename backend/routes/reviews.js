const express = require("express");
const router = express.Router();
const connection = require("../db");
const multer = require("multer");

// Multer config for handling multipart/form-data
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Get reviews for a tourism place
router.get("/places/:placeId/reviews", async (req, res) => {
  try {
    const { placeId } = req.params;
    const { page = 1, limit = 10, sort = "newest" } = req.query;
    const offset = (page - 1) * limit;

    let orderBy = "created_at DESC";
    if (sort === "oldest") orderBy = "created_at ASC";
    else if (sort === "rating") orderBy = "rating DESC, created_at DESC";
    else if (sort === "helpful")
      orderBy = "helpful_count DESC, created_at DESC";

    const [reviews] = await connection.promise().query(
      `SELECT r.*, u.username, u.full_name, u.profile_image
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.tourism_place_id = ?
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [placeId, parseInt(limit), offset]
    );

    // Get total count
    const [countResult] = await connection
      .promise()
      .query(
        "SELECT COUNT(*) as total FROM reviews WHERE tourism_place_id = ?",
        [placeId]
      );

    res.status(200).json({
      reviews,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(countResult[0].total / limit),
        total_reviews: countResult[0].total,
        has_next: offset + reviews.length < countResult[0].total,
      },
    });
  } catch (error) {
    console.error("Error fetching reviews:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch reviews", error: error.message });
  }
});

// Add a review
router.post(
  "/places/:placeId/reviews",
  upload.array("images", 5),
  async (req, res) => {
    try {
      const { placeId } = req.params;
      const { rating, review_text, user_id } = req.body;

      if (!rating || !review_text || !user_id) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      if (rating < 1 || rating > 5) {
        return res
          .status(400)
          .json({ message: "Rating must be between 1 and 5" });
      }

      // Check if user already reviewed this place
      const [existingReview] = await connection
        .promise()
        .query(
          "SELECT id FROM reviews WHERE user_id = ? AND tourism_place_id = ?",
          [user_id, placeId]
        );

      if (existingReview.length > 0) {
        return res
          .status(400)
          .json({ message: "You have already reviewed this place" });
      }

      // Handle image uploads
      let imageUrls = [];
      if (req.files && req.files.length > 0) {
        const fs = require("fs");
        const path = require("path");

        const uploadDir = path.join(__dirname, "../uploads/reviews");
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }

        for (const file of req.files) {
          const filename = `${Date.now()}_${file.originalname}`;
          const filepath = path.join(uploadDir, filename);
          fs.writeFileSync(filepath, file.buffer);
          imageUrls.push(`uploads/reviews/${filename}`);
        }
      }

      // Insert review
      const [result] = await connection.promise().query(
        `INSERT INTO reviews (user_id, tourism_place_id, rating, review_text, images)
       VALUES (?, ?, ?, ?, ?)`,
        [user_id, placeId, rating, review_text, JSON.stringify(imageUrls)]
      );

      // Update place rating
      await updatePlaceRating(placeId);

      res.status(201).json({
        message: "Review added successfully",
        review_id: result.insertId,
      });
    } catch (error) {
      console.error("Error adding review:", error);
      res
        .status(500)
        .json({ message: "Failed to add review", error: error.message });
    }
  }
);

// Update a review
router.put(
  "/reviews/:reviewId",
  upload.array("images", 5),
  async (req, res) => {
    try {
      const { reviewId } = req.params;
      const { rating, review_text, user_id } = req.body;

      // Check if review exists and belongs to user
      const [existingReview] = await connection
        .promise()
        .query("SELECT * FROM reviews WHERE id = ? AND user_id = ?", [
          reviewId,
          user_id,
        ]);

      if (existingReview.length === 0) {
        return res
          .status(404)
          .json({ message: "Review not found or unauthorized" });
      }

      // Handle image uploads
      let imageUrls = [];
      if (req.files && req.files.length > 0) {
        const fs = require("fs");
        const path = require("path");

        const uploadDir = path.join(__dirname, "../uploads/reviews");
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }

        for (const file of req.files) {
          const filename = `${Date.now()}_${file.originalname}`;
          const filepath = path.join(uploadDir, filename);
          fs.writeFileSync(filepath, file.buffer);
          imageUrls.push(`uploads/reviews/${filename}`);
        }
      }

      // Update review
      await connection.promise().query(
        `UPDATE reviews 
       SET rating = ?, review_text = ?, images = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
        [rating, review_text, JSON.stringify(imageUrls), reviewId]
      );

      // Update place rating
      await updatePlaceRating(existingReview[0].tourism_place_id);

      res.status(200).json({ message: "Review updated successfully" });
    } catch (error) {
      console.error("Error updating review:", error);
      res
        .status(500)
        .json({ message: "Failed to update review", error: error.message });
    }
  }
);

// Delete a review
router.delete("/reviews/:reviewId", async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { user_id } = req.body;

    // Check if review exists and belongs to user
    const [existingReview] = await connection
      .promise()
      .query(
        "SELECT tourism_place_id FROM reviews WHERE id = ? AND user_id = ?",
        [reviewId, user_id]
      );

    if (existingReview.length === 0) {
      return res
        .status(404)
        .json({ message: "Review not found or unauthorized" });
    }

    // Delete review
    await connection
      .promise()
      .query("DELETE FROM reviews WHERE id = ?", [reviewId]);

    // Update place rating
    await updatePlaceRating(existingReview[0].tourism_place_id);

    res.status(200).json({ message: "Review deleted successfully" });
  } catch (error) {
    console.error("Error deleting review:", error);
    res
      .status(500)
      .json({ message: "Failed to delete review", error: error.message });
  }
});

// Mark review as helpful
router.post("/reviews/:reviewId/helpful", async (req, res) => {
  try {
    const { reviewId } = req.params;

    await connection
      .promise()
      .query(
        "UPDATE reviews SET helpful_count = helpful_count + 1 WHERE id = ?",
        [reviewId]
      );

    res.status(200).json({ message: "Review marked as helpful" });
  } catch (error) {
    console.error("Error marking review as helpful:", error);
    res
      .status(500)
      .json({
        message: "Failed to mark review as helpful",
        error: error.message,
      });
  }
});

// Helper function to update place rating
async function updatePlaceRating(placeId) {
  try {
    const [ratingData] = await connection.promise().query(
      `SELECT AVG(rating) as avg_rating, COUNT(*) as review_count
       FROM reviews WHERE tourism_place_id = ?`,
      [placeId]
    );

    if (ratingData.length > 0) {
      await connection.promise().query(
        `UPDATE tourism_places 
         SET average_rating = ?, review_count = ?
         WHERE id = ?`,
        [
          ratingData[0].avg_rating || 0,
          ratingData[0].review_count || 0,
          placeId,
        ]
      );
    }
  } catch (error) {
    console.error("Error updating place rating:", error);
  }
}

module.exports = router;
