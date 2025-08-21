const express = require("express");
const router = express.Router();
const connection = require("../db");
const { authenticateToken } = require("../middlewares/auth");

// Get notifications for current user
// router.get('/', authenticateToken, async (req, res) => {
//   try {
//     const userId = req.user.id;
//     const [rows] = await connection.promise().query(
//       `SELECT * FROM notifications
//        WHERE user_id = ?
//        ORDER BY created_at DESC LIMIT 100`,
//       [userId]
//     );
//     res.status(200).json(rows);
//   } catch (error) {
//     console.error('Error fetching notifications:', error);
//     res.status(500).json({ message: 'Failed to fetch notifications', error: error.message });
//   }
// });

router.get("/", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await connection.promise().query(
      `
      SELECT 
        n.*,
        CASE WHEN nr.id IS NULL THEN 0 ELSE 1 END AS is_read
      FROM notifications n
      LEFT JOIN notifications nr
        ON nr.id = n.id
       AND nr.user_id = ?
      WHERE (n.user_id = ? OR n.user_id IS NULL)
      ORDER BY n.created_at DESC
      LIMIT 200
      `,
      [userId, userId]
    );

    res.status(200).json(rows);
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch notifications", error: error.message });
  }
});

// Mark notification as read
router.put("/:id/read", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await connection
      .promise()
      .query(
        "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
        [id, req.user.id]
      );
    res.status(200).json({ message: "Notification marked as read" });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res
      .status(500)
      .json({ message: "Failed to update notification", error: error.message });
  }
});

// Create notification (admin only)
router.post("/", authenticateToken, async (req, res) => {
  try {
    const { title, message, type, user_id, data } = req.body;

    if (!title || !message || !type) {
      return res
        .status(400)
        .json({ message: "Title, message, and type are required" });
    }

    // Only admins can create notifications
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const [result] = await connection.promise().query(
      `INSERT INTO notifications (user_id, title, message, type, data) 
       VALUES (?, ?, ?, ?, ?)`,
      [
        user_id || null,
        title,
        message,
        type,
        data ? JSON.stringify(data) : null,
      ]
    );

    res.status(201).json({
      message: "Notification created successfully",
      notification_id: result.insertId,
    });
  } catch (error) {
    console.error("Error creating notification:", error);
    res
      .status(500)
      .json({ message: "Failed to create notification", error: error.message });
  }
});

module.exports = router;
