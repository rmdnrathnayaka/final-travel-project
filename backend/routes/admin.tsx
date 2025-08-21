const express = require("express");
const router = express.Router();
const connection = require("../db");
const { authenticateToken } = require("../middlewares/auth");
const multer = require("multer");
const path = require("path"); // Multer configuration for file uploads const storage = multer.diskStorage({ destination: function (req, file, cb) { cb(null, 'uploads/'); }, filename: function (req, file, cb) { const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9); cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname)); } }); const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit fileFilter: function (req, file, cb) { if (file.mimetype.startsWith('image/')) { cb(null, true); } else { cb(new Error('Only image files are allowed!'), false); } } }); // Middleware to check if user is admin const isAdmin = async (req, res, next) => { try { const [userResult] = await connection.promise().query( "SELECT role FROM users WHERE id = ?", [req.user.id] ); if (userResult.length === 0 || userResult[0].role !== 'admin') { return res.status(403).json({ message: "Access denied. Admin only." }); } next(); } catch (error) { console.error("Admin check error:", error); res.status(500).json({ message: "Error checking admin status" }); } }; // Get all accommodations (admin) router.get("/", authenticateToken, isAdmin, async (req, res) => { try { const [accommodations] = await connection.promise().query( SELECT * FROM accommodations ORDER BY created_at DESC ); res.status(200).json(accommodations); } catch (error) { console.error("Error fetching accommodations:", error); res.status(500).json({ message: "Failed to fetch accommodations", error: error.message }); } }); // Get accommodation by ID (admin) router.get("/:id", authenticateToken, isAdmin, async (req, res) => { try { const { id } = req.params; const [accommodation] = await connection.promise().query( "SELECT * FROM accommodations WHERE id = ?", [id] ); if (accommodation.length === 0) { return res.status(404).json({ message: "Accommodation not found" }); } res.status(200).json(accommodation[0]); } catch (error) { console.error("Error fetching accommodation:", error); res.status(500).json({ message: "Failed to fetch accommodation", error: error.message }); } }); // Create new accommodation (admin) // router.post( "/", authenticateToken, isAdmin, upload.single("image"), async (req, res) => { try { const { name, location, description, price_range, rating, amenities, phone_number, website, email, latitude, longitude, category, } = req.body; if (!name || !location || !price_range) { return res .status(400) .json({ message: "Name, location, and price range are required" }); } // Build images JSON array (even if only one) const imagePath = req.file ? /uploads/${req.file.filename} : null; const imagesJson = JSON.stringify(imagePath ? [imagePath] : []); // Amenities must be valid JSON too (array of strings) let amenitiesArr = []; if (amenities) { try { amenitiesArr = Array.isArray(amenities) ? amenities : JSON.parse(amenities); // supports form-data string } catch { // fallback if comma-separated text was sent amenitiesArr = String(amenities) .split(",") .map((s) => s.trim()) .filter(Boolean); } } const amenitiesJson = JSON.stringify(amenitiesArr); // Coerce numerics const ratingNum = rating === undefined || rating === null || rating === "" ? 0 : Number(rating); const latNum = latitude ? Number(latitude) : null; const lngNum = longitude ? Number(longitude) : null; const [result] = await connection .promise() .query( INSERT INTO accommodations (name, description, category, location, latitude, longitude, phone_number, email, website, price_range, amenities, images, rating, review_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW()) , [ name, description || null, category || null, location, latNum, lngNum, phone_number || null, email || null, website || null, price_range, amenitiesJson, imagesJson, // <-- JSON array ratingNum, 0, // review_count default ] ); res .status(201) .json({ message: "Accommodation created successfully", id: result.insertId }); } catch (error) { console.error("Error creating accommodation:", error); res .status(500) .json({ message: "Failed to create accommodation", error: error.message }); } } ); // Update accommodation (admin) router.put("/:id", authenticateToken, isAdmin, upload.single('image'), async (req, res) => { try { const { id } = req.params; const { name, location, description, price_range, rating, amenities, contact_info, website, latitude, longitude } = req.body; // Check if accommodation exists const [existing] = await connection.promise().query( "SELECT * FROM accommodations WHERE id = ?", [id] ); if (existing.length === 0) { return res.status(404).json({ message: "Accommodation not found" }); } const image_url = req.file ? /uploads/${req.file.filename} : existing[0].image_url; const amenitiesArray = amenities ? JSON.parse(amenities) : []; await connection.promise().query( UPDATE accommodations SET name = ?, location = ?, description = ?, price_range = ?, rating = ?, amenities = ?, contact_info = ?, website = ?, latitude = ?, longitude = ?, image_url = ?, updated_at = NOW() WHERE id = ?, [ name, location, description, price_range, rating || 0, JSON.stringify(amenitiesArray), contact_info, website, latitude, longitude, image_url, id ] ); res.status(200).json({ message: "Accommodation updated successfully" }); } catch (error) { console.error("Error updating accommodation:", error); res.status(500).json({ message: "Failed to update accommodation", error: error.message }); } }); // Delete accommodation (admin) router.delete("/:id", authenticateToken, isAdmin, async (req, res) => { try { const { id } = req.params; // Check if accommodation exists const [existing] = await connection.promise().query( "SELECT * FROM accommodations WHERE id = ?", [id] ); if (existing.length === 0) { return res.status(404).json({ message: "Accommodation not found" }); } // Check if accommodation is being used in any packages const [usageCheck] = await connection.promise().query( "SELECT COUNT(*) as count FROM package_accommodations WHERE accommodation_id = ?", [id] ); if (usageCheck[0].count > 0) { return res.status(400).json({ message: "Cannot delete accommodation as it is being used in tour packages" }); } await connection.promise().query( "DELETE FROM accommodations WHERE id = ?", [id] ); res.status(200).json({ message: "Accommodation deleted successfully" }); } catch (error) { console.error("Error deleting accommodation:", error); res.status(500).json({ message: "Failed to delete accommodation", error: error.message }); } }); module.exports = router;

