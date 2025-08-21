const express = require("express");
const router = express.Router();
const connection = require("../db");
const multer = require("multer");
const { authenticateToken, requireAdmin } = require("../middlewares/auth");
const { emitGlobal } = require("../socket");

// Multer config for handling multipart/form-data
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Get featured events
router.get("/events/featured", async (req, res) => {
  try {
    const [events] = await connection.promise().query(
      `SELECT * FROM events 
       WHERE is_featured = 1 AND start_date >= CURDATE()
       ORDER BY start_date ASC
       LIMIT 10`
    );

    res.status(200).json(events);
  } catch (error) {
    console.error("Error fetching featured events:", error);
    res.status(500).json({
      message: "Failed to fetch featured events",
      error: error.message,
    });
  }
});

// Get upcoming events
router.get("/events/upcoming", async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const [events] = await connection.promise().query(
      `SELECT * FROM events 
       WHERE start_date >= CURDATE()
       ORDER BY start_date ASC
       LIMIT ?`,
      [parseInt(limit)]
    );

    res.status(200).json(events);
  } catch (error) {
    console.error("Error fetching upcoming events:", error);
    res.status(500).json({
      message: "Failed to fetch upcoming events",
      error: error.message,
    });
  }
});

// Get events by category
router.get("/events/category/:category", async (req, res) => {
  try {
    const { category } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [events] = await connection.promise().query(
      `SELECT * FROM events 
       WHERE category = ? AND start_date >= CURDATE()
       ORDER BY start_date ASC
       LIMIT ? OFFSET ?`,
      [category, parseInt(limit), offset]
    );

    // Get total count
    const [countResult] = await connection
      .promise()
      .query(
        "SELECT COUNT(*) as total FROM events WHERE category = ? AND start_date >= CURDATE()",
        [category]
      );

    res.status(200).json({
      events,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(countResult[0].total / limit),
        total_events: countResult[0].total,
        has_next: offset + events.length < countResult[0].total,
      },
    });
  } catch (error) {
    console.error("Error fetching events by category:", error);
    res.status(500).json({
      message: "Failed to fetch events by category",
      error: error.message,
    });
  }
});

// Search events
router.get("/events/search", async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    if (!q) {
      return res.status(400).json({ message: "Search query is required" });
    }

    const [events] = await connection.promise().query(
      `SELECT * FROM events 
       WHERE (title LIKE ? OR description LIKE ? OR location LIKE ? OR organizer LIKE ?)
       AND start_date >= CURDATE()
       ORDER BY start_date ASC
       LIMIT ? OFFSET ?`,
      [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, parseInt(limit), offset]
    );

    // Get total count
    const [countResult] = await connection.promise().query(
      `SELECT COUNT(*) as total FROM events 
       WHERE (title LIKE ? OR description LIKE ? OR location LIKE ? OR organizer LIKE ?)
       AND start_date >= CURDATE()`,
      [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`]
    );

    res.status(200).json({
      events,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(countResult[0].total / limit),
        total_events: countResult[0].total,
        has_next: offset + events.length < countResult[0].total,
      },
    });
  } catch (error) {
    console.error("Error searching events:", error);
    res
      .status(500)
      .json({ message: "Failed to search events", error: error.message });
  }
});

// Get all events with filtering
router.get("/events", async (req, res) => {
  try {
    const {
      category,
      location,
      start_date,
      end_date,
      is_featured,
      page = 1,
      limit = 20,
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

    if (start_date) {
      whereClause += " AND start_date >= ?";
      params.push(start_date);
    }

    if (end_date) {
      whereClause += " AND end_date <= ?";
      params.push(end_date);
    }

    if (is_featured !== undefined) {
      whereClause += " AND is_featured = ?";
      params.push(is_featured === "true" ? 1 : 0);
    }

    const offset = (page - 1) * limit;
    params.push(parseInt(limit), offset);

    const [events] = await connection.promise().query(
      `SELECT * FROM events ${whereClause} 
       ORDER BY start_date ASC, is_featured DESC
       LIMIT ? OFFSET ?`,
      params
    );

    // Get total count
    const [countResult] = await connection
      .promise()
      .query(
        `SELECT COUNT(*) as total FROM events ${whereClause}`,
        params.slice(0, -2)
      );

    res.status(200).json({
      events,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(countResult[0].total / limit),
        total_events: countResult[0].total,
        has_next: offset + events.length < countResult[0].total,
      },
    });
  } catch (error) {
    console.error("Error fetching events:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch events", error: error.message });
  }
});

// Get event by ID
router.get("/events/:eventId", async (req, res) => {
  try {
    const { eventId } = req.params;

    const [events] = await connection
      .promise()
      .query("SELECT * FROM events WHERE id = ?", [eventId]);

    if (events.length === 0) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.status(200).json(events[0]);
  } catch (error) {
    console.error("Error fetching event:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch event", error: error.message });
  }
});

// Create new event (admin only)
router.post(
  "/events",
  authenticateToken,
  requireAdmin,
  upload.single("image"),
  async (req, res) => {
    try {
      const {
        title,
        description,
        location,
        latitude,
        longitude,
        start_date,
        end_date,
        category,
        ticket_price,
        ticket_url,
        organizer,
        contact_phone,
        contact_email,
        is_featured,
      } = req.body;

      if (!title || !description || !location || !start_date || !category) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      let imageUrl = null;
      if (req.file) {
        const fs = require("fs");
        const path = require("path");
        const uploadDir = path.join(__dirname, "../uploads/events");
        if (!fs.existsSync(uploadDir))
          fs.mkdirSync(uploadDir, { recursive: true });
        const filename = `${Date.now()}_${req.file.originalname}`;
        const filepath = path.join(uploadDir, filename);
        fs.writeFileSync(filepath, req.file.buffer);
        imageUrl = `uploads/events/${filename}`;
      }

      const [result] = await connection.promise().query(
        `INSERT INTO events (title, description, location, latitude, longitude, start_date, end_date, category, image_url, ticket_price, ticket_url, organizer, contact_phone, contact_email, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          title,
          description,
          location,
          latitude,
          longitude,
          start_date,
          end_date,
          category,
          imageUrl,
          ticket_price,
          ticket_url,
          organizer,
          contact_phone,
          contact_email,
          is_featured === "true" ? 1 : 0,
        ]
      );

      const payload = { type: "event_created", id: result.insertId, title };
      emitGlobal("events:changed", payload);
      await connection
        .promise()
        .query(
          `INSERT INTO notifications (title, message, type, related_type, related_id) VALUES (?, ?, ?, ?, ?)`,
          [
            "New Event",
            `Admin added: ${title}`,
            "event",
            "event",
            result.insertId,
          ]
        );
      emitGlobal("notification:new", {
        title: "New Event",
        message: `Admin added: ${title}`,
      });

      res.status(201).json({
        message: "Event created successfully",
        event_id: result.insertId,
      });
    } catch (error) {
      console.error("Error creating event:", error);
      res
        .status(500)
        .json({ message: "Failed to create event", error: error.message });
    }
  }
);

