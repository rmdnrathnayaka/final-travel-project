// routes/auth.js
const express = require("express");
const router = express.Router();
const fs = require("fs");
const multer = require("multer");
const connection = require("../db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const path = require("path");

const {
  authenticateToken,
  requireAdmin,
  logUserActivity,
} = require("../middlewares/auth");

// Multer storage
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Register new user (with role selection)
// router.post("/register", async (req, res) => {
//   try {
//     const { username, email, password, full_name, phone_number, role = 'user' } = req.body;

//     if (!username || !email || !password) {
//       return res.status(400).json({ message: "Username, email, and password are required" });
//     }

//     if (password.length < 6) {
//       return res.status(400).json({ message: "Password must be at least 6 characters long" });
//     }

//     // Validate role
//     if (role && !['user', 'admin'].includes(role)) {
//       return res.status(400).json({ message: "Invalid role. Must be 'user' or 'admin'" });
//     }

//     const [existingUsers] = await connection
//       .promise()
//       .query("SELECT id FROM users WHERE email = ? OR username = ?", [email, username]);

//     if (existingUsers.length > 0) {
//       return res.status(400).json({ message: "User with this email or username already exists" });
//     }

//     const hashedPassword = await bcrypt.hash(password, 12);

//     const [result] = await connection.query(
//       `INSERT INTO users (username, email, password, full_name, phone_number, role, preferences)
//        VALUES (?, ?, ?, ?, ?, ?, ?)`,
//       [username, email, hashedPassword, full_name || null, phone_number || null, role, JSON.stringify({})]
//     );

//     const token = jwt.sign(
//       { userId: result.insertId, email },
//       process.env.JWT_SECRET || "your_jwt_secret",
//       { expiresIn: "7d" }
//     );

//     const [newUser] = await connection
//       .query(
//         "SELECT id, username, email, full_name, phone_number, profile_image, preferences, role, created_at FROM users WHERE id = ?",
//         [result.insertId]
//       );

//     res.status(201).json({
//       message: "User registered successfully",
//       token,
//       user: { ...newUser[0], is_admin: newUser[0].role === 'admin' }
//     });
//   } catch (error) {
//     console.error("Registration error:", error);
//     res.status(500).json({ message: "Internal server error", error: error.message });
//   }
// });

// router.post("/register", async (req, res) => {
//   try {
//     const {
//       username,
//       email,
//       password,
//       full_name,
//       phone_number,
//       role = "user",
//     } = req.body;

//     if (!username || !email || !password) {
//       return res
//         .status(400)
//         .json({ message: "Username, email, and password are required" });
//     }
//     if (password.length < 6) {
//       return res
//         .status(400)
//         .json({ message: "Password must be at least 6 characters long" });
//     }
//     if (role && !["user", "admin"].includes(role)) {
//       return res
//         .status(400)
//         .json({ message: "Invalid role. Must be 'user' or 'admin'" });
//     }

//     const [existingUsers] = await connection.query(
//       "SELECT id FROM users WHERE email = ? OR username = ?",
//       [email, username]
//     );
//     if (existingUsers.length > 0) {
//       return res
//         .status(400)
//         .json({ message: "User with this email or username already exists" });
//     }

//     const hashedPassword = await bcrypt.hash(password, 12);

//     const [result] = await conn.query(
//       `INSERT INTO users (username, email, password, full_name, phone_number, role, preferences)
//        VALUES (?, ?, ?, ?, ?, ?, ?)`,
//       [
//         username,
//         email,
//         hashedPassword,
//         full_name || null,
//         phone_number || null,
//         role,
//         JSON.stringify({}),
//       ]
//     );

//     const token = jwt.sign(
//       { userId: result.insertId, email },
//       process.env.JWT_SECRET || "your_jwt_secret",
//       { expiresIn: "7d" }
//     );

//     const [newUserRows] = await conn.query(
//       "SELECT id, username, email, full_name, phone_number, profile_image, preferences, role, created_at FROM users WHERE id = ?",
//       [result.insertId]
//     );

//     const newUser = newUserRows[0];
//     return res.status(201).json({
//       message: "User registered successfully",
//       token,
//       user: { ...newUser, is_admin: newUser.role === "admin" },
//     });
//   } catch (error) {
//     console.error("Registration error:", error);
//     res
//       .status(500)
//       .json({ message: "Internal server error", error: error.message });
//   }
// });

router.post("/register", async (req, res) => {
  try {
    const {
      username,
      email,
      password,
      full_name,
      phone_number,
      role = "user",
    } = req.body;

    if (!username || !email || !password) {
      return res
        .status(400)
        .json({ message: "Username, email, and password are required" });
    }

    if (!email.toLowerCase().endsWith("@gmail.com")) {
      return res
        .status(400)
        .json({ message: "Only Gmail addresses are allowed for registration" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters long" });
    }

    if (role && !["user", "admin"].includes(role)) {
      return res
        .status(400)
        .json({ message: "Invalid role. Must be 'user' or 'admin'" });
    }

    // ✅ check existing
    const [existingUsers] = await connection
      .promise()
      .query("SELECT id FROM users WHERE email = ? OR username = ?", [
        email,
        username,
      ]);

    if (existingUsers.length > 0) {
      return res
        .status(400)
        .json({ message: "User with this email or username already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const [result] = await connection.promise().query(
      `INSERT INTO users (username, email, password, full_name, phone_number, role, preferences) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        username,
        email.toLowerCase(),
        hashedPassword,
        full_name || null,
        phone_number || null,
        role,
        JSON.stringify({}),
      ]
    );

    const token = jwt.sign(
      { userId: result.insertId, email },
      process.env.JWT_SECRET || "your_jwt_secret",
      { expiresIn: "7d" }
    );

    const [newUserRows] = await connection
      .promise()
      .query(
        "SELECT id, username, email, full_name, phone_number, profile_image, preferences, role, created_at FROM users WHERE id = ?",
        [result.insertId]
      );

    const newUser = newUserRows[0];
    return res.status(201).json({
      message: "User registered successfully",
      token,
      user: { ...newUser, is_admin: newUser.role === "admin" },
    });
  } catch (error) {
    console.error("Registration error:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
});

// Login user (admin and user)
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const [users] = await connection
      .promise()
      .query("SELECT * FROM users WHERE email = ?", [email]);
    if (users.length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const user = users[0];

    // Check if account is active
    if (!user.is_active) {
      return res.status(401).json({ message: "Account is deactivated" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || "your_jwt_secret",
      { expiresIn: "7d" }
    );

    await connection
      .promise()
      .query("UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = ?", [
        user.id,
      ]);

    const { password: _, ...userData } = user;

    res.status(200).json({
      message: "Login successful",
      token,
      user: { ...userData, is_admin: userData.role === "admin" },
    });
  } catch (error) {
    console.error("Login error:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
});

// Get current user profile
router.get(
  "/profile",
  authenticateToken,
  logUserActivity("profile_view"),
  async (req, res) => {
    try {
      const [users] = await connection
        .promise()
        .query(
          "SELECT id, username, email, full_name, phone_number, profile_image, preferences, role, created_at, updated_at FROM users WHERE id = ?",
          [req.user.id]
        );

      if (users.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }

      const user = users[0];
      res.status(200).json({
        user: { ...user, is_admin: user.role === "admin" },
      });
    } catch (error) {
      console.error("Profile fetch error:", error);
      res
        .status(500)
        .json({ message: "Internal server error", error: error.message });
    }
  }
);

// Update user profile
// router.put(
//   "/profile",
//   authenticateToken,
//   logUserActivity("profile_update"),
//   async (req, res) => {
//     try {
//       const { full_name, phone_number, profile_image, preferences } = req.body;

//       await connection.query(
//         `UPDATE users SET
//         full_name = ?, phone_number = ?, profile_image = ?,
//         preferences = ?, updated_at = CURRENT_TIMESTAMP
//         WHERE id = ?`,
//         [
//           full_name || null,
//           phone_number || null,
//           profile_image || null,
//           preferences ? JSON.stringify(preferences) : null,
//           req.user.id,
//         ]
//       );

//       res.status(200).json({ message: "Profile updated successfully" });
//     } catch (error) {
//       console.error("Profile update error:", error);
//       res
//         .status(500)
//         .json({ message: "Internal server error", error: error.message });
//     }
//   }
// );
router.put(
  "/profile",
  authenticateToken,
  logUserActivity("profile_update"),
  upload.single("profile_image"), // allow optional file
  async (req, res) => {
    try {
      const { full_name, phone_number, preferences } = req.body;

      let profileImagePath = null;
      if (req.file) {
        profileImagePath = `/uploads/${req.file.filename}`;
      }

      await connection.promise().query(
        `UPDATE users SET 
           full_name = ?, 
           phone_number = ?, 
           profile_image = COALESCE(?, profile_image),
           preferences = ?, 
           updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          full_name || null,
          phone_number || null,
          profileImagePath,
          preferences ? JSON.stringify(preferences) : null,
          req.user.id,
        ]
      );

      res.status(200).json({
        message: "Profile updated successfully",
        profile_image: profileImagePath,
      });
    } catch (error) {
      console.error("Profile update error:", error);
      res
        .status(500)
        .json({ message: "Internal server error", error: error.message });
    }
  }
);

// Change password
router.put(
  "/change-password",
  authenticateToken,
  logUserActivity("password_change"),
  async (req, res) => {
    try {
      const { current_password, new_password } = req.body;

      if (!current_password || !new_password) {
        return res
          .status(400)
          .json({ message: "Current password and new password are required" });
      }

      if (new_password.length < 6) {
        return res
          .status(400)
          .json({ message: "New password must be at least 6 characters long" });
      }

      const [users] = await connection
        .promise()
        .query("SELECT password FROM users WHERE id = ?", [req.user.id]);

      if (users.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }

      const isCurrentPasswordValid = await bcrypt.compare(
        current_password,
        users[0].password
      );
      if (!isCurrentPasswordValid) {
        return res
          .status(400)
          .json({ message: "Current password is incorrect" });
      }

      const hashedNewPassword = await bcrypt.hash(new_password, 12);

      await connection
        .promise()
        .query(
          "UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
          [hashedNewPassword, req.user.id]
        );

      res.status(200).json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Password change error:", error);
      res
        .status(500)
        .json({ message: "Internal server error", error: error.message });
    }
  }
);

// Logout (client-side token removal)
router.post(
  "/logout",
  authenticateToken,
  logUserActivity("logout"),
  async (req, res) => {
    try {
      // In a real application, you might want to blacklist the token
      // For now, we'll just return success
      res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
      console.error("Logout error:", error);
      res
        .status(500)
        .json({ message: "Internal server error", error: error.message });
    }
  }
);

// Verify token
router.get("/verify", authenticateToken, async (req, res) => {
  try {
    res.status(200).json({
      valid: true,
      user: { ...req.user, is_admin: req.user.role === "admin" },
    });
  } catch (error) {
    console.error("Token verification error:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
});

// Admin only: Get all users
router.get("/users", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = "WHERE 1=1";
    const params = [];

    if (role) {
      whereClause += " AND role = ?";
      params.push(role);
    }

    if (search) {
      whereClause +=
        " AND (username LIKE ? OR email LIKE ? OR full_name LIKE ?)";
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    params.push(parseInt(limit), offset);

    const [users] = await connection.promise().query(
      `SELECT id, username, email, full_name, phone_number, profile_image, role, is_active, created_at, updated_at 
        FROM users ${whereClause} 
        ORDER BY created_at DESC 
        LIMIT ? OFFSET ?`,
      params
    );

    // Get total count
    const [countResult] = await connection
      .promise()
      .query(
        `SELECT COUNT(*) as total FROM users ${whereClause}`,
        params.slice(0, -2)
      );

    res.status(200).json({
      users: users.map((user) => ({
        ...user,
        is_admin: user.role === "admin",
      })),
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(countResult[0].total / limit),
        total_users: countResult[0].total,
        has_next: offset + users.length < countResult[0].total,
      },
    });
  } catch (error) {
    console.error("Get users error:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
});

// Admin only: Update user role
router.put(
  "/users/:userId/role",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { userId } = req.params;
      const { role } = req.body;

      if (!role || !["user", "admin"].includes(role)) {
        return res
          .status(400)
          .json({ message: "Valid role required (user or admin)" });
      }

      const [result] = await connection
        .promise()
        .query(
          "UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
          [role, userId]
        );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "User not found" });
      }

      res.status(200).json({ message: "User role updated successfully" });
    } catch (error) {
      console.error("Update user role error:", error);
      res
        .status(500)
        .json({ message: "Internal server error", error: error.message });
    }
  }
);

// Admin only: Toggle user active status
router.put(
  "/users/:userId/status",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { userId } = req.params;
      const { is_active } = req.body;

      if (typeof is_active !== "boolean") {
        return res.status(400).json({ message: "is_active must be a boolean" });
      }

      const [result] = await connection
        .promise()
        .query(
          "UPDATE users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
          [is_active, userId]
        );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "User not found" });
      }

      res.status(200).json({ message: "User status updated successfully" });
    } catch (error) {
      console.error("Update user status error:", error);
      res
        .status(500)
        .json({ message: "Internal server error", error: error.message });
    }
  }
);

module.exports = router;