const express = require("express");
const router = express.Router();
const connection = require("../db");
const { authenticateToken } = require("../middlewares/auth");
const nodemailer = require("nodemailer");

// Email configuration
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// // Create a new tour package booking
// router.post("/tour-packages", authenticateToken, async (req, res) => {
//   try {
//     const {
//       user_id,
//       package_name,
//       destination_country,
//       destination_city,
//       attraction_type,
//       travel_dates,
//       duration,
//       activities,
//       accommodation_id,
//       transportation_type,
//       room_type,
//       num_nights,
//       restaurant_ids,
//       total_cost,
//       payment_method,
//     } = req.body;

//     // Validate required fields
//     if (
//       !user_id ||
//       !package_name ||
//       !destination_city ||
//       !travel_dates ||
//       !duration
//     ) {
//       return res.status(400).json({ message: "Missing required fields" });
//     }

//     // Start transaction
//     // const conn = await connection.promise().getConnection();
//     // await conn.beginTransaction();

//     try {
//       // Create tour package
//       const [packageResult] = await connection.promise().query(
//         `INSERT INTO tour_packages (
//           user_id, package_name, destination_country, destination_city,
//           attraction_type, start_date, end_date, duration, total_cost,
//           status, created_at
//         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
//         [
//           user_id,
//           package_name,
//           destination_country || "Sri Lanka",
//           destination_city,
//           attraction_type,
//           travel_dates.start_date,
//           travel_dates.end_date,
//           duration,
//           total_cost,
//         ]
//       );

//       const packageId = packageResult.insertId;

//       // Save activities for each day
//       if (activities && activities.length > 0) {
//         for (const activity of activities) {
//           await connection.promise().query(
//             `INSERT INTO package_activities (
//               package_id, day_number, activity_description, location, time_slot
//             ) VALUES (?, ?, ?, ?, ?)`,
//             [
//               packageId,
//               activity.day,
//               activity.description,
//               activity.location,
//               activity.time,
//             ]
//           );
//         }
//       }

//       // Save accommodation details
//       if (accommodation_id) {
//         await connection.promise().query(
//           `INSERT INTO package_accommodations (
//             package_id, accommodation_id, room_type, num_nights, check_in, check_out
//           ) VALUES (?, ?, ?, ?, ?, ?)`,
//           [
//             packageId,
//             accommodation_id,
//             room_type,
//             num_nights,
//             travel_dates.start_date,
//             travel_dates.end_date,
//           ]
//         );
//       }

