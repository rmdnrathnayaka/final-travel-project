const express = require("express");
const router = express.Router();
const connection = require("../db");
const multer = require("multer");
const { authenticateToken, requireAdmin } = require("../middlewares/auth");
const { emitGlobal } = require("../socket");

// Multer config for handling multipart/form-data
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Get all tourism places with filtering and pagination
router.get("/tourism-places", async (req, res) => {
  try {
    const {
      category,
      location,
      is_rural,
      eco_friendly,
      min_rating,
      max_price,
      search,
      page = 1,
      limit = 20,
      sort = "created_at",
    } = req.query;

    let whereClause = "WHERE 1=1";
    const params = [];

    if (category) {
      whereClause += " AND category = ?";
      params.push(category);
    }

    if (location) {
      whereClause += " AND location LIKE ?";
      params.push(`%${location}%`);
    }

    if (is_rural !== undefined) {
      whereClause += " AND is_rural = ?";
      params.push(is_rural === "true" ? 1 : 0);
    }

    if (eco_friendly !== undefined) {
      whereClause += " AND eco_friendly = ?";
      params.push(eco_friendly === "true" ? 1 : 0);
    }

    if (min_rating) {
      whereClause += " AND average_rating >= ?";
      params.push(parseFloat(min_rating));
    }

    if (max_price) {
      whereClause += " AND price_per_night <= ?";
      params.push(parseFloat(max_price));
    }

    if (search) {
      whereClause +=
        " AND (name LIKE ? OR description LIKE ? OR location LIKE ?)";
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const offset = (page - 1) * limit;
    params.push(parseInt(limit), offset);

    // Get tourism places with images and facilities
    const [places] = await connection.promise().query(
      `SELECT * FROM tourism_places ${whereClause} 
       ORDER BY ${sort} DESC
       LIMIT ? OFFSET ?`,
      params
    );

    // Get total count for pagination
    const [countResult] = await connection
      .promise()
      .query(
        `SELECT COUNT(*) as total FROM tourism_places ${whereClause}`,
        params.slice(0, -2)
      );

    // Enrich places with images and facilities
    const placesWithDetails = await Promise.all(
      places.map(async (place) => {
        // Get images
        const [images] = await connection
          .promise()
          .query(
            "SELECT image_url, is_primary FROM place_images WHERE tourism_place_id = ? ORDER BY is_primary DESC, created_at ASC",
            [place.id]
          );

        // Get facilities
        const [facilities] = await connection
          .promise()
          .query(
            "SELECT facility_name FROM facilities WHERE tourism_place_id = ?",
            [place.id]
          );

        // Get review count and average rating
        const [reviewStats] = await connection
          .promise()
          .query(
            "SELECT COUNT(*) as review_count, AVG(rating) as avg_rating FROM reviews WHERE tourism_place_id = ?",
            [place.id]
          );

        return {
          ...place,
          images: images.map((img) => img.image_url),
          primary_image:
            images.find((img) => img.is_primary)?.image_url ||
            images[0]?.image_url,
          facilities: facilities.map((fac) => fac.facility_name),
          review_count: reviewStats[0].review_count || 0,
          average_rating: reviewStats[0].avg_rating || 0,
        };
      })
    );

    res.status(200).json({
      places: placesWithDetails,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(countResult[0].total / limit),
        total_places: countResult[0].total,
        has_next: offset + places.length < countResult[0].total,
      },
    });
  } catch (error) {
    console.error("Error fetching tourism places:", error);
    res.status(500).json({
      message: "Failed to fetch tourism places",
      error: error.message,
    });
  }
});

// Get tourism place by ID
router.get("/tourism-places/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // Get place details
    const [places] = await connection
      .promise()
      .query("SELECT * FROM tourism_places WHERE id = ?", [id]);

    if (places.length === 0) {
      return res.status(404).json({ message: "Tourism place not found" });
    }

    const place = places[0];

    // Get images
    const [images] = await connection
      .promise()
      .query(
        "SELECT image_url, is_primary FROM place_images WHERE tourism_place_id = ? ORDER BY is_primary DESC, created_at ASC",
        [id]
      );

    // Get facilities
    const [facilities] = await connection
      .promise()
      .query(
        "SELECT facility_name FROM facilities WHERE tourism_place_id = ?",
        [id]
      );

    // Get reviews
    const [reviews] = await connection.promise().query(
      `SELECT r.*, u.username, u.full_name, u.profile_image 
       FROM reviews r 
       JOIN users u ON r.user_id = u.id 
       WHERE r.tourism_place_id = ? 
       ORDER BY r.created_at DESC 
       LIMIT 10`,
      [id]
    );

    // Get review statistics
    const [reviewStats] = await connection
      .promise()
      .query(
        "SELECT COUNT(*) as total_reviews, AVG(rating) as avg_rating FROM reviews WHERE tourism_place_id = ?",
        [id]
      );

    res.status(200).json({
      ...place,
      images: images.map((img) => img.image_url),
      primary_image:
        images.find((img) => img.is_primary)?.image_url || images[0]?.image_url,
      facilities: facilities.map((fac) => fac.facility_name),
      reviews: reviews,
      review_stats: {
        total_reviews: reviewStats[0].total_reviews || 0,
        average_rating: reviewStats[0].avg_rating || 0,
      },
    });
  } catch (error) {
    console.error("Error fetching tourism place:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch tourism place", error: error.message });
  }
});