// Update event (admin only)
router.put(
  "/events/:eventId",
  authenticateToken,
  requireAdmin,
  upload.single("image"),
  async (req, res) => {
    try {
      const { eventId } = req.params;
      const {
        title,
        description,
        location,
        latitude,
        longitude,
        start_date,
        end_date,
        category,
        ticket_price,
        ticket_url,
        organizer,
        contact_phone,
        contact_email,
        is_featured,
      } = req.body;

      const [existingEvent] = await connection
        .promise()
        .query("SELECT * FROM events WHERE id = ?", [eventId]);
      if (existingEvent.length === 0)
        return res.status(404).json({ message: "Event not found" });

      let imageUrl = existingEvent[0].image_url;
      if (req.file) {
        const fs = require("fs");
        const path = require("path");
        const uploadDir = path.join(__dirname, "../uploads/events");
        if (!fs.existsSync(uploadDir))
          fs.mkdirSync(uploadDir, { recursive: true });
        const filename = `${Date.now()}_${req.file.originalname}`;
        const filepath = path.join(uploadDir, filename);
        fs.writeFileSync(filepath, req.file.buffer);
        imageUrl = `uploads/events/${filename}`;
      }

      await connection
        .promise()
        .query(
          `UPDATE events SET title = ?, description = ?, location = ?, latitude = ?, longitude = ?, start_date = ?, end_date = ?, category = ?, image_url = ?, ticket_price = ?, ticket_url = ?, organizer = ?, contact_phone = ?, contact_email = ?, is_featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [
            title,
            description,
            location,
            latitude,
            longitude,
            start_date,
            end_date,
            category,
            imageUrl,
            ticket_price,
            ticket_url,
            organizer,
            contact_phone,
            contact_email,
            is_featured === "true" ? 1 : 0,
            eventId,
          ]
        );

      emitGlobal("events:changed", {
        type: "event_updated",
        id: Number(eventId),
        title,
      });
      await connection
        .promise()
        .query(
          `INSERT INTO notifications (title, message, type, related_type, related_id) VALUES (?, ?, ?, ?, ?)`,
          [
            "Event Updated",
            `Admin updated: ${title || existingEvent[0].title}`,
            "event",
            "event",
            eventId,
          ]
        );
      emitGlobal("notification:new", {
        title: "Event Updated",
        message: `Admin updated: ${title || existingEvent[0].title}`,
      });

      res.status(200).json({ message: "Event updated successfully" });
    } catch (error) {
      console.error("Error updating event:", error);
      res
        .status(500)
        .json({ message: "Failed to update event", error: error.message });
    }
  }
);

// Delete event (admin only)
router.delete(
  "/events/:eventId",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { eventId } = req.params;
      const [existing] = await connection
        .promise()
        .query("SELECT title FROM events WHERE id = ?", [eventId]);
      const [result] = await connection
        .promise()
        .query("DELETE FROM events WHERE id = ?", [eventId]);
      if (result.affectedRows === 0)
        return res.status(404).json({ message: "Event not found" });

      const title = existing[0]?.title || `#${eventId}`;
      emitGlobal("events:changed", {
        type: "event_deleted",
        id: Number(eventId),
      });
      await connection
        .promise()
        .query(
          `INSERT INTO notifications (title, message, type, related_type, related_id) VALUES (?, ?, ?, ?, ?)`,
          [
            "Event Deleted",
            `Admin deleted: ${title}`,
            "event",
            "event",
            eventId,
          ]
        );
      emitGlobal("notification:new", {
        title: "Event Deleted",
        message: `Admin deleted: ${title}`,
      });

      res.status(200).json({ message: "Event deleted successfully" });
    } catch (error) {
      console.error("Error deleting event:", error);
      res
        .status(500)
        .json({ message: "Failed to delete event", error: error.message });
    }
  }
);

module.exports = router;