//       // Save transportation details
//       if (transportation_type) {
//         await connection.promise().query(
//           `INSERT INTO package_transportation (
//             package_id, transportation_type, pickup_location, drop_location, pickup_time
//           ) VALUES (?, ?, ?, ?, ?)`,
//           [
//             packageId,
//             transportation_type,
//             destination_city,
//             destination_city,
//             travel_dates.start_date,
//           ]
//         );
//       }

//       // Save restaurant selections
//       if (restaurant_ids && restaurant_ids.length > 0) {
//         for (const restaurantId of restaurant_ids) {
//           await connection
//             .promise()
//             .query(
//               `INSERT INTO package_restaurants (package_id, restaurant_id) VALUES (?, ?)`,
//               [packageId, restaurantId]
//             );
//         }
//       }

//       // Create payment record
//       const [paymentResult] = await connection.promise().query(
//         `INSERT INTO package_payments (
//           package_id, amount, payment_method, status, created_at
//         ) VALUES (?, ?, ?, 'pending', NOW())`,
//         [packageId, total_cost, payment_method]
//       );

//       await conn.commit();

//       // Send confirmation email
//       try {
//         const [userResult] = await connection
//           .promise()
//           .query("SELECT email, full_name FROM users WHERE id = ?", [user_id]);

//         if (userResult.length > 0) {
//           const user = userResult[0];
//           await sendBookingConfirmationEmail(
//             user.email,
//             user.full_name,
//             package_name,
//             total_cost
//           );
//         }
//       } catch (emailError) {
//         console.error("Email sending failed:", emailError);
//       }

//       res.status(201).json({
//         message: "Tour package created successfully",
//         package_id: packageId,
//         payment_id: paymentResult.insertId,
//       });
//     } catch (error) {
//       // await conn.rollback();
//       throw error;
//     }
//   } catch (error) {
//     console.error("Error creating tour package:", error);
//     res.status(500).json({
//       message: "Failed to create tour package",
//       error: error.message,
//     });
//   }
// });