// Create new tourism place (admin only)
router.post(
  "/tourism-places",
  authenticateToken,
  requireAdmin,
  upload.array("images", 10),
  async (req, res) => {
    try {
      const {
        name,
        description,
        category,
        location,
        latitude,
        longitude,
        is_rural,
        eco_friendly,
        phone_number,
        email,
        website,
        price_per_night,
        max_guests,
        best_time_to_visit,
        entry_fee,
        opening_hours,
        facilities,
      } = req.body;

      if (!name || !description || !category || !location) {
        return res.status(400).json({
          message: "Name, description, category, and location are required",
        });
      }

      const [placeResult] = await connection.promise().query(
        `INSERT INTO tourism_places (name, description, category, location, latitude, longitude, is_rural, eco_friendly, phone_number, email, website, price_per_night, max_guests, best_time_to_visit, entry_fee, opening_hours)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          description,
          category,
          location,
          latitude || null,
          longitude || null,
          is_rural === "true" ? 1 : 0,
          eco_friendly === "true" ? 1 : 0,
          phone_number || null,
          email || null,
          website || null,
          price_per_night || null,
          max_guests || null,
          best_time_to_visit || null,
          entry_fee || null,
          opening_hours ? JSON.stringify(opening_hours) : null,
        ]
      );

      const tourism_place_id = placeResult.insertId;

      if (facilities) {
        let facilityList = [];
        try {
          facilityList = JSON.parse(facilities);
        } catch {
          facilityList = facilities.split(",").map((f) => f.trim());
        }
        for (const facility of facilityList) {
          if (facility.trim()) {
            await connection
              .promise()
              .query(
                "INSERT INTO facilities (tourism_place_id, facility_name) VALUES (?, ?)",
                [tourism_place_id, facility.trim()]
              );
          }
        }
      }

      if (req.files && req.files.length > 0) {
        const fs = require("fs");
        const path = require("path");
        const uploadDir = path.join(__dirname, "../uploads");
        if (!fs.existsSync(uploadDir))
          fs.mkdirSync(uploadDir, { recursive: true });
        for (let i = 0; i < req.files.length; i++) {
          const file = req.files[i];
          const filename = `${Date.now()}_${i}_${file.originalname}`;
          const filepath = path.join(uploadDir, filename);
          fs.writeFileSync(filepath, file.buffer);
          const imageUrl = `uploads/${filename}`;
          await connection
            .promise()
            .query(
              "INSERT INTO place_images (tourism_place_id, image_url, is_primary) VALUES (?, ?, ?)",
              [tourism_place_id, imageUrl, i === 0 ? 1 : 0]
            );
        }
      }

      emitGlobal("places:changed", {
        type: "place_created",
        id: tourism_place_id,
        name,
      });
      // await connection.promise().query(
      //   `INSERT INTO notifications (title, message, type, related_type, related_id) VALUES (?, ?, ?, ?, ?)`,
      //   ['New Place', `Admin added: ${name}`, 'place', 'place', tourism_place_id]
      // );
      await connection
        .promise()
        .query(
          `INSERT INTO notifications (title, message, type, is_read, data) VALUES (?, ?, ?, ?, ?)`,
          [
            "New Place",
            `Admin added: ${name}`,
            "place",
            0, // is_read = false
            JSON.stringify({ place_id: tourism_place_id }), // store extra data as JSON
          ]
        );

      emitGlobal("notification:new", {
        title: "New Place",
        message: `Admin added: ${name}`,
      });

      res.status(201).json({
        message: "Tourism place created successfully",
        place_id: tourism_place_id,
      });
    } catch (error) {
      console.error("Error creating tourism place:", error);
      res.status(500).json({
        message: "Failed to create tourism place",
        error: error.message,
      });
    }
  }
);

// Update tourism place (admin only)
router.put(
  "/tourism-places/:id",
  authenticateToken,
  requireAdmin,
  upload.array("images", 10),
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
        is_rural,
        eco_friendly,
        phone_number,
        email,
        website,
        price_per_night,
        max_guests,
        best_time_to_visit,
        entry_fee,
        opening_hours,
        facilities,
      } = req.body;

      const [existingPlaces] = await connection
        .promise()
        .query("SELECT * FROM tourism_places WHERE id = ?", [id]);
      if (existingPlaces.length === 0)
        return res.status(404).json({ message: "Tourism place not found" });

      await connection
        .promise()
        .query(
          `UPDATE tourism_places SET name = ?, description = ?, category = ?, location = ?, latitude = ?, longitude = ?, is_rural = ?, eco_friendly = ?, phone_number = ?, email = ?, website = ?, price_per_night = ?, max_guests = ?, best_time_to_visit = ?, entry_fee = ?, opening_hours = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [
            name,
            description,
            category,
            location,
            latitude || null,
            longitude || null,
            is_rural === "true" ? 1 : 0,
            eco_friendly === "true" ? 1 : 0,
            phone_number || null,
            email || null,
            website || null,
            price_per_night || null,
            max_guests || null,
            best_time_to_visit || null,
            entry_fee || null,
            opening_hours ? JSON.stringify(opening_hours) : null,
            id,
          ]
        );

      if (facilities) {
        await connection
          .promise()
          .query("DELETE FROM facilities WHERE tourism_place_id = ?", [id]);
        let facilityList = [];
        try {
          facilityList = JSON.parse(facilities);
        } catch {
          facilityList = facilities.split(",").map((f) => f.trim());
        }
        for (const facility of facilityList) {
          if (facility.trim()) {
            await connection
              .promise()
              .query(
                "INSERT INTO facilities (tourism_place_id, facility_name) VALUES (?, ?)",
                [id, facility.trim()]
              );
          }
        }
      }

      if (req.files && req.files.length > 0) {
        const fs = require("fs");
        const path = require("path");
        const uploadDir = path.join(__dirname, "../uploads");
        if (!fs.existsSync(uploadDir))
          fs.mkdirSync(uploadDir, { recursive: true });
        for (const file of req.files) {
          const filename = `${Date.now()}_${file.originalname}`;
          const filepath = path.join(uploadDir, filename);
          fs.writeFileSync(filepath, file.buffer);
          const imageUrl = `uploads/${filename}`;
          await connection
            .promise()
            .query(
              "INSERT INTO place_images (tourism_place_id, image_url) VALUES (?, ?)",
              [id, imageUrl]
            );
        }
      }

      emitGlobal("places:changed", {
        type: "place_updated",
        id: Number(id),
        name,
      });
      await connection
        .promise()
        .query(
          `INSERT INTO notifications (title, message, type, related_type, related_id) VALUES (?, ?, ?, ?, ?)`,
          [
            "Place Updated",
            `Admin updated: ${name || existingPlaces[0].name}`,
            "place",
            "place",
            id,
          ]
        );
      emitGlobal("notification:new", {
        title: "Place Updated",
        message: `Admin updated: ${name || existingPlaces[0].name}`,
      });

      res.status(200).json({ message: "Tourism place updated successfully" });
    } catch (error) {
      console.error("Error updating tourism place:", error);
      res.status(500).json({
        message: "Failed to update tourism place",
        error: error.message,
      });
    }
  }
);