router.post("/tour-packages", authenticateToken, async (req, res) => {
  try {
    const {
      user_id,
      package_name,
      destination_country,
      destination_city,
      attraction_type,
      travel_dates,
      duration,
      activities,
      accommodation_id,
      transportation_type,
      room_type,
      num_nights,
      restaurant_ids,
      total_cost,
      payment_method,
    } = req.body;

    // Strong validation
    if (
      !user_id ||
      !package_name ||
      !destination_city ||
      !travel_dates ||
      !travel_dates.start_date ||
      !travel_dates.end_date ||
      !duration
    ) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const conn = connection.promise(); // single connection, promise API
    await conn.beginTransaction();

    try {
      // (A) Validate foreign keys up-front

      // Validate accommodation_id (if provided)
      if (accommodation_id) {
        const [accRows] = await conn.query(
          "SELECT id FROM accommodations WHERE id = ?",
          [accommodation_id]
        );
        if (accRows.length === 0) {
          throw new Error(`Invalid accommodation_id: ${accommodation_id}`);
        }
      }

      // Validate restaurant_ids (if provided)
      let validRestaurantIds = [];
      if (Array.isArray(restaurant_ids) && restaurant_ids.length > 0) {
        // Ensure they are unique and not empty
        const uniqueIds = [...new Set(restaurant_ids)].filter(
          (x) => x !== null && x !== undefined
        );
        if (uniqueIds.length > 0) {
          const placeholders = uniqueIds.map(() => "?").join(",");
          const [rows] = await conn.query(
            `SELECT id FROM restaurants WHERE id IN (${placeholders})`,
            uniqueIds
          );
          validRestaurantIds = rows.map((r) => r.id);

          const missing = uniqueIds.filter(
            (id) => !validRestaurantIds.includes(id)
          );
          if (missing.length > 0) {
            // Fail fast with clear info
            await conn.rollback();
            return res.status(400).json({
              message: "Invalid restaurant_id(s)",
              missing_ids: missing,
            });
          }
        }
      }

      // (B) Create tour package
      const [packageResult] = await conn.query(
        `INSERT INTO tour_packages (
          user_id, package_name, destination_country, destination_city, 
          attraction_type, start_date, end_date, duration, total_cost, 
          status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
        [
          user_id,
          package_name,
          destination_country || "Sri Lanka",
          destination_city,
          attraction_type,
          travel_dates.start_date,
          travel_dates.end_date,
          duration,
          total_cost || 0,
        ]
      );
      const packageId = packageResult.insertId;

      // (C) Activities (optional)
      if (Array.isArray(activities) && activities.length > 0) {
        for (const a of activities) {
          await conn.query(
            `INSERT INTO package_activities (
              package_id, day_number, activity_description, location, time_slot
            ) VALUES (?, ?, ?, ?, ?)`,
            [
              packageId,
              a.day ?? null,
              a.description ?? null,
              a.location ?? null,
              a.time ?? null,
            ]
          );
        }
      }

      // (D) Accommodation (optional)
      if (accommodation_id) {
        await conn.query(
          `INSERT INTO package_accommodations (
            package_id, accommodation_id, room_type, num_nights, check_in, check_out
          ) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            packageId,
            accommodation_id,
            room_type ?? null,
            num_nights ?? null,
            travel_dates.start_date,
            travel_dates.end_date,
          ]
        );
      }

      // (E) Transportation (optional)
      if (transportation_type) {
        await conn.query(
          `INSERT INTO package_transportation (
            package_id, transportation_type, pickup_location, drop_location, pickup_time
          ) VALUES (?, ?, ?, ?, ?)`,
          [
            packageId,
            transportation_type,
            destination_city,
            destination_city,
            travel_dates.start_date,
          ]
        );
      }

      // (F) Restaurants (optional) — now safe because we validated IDs
      if (validRestaurantIds.length > 0) {
        for (const rid of validRestaurantIds) {
          await conn.query(
            `INSERT INTO package_restaurants (package_id, restaurant_id) VALUES (?, ?)`,
            [packageId, rid]
          );
        }
      }

      // (G) Payment
      const [paymentResult] = await conn.query(
        `INSERT INTO package_payments (
          package_id, amount, payment_method, status, created_at
        ) VALUES (?, ?, ?, 'pending', NOW())`,
        [packageId, total_cost || 0, payment_method || "Unspecified"]
      );

      await conn.commit();

      // (H) Best-effort email (outside transaction)
      try {
        const [userRows] = await conn.query(
          "SELECT email, full_name FROM users WHERE id = ?",
          [user_id]
        );
        if (userRows.length > 0) {
          const user = userRows[0];
          await sendBookingConfirmationEmail(
            user.email,
            user.full_name,
            package_name,
            total_cost || 0
          );
        }
      } catch (emailError) {
        console.error("Email sending failed:", emailError);
      }

      return res.status(201).json({
        message: "Tour package created successfully",
        package_id: packageId,
        payment_id: paymentResult.insertId,
      });
    } catch (innerErr) {
      try {
        await conn.rollback();
      } catch (_) {}
      throw innerErr;
    }
  } catch (error) {
    console.error("Error creating tour package:", error);
    res.status(500).json({
      message: "Failed to create tour package",
      error: error.message,
    });
  }
});

// Get user's tour packages
router.get("/tour-packages/:userId", authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const { status } = req.query;

    let whereClause = "WHERE tp.user_id = ?";
    const params = [userId];

    if (status) {
      whereClause += " AND tp.status = ?";
      params.push(status);
    }

    const [packages] = await connection.promise().query(
      `SELECT tp.*, 
              COUNT(pa.id) as activity_count,
              COUNT(pac.id) as accommodation_count,
              COUNT(pt.id) as transportation_count,
              COUNT(pr.id) as restaurant_count
       FROM tour_packages tp
       LEFT JOIN package_activities pa ON tp.id = pa.package_id
       LEFT JOIN package_accommodations pac ON tp.id = pac.package_id
       LEFT JOIN package_transportation pt ON tp.id = pt.package_id
       LEFT JOIN package_restaurants pr ON tp.id = pr.package_id
       ${whereClause}
       GROUP BY tp.id
       ORDER BY tp.created_at DESC`,
      params
    );

    // Get detailed information for each package
    const packagesWithDetails = await Promise.all(
      packages.map(async (pkg) => {
        const [activities] = await connection
          .promise()
          .query(
            "SELECT * FROM package_activities WHERE package_id = ? ORDER BY day_number, time_slot",
            [pkg.id]
          );

        const [accommodations] = await connection.promise().query(
          `SELECT pac.*, a.name, a.location, a.rating 
           FROM package_accommodations pac
           JOIN accommodations a ON pac.accommodation_id = a.id
           WHERE pac.package_id = ?`,
          [pkg.id]
        );

        const [transportation] = await connection
          .promise()
          .query("SELECT * FROM package_transportation WHERE package_id = ?", [
            pkg.id,
          ]);

        const [restaurants] = await connection.promise().query(
          `SELECT pr.*, r.name, r.cuisine_type, r.rating 
           FROM package_restaurants pr
           JOIN restaurants r ON pr.restaurant_id = r.id
           WHERE pr.package_id = ?`,
          [pkg.id]
        );

        const [payment] = await connection
          .promise()
          .query(
            "SELECT * FROM package_payments WHERE package_id = ? ORDER BY created_at DESC LIMIT 1",
            [pkg.id]
          );

        return {
          ...pkg,
          activities,
          accommodations,
          transportation,
          restaurants,
          payment,
        };
      })
    );

    res.status(200).json(packagesWithDetails);
  } catch (error) {
    console.error("Error fetching tour packages:", error);
    res.status(500).json({
      message: "Failed to fetch tour packages",
      error: error.message,
    });
  }
});

// Update tour package
router.put("/tour-packages/:packageId", authenticateToken, async (req, res) => {
  try {
    const { packageId } = req.params;
    const { user_id, ...updateData } = req.body;

    // Check if package exists and belongs to user
    const [existingPackage] = await connection
      .promise()
      .query("SELECT * FROM tour_packages WHERE id = ? AND user_id = ?", [
        packageId,
        user_id,
      ]);

    if (existingPackage.length === 0) {
      return res
        .status(404)
        .json({ message: "Package not found or unauthorized" });
    }

    // Update package
    const allowedFields = [
      "package_name",
      "destination_city",
      "attraction_type",
      "start_date",
      "end_date",
      "duration",
      "total_cost",
      "status",
    ];

    const updateFields = [];
    const updateValues = [];

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        updateFields.push(`${field} = ?`);
        updateValues.push(updateData[field]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    updateValues.push(packageId);

    await connection
      .promise()
      .query(
        `UPDATE tour_packages SET ${updateFields.join(
          ", "
        )}, updated_at = NOW() WHERE id = ?`,
        updateValues
      );

    res.status(200).json({ message: "Tour package updated successfully" });
  } catch (error) {
    console.error("Error updating tour package:", error);
    res.status(500).json({
      message: "Failed to update tour package",
      error: error.message,
    });
  }
});

// Confirm payment for tour package
router.post(
  "/tour-packages/:packageId/confirm-payment",
  authenticateToken,
  async (req, res) => {
    try {
      const { packageId } = req.params;
      const { user_id, payment_method, payment_details } = req.body;

      // Check if package exists and belongs to user
      const [existingPackage] = await connection
        .promise()
        .query("SELECT * FROM tour_packages WHERE id = ? AND user_id = ?", [
          packageId,
          user_id,
        ]);

      if (existingPackage.length === 0) {
        return res
          .status(404)
          .json({ message: "Package not found or unauthorized" });
      }

      const package = existingPackage[0];

      // Update payment status
      await connection.promise().query(
        `UPDATE package_payments SET 
        status = 'confirmed', 
        payment_method = ?, 
        payment_details = ?,
        confirmed_at = NOW()
       WHERE package_id = ?`,
        [payment_method, JSON.stringify(payment_details), packageId]
      );

      // Update package status
      await connection
        .promise()
        .query(
          "UPDATE tour_packages SET status = 'confirmed', updated_at = NOW() WHERE id = ?",
          [packageId]
        );

      // Send confirmation email
      try {
        const [userResult] = await connection
          .promise()
          .query("SELECT email, full_name FROM users WHERE id = ?", [user_id]);

        if (userResult.length > 0) {
          const user = userResult[0];
          await sendPaymentConfirmationEmail(
            user.email,
            user.full_name,
            package.package_name,
            package.total_cost
          );
        }
      } catch (emailError) {
        console.error("Email sending failed:", emailError);
      }

      res.status(200).json({ message: "Payment confirmed successfully" });
    } catch (error) {
      console.error("Error confirming payment:", error);
      res.status(500).json({
        message: "Failed to confirm payment",
        error: error.message,
      });
    }
  }
);

// Get available accommodations for booking
router.get("/accommodations", async (req, res) => {
  try {
    const { location, price_range, room_type, check_in, check_out, guests } =
      req.query;

    let whereClause = "WHERE 1=1";
    const params = [];

    if (location) {
      whereClause += " AND location LIKE ?";
      params.push(`%${location}%`);
    }

    if (price_range) {
      whereClause += " AND price_range = ?";
      params.push(price_range);
    }

    if (room_type) {
      whereClause += " AND amenities LIKE ?";
      params.push(`%${room_type}%`);
    }

    const [accommodations] = await connection
      .promise()
      .query(
        `SELECT * FROM accommodations ${whereClause} ORDER BY rating DESC, review_count DESC`,
        params
      );

    res.status(200).json(accommodations);
  } catch (error) {
    console.error("Error fetching accommodations:", error);
    res.status(500).json({
      message: "Failed to fetch accommodations",
      error: error.message,
    });
  }
});

// Get available restaurants for booking
router.get("/restaurants", async (req, res) => {
  try {
    const { location, cuisine_type, price_range } = req.query;

    let whereClause = "WHERE 1=1";
    const params = [];

    if (location) {
      whereClause += " AND location LIKE ?";
      params.push(`%${location}%`);
    }

    if (cuisine_type) {
      whereClause += " AND cuisine_type = ?";
      params.push(cuisine_type);
    }

    if (price_range) {
      whereClause += " AND price_range = ?";
      params.push(price_range);
    }

    const [restaurants] = await connection
      .promise()
      .query(
        `SELECT * FROM restaurants ${whereClause} ORDER BY rating DESC, review_count DESC`,
        params
      );

    res.status(200).json(restaurants);
  } catch (error) {
    console.error("Error fetching restaurants:", error);
    res.status(500).json({
      message: "Failed to fetch restaurants",
      error: error.message,
    });
  }
});

// Get transportation options
router.get("/transportation", async (req, res) => {
  try {
    const { from_location, to_location, travel_date } = req.query;

    // This would typically integrate with external transportation APIs
    // For now, returning mock data
    const transportationOptions = [
      {
        id: 1,
        type: "Bus",
        provider: "Sri Lanka Transport Board",
        departure_time: "08:00",
        arrival_time: "12:00",
        price: 500,
        duration: "4 hours",
      },
      {
        id: 2,
        type: "Train",
        provider: "Sri Lanka Railways",
        departure_time: "09:30",
        arrival_time: "13:30",
        price: 800,
        duration: "4 hours",
      },
      {
        id: 3,
        type: "Private Car",
        provider: "Local Taxi Service",
        departure_time: "Flexible",
        arrival_time: "Flexible",
        price: 2500,
        duration: "3.5 hours",
      },
    ];

    res.status(200).json(transportationOptions);
  } catch (error) {
    console.error("Error fetching transportation:", error);
    res.status(500).json({
      message: "Failed to fetch transportation",
      error: error.message,
    });
  }
});

// Helper function to send booking confirmation email
async function sendBookingConfirmationEmail(
  email,
  fullName,
  packageName,
  totalCost
) {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: `Booking Confirmation - ${packageName}`,
    html: `
      <h2>Booking Confirmation</h2>
      <p>Dear ${fullName},</p>
      <p>Your tour package "${packageName}" has been successfully created!</p>
      <p><strong>Total Cost:</strong> LKR ${totalCost}</p>
      <p>Please complete your payment to confirm your booking.</p>
      <p>Thank you for choosing our travel services!</p>
    `,
  };

  await transporter.sendMail(mailOptions);
}

// Helper function to send payment confirmation email
async function sendPaymentConfirmationEmail(
  email,
  fullName,
  packageName,
  totalCost
) {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: `Payment Confirmed - ${packageName}`,
    html: `
      <h2>Payment Confirmed!</h2>
      <p>Dear ${fullName},</p>
      <p>Your payment for "${packageName}" has been confirmed!</p>
      <p><strong>Amount Paid:</strong> LKR ${totalCost}</p>
      <p>Your tour package is now confirmed and ready.</p>
      <p>We'll send you detailed itinerary and travel information soon.</p>
      <p>Thank you for choosing our travel services!</p>
    `,
  };

  await transporter.sendMail(mailOptions);
}

module.exports = router;