// Delete tourism place (admin only)
// router.delete(
//   "/tourism-places/:id",
//   authenticateToken,
//   requireAdmin,
//   async (req, res) => {
//     try {
//       const { id } = req.params;
//       const [existing] = await connection
//         .promise()
//         .query("SELECT name FROM tourism_places WHERE id = ?", [id]);
//       const [result] = await connection
//         .promise()
//         .query("DELETE FROM tourism_places WHERE id = ?", [id]);
//       if (result.affectedRows === 0)
//         return res.status(404).json({ message: "Tourism place not found" });

//       const name = existing[0]?.name || `#${id}`;
//       emitGlobal("places:changed", { type: "place_deleted", id: Number(id) });
//       await connection
//         .promise()
//         .query(
//           `INSERT INTO notifications (title, message, type, related_type, related_id) VALUES (?, ?, ?, ?, ?)`,
//           ["Place Deleted", `Admin deleted: ${name}`, "place", "place", id]
//         );
//       emitGlobal("notification:new", {
//         title: "Place Deleted",
//         message: `Admin deleted: ${name}`,
//       });

//       res.status(200).json({ message: "Tourism place deleted successfully" });
//     } catch (error) {
//       console.error("Error deleting tourism place:", error);
//       res
//         .status(500)
//         .json({
//           message: "Failed to delete tourism place",
//           error: error.message,
//         });
//     }
//   }
// );

router.delete(
  "/tourism-places/:id",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;
      const [existing] = await connection
        .promise()
        .query("SELECT name FROM tourism_places WHERE id = ?", [id]);
      if (!existing[0]) {
        return res.status(404).json({ message: "Tourism place not found" });
      }

      const [result] = await connection
        .promise()
        .query("DELETE FROM tourism_places WHERE id = ?", [id]);
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Tourism place not found" });
      }

      const name = existing[0].name || `#${id}`;
      emitGlobal("places:changed", { type: "place_deleted", id: Number(id) });
      await connection
        .promise()
        .query(
          `INSERT INTO notifications (title, message, type, related_id) VALUES (?, ?, ?, ?)`,
          ["Place Deleted", `Admin deleted: ${name}`, "place", id]
        );
      emitGlobal("notification:new", {
        title: "Place Deleted",
        message: `Admin deleted: ${name}`,
      });

      res.status(200).json({ message: "Tourism place deleted successfully" });
    } catch (error) {
      console.error("Error deleting tourism place:", error);
      res.status(500).json({
        message: "Failed to delete tourism place",
        error: error.message,
      });
    }
  }
);

// Create a new booking
router.post("/bookings", async (req, res) => {
  try {
    const {
      userid,
      locationid,
      checkin,
      checkout,
      noofpersons,
      paid_amount,
      payment_type,
      status = "pending",
    } = req.body;

    // Validation
    if (!userid || !locationid || !checkin || !checkout || !noofpersons) {
      return res
        .status(400)
        .json({ message: "Missing required booking fields" });
    }

    // Check if tourism place exists
    const [places] = await connection
      .promise()
      .query("SELECT * FROM tourism_places WHERE id = ?", [locationid]);

    if (places.length === 0) {
      return res.status(404).json({ message: "Tourism place not found" });
    }

    // Check if user exists
    const [users] = await connection
      .promise()
      .query("SELECT * FROM users WHERE id = ?", [userid]);

    if (users.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    // Insert booking
    const [bookingResult] = await connection.promise().query(
      `INSERT INTO bookings (
        userid, locationid, checkin, checkout, noofpersons, 
        paid_amount, payment_type, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userid,
        locationid,
        checkin,
        checkout,
        noofpersons,
        paid_amount || 0,
        payment_type || "cash",
        status,
      ]
    );

    res.status(201).json({
      message: "Booking created successfully",
      booking_id: bookingResult.insertId,
    });
  } catch (error) {
    console.error("Error creating booking:", error);
    res
      .status(500)
      .json({ message: "Failed to create booking", error: error.message });
  }
});

// Get user bookings
// router.get("/bookings/user/:userid", async (req, res) => {
//   try {
//     const { userid } = req.params;
//     const { status, page = 1, limit = 10 } = req.query;

//     let whereClause = "WHERE b.userid = ?";
//     const params = [userid];

//     if (status) {
//       whereClause += " AND b.status = ?";
//       params.push(status);
//     }

//     const offset = (page - 1) * limit;
//     params.push(parseInt(limit), offset);

//     const [bookings] = await connection.promise().query(
//       `SELECT b.*, tp.name as place_name, tp.location as place_location,
//               tp.images as place_images, u.username, u.full_name
//       FROM bookings b
//       JOIN tourism_places tp ON b.locationid = tp.id
//        JOIN users u ON b.userid = u.id
//        ${whereClause}
//        ORDER BY b.created_at DESC
//        LIMIT ? OFFSET ?`,
//       params
//     );

//     // Get total count
//     const [countResult] = await connection
//       .promise()
//       .query(
//         `SELECT COUNT(*) as total FROM bookings b ${whereClause}`,
//         params.slice(0, -2)
//       );

//     res.status(200).json({
//       bookings,
//       pagination: {
//         current_page: parseInt(page),
//         total_pages: Math.ceil(countResult[0].total / limit),
//         total_bookings: countResult[0].total,
//         has_next: offset + bookings.length < countResult[0].total,
//       },
//     });
//   } catch (error) {
//     console.error("Error fetching user bookings:", error);
//     res
//       .status(500)
//       .json({ message: "Failed to fetch bookings", error: error.message });
//   }
// });
router.get("/bookings/user/:userid", async (req, res) => {
  try {
    const { userid } = req.params;
    const { status, page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const offset = (pageNum - 1) * limitNum;

    let whereClause = "WHERE b.userid = ?";
    const params = [userid];

    if (status) {
      whereClause += " AND b.status = ?";
      params.push(status);
    }

    params.push(limitNum, offset);

    const [bookings] = await connection.promise().query(
      `SELECT 
         b.*,
         tp.name AS place_name,
         tp.location AS place_location,
         (
           SELECT pi.image_url 
           FROM place_images pi 
           WHERE pi.tourism_place_id = tp.id 
           ORDER BY pi.is_primary DESC, pi.created_at ASC 
           LIMIT 1
         ) AS place_primary_image,
         u.username,
         u.full_name
       FROM bookings b
       JOIN tourism_places tp ON b.locationid = tp.id
       JOIN users u ON b.userid = u.id
       ${whereClause}
       ORDER BY b.created_at DESC
       LIMIT ? OFFSET ?`,
      params
    );

    const [countResult] = await connection
      .promise()
      .query(
        `SELECT COUNT(*) as total FROM bookings b ${whereClause}`,
        params.slice(0, -2)
      );

    res.status(200).json({
      bookings,
      pagination: {
        current_page: pageNum,
        total_pages: Math.ceil(countResult[0].total / limitNum),
        total_bookings: countResult[0].total,
        has_next: offset + bookings.length < countResult[0].total,
      },
    });
  } catch (error) {
    console.error("Error fetching user bookings:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch bookings", error: error.message });
  }
});

// Update booking status
router.put("/bookings/:bookingid", async (req, res) => {
  try {
    const { bookingid } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }

    const [result] = await connection
      .promise()
      .query("UPDATE bookings SET status = ? WHERE bookingid = ?", [
        status,
        bookingid,
      ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.status(200).json({
      message: "Booking status updated successfully",
    });
  } catch (error) {
    console.error("Error updating booking:", error);
    res
      .status(500)
      .json({ message: "Failed to update booking", error: error.message });
  }
});

// Get recommended places
router.get("/recommended-places", async (req, res) => {
  try {
    const { limit = 5 } = req.query;

    const [results] = await connection.promise().query(
      `SELECT tp.*, 
              GROUP_CONCAT(DISTINCT pi.image_url) as images,
              COUNT(DISTINCT r.id) as review_count,
              AVG(r.rating) as avg_rating
       FROM tourism_places tp
       LEFT JOIN place_images pi ON tp.id = pi.tourism_place_id
       LEFT JOIN reviews r ON tp.id = r.tourism_place_id
       LEFT JOIN bookings b ON tp.id = b.locationid
      GROUP BY tp.id
       ORDER BY COUNT(b.bookingid) DESC, AVG(r.rating) DESC
       LIMIT ?`,
      [parseInt(limit)]
    );

    // Process results
    const recommendedPlaces = results.map((row) => ({
      ...row,
      images: row.images ? row.images.split(",") : [],
      review_count: row.review_count || 0,
      average_rating: row.avg_rating || 0,
    }));

    res.status(200).json(recommendedPlaces);
  } catch (error) {
    console.error("Error fetching recommended places:", error);
    res.status(500).json({
      message: "Failed to fetch recommended places",
      error: error.message,
    });
  }
});

// Get places by category
router.get("/tourism-places/category/:category", async (req, res) => {
  try {
    const { category } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [places] = await connection.promise().query(
      `SELECT tp.*, 
              GROUP_CONCAT(DISTINCT pi.image_url) as images,
              COUNT(DISTINCT r.id) as review_count,
              AVG(r.rating) as avg_rating
       FROM tourism_places tp
       LEFT JOIN place_images pi ON tp.id = pi.tourism_place_id
       LEFT JOIN reviews r ON tp.id = r.tourism_place_id
       WHERE tp.category = ?
       GROUP BY tp.id
       ORDER BY tp.created_at DESC
       LIMIT ? OFFSET ?`,
      [category, parseInt(limit), offset]
    );

    // Get total count
    const [countResult] = await connection
      .promise()
      .query(
        "SELECT COUNT(*) as total FROM tourism_places WHERE category = ?",
        [category]
      );

    // Process results
    const placesWithDetails = places.map((row) => ({
      ...row,
      images: row.images ? row.images.split(",") : [],
      review_count: row.review_count || 0,
      average_rating: row.avg_rating || 0,
    }));

    res.status(200).json({
      places: placesWithDetails,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(countResult[0].total / limit),
        total_places: countResult[0].total,
        has_next: offset + places.length < countResult[0].total,
      },
    });
  } catch (error) {
    console.error("Error fetching places by category:", error);
    res.status(500).json({
      message: "Failed to fetch places by category",
      error: error.message,
    });
  }
});

module.exports = router;
