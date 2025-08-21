const express = require("express");
const router = express.Router();
const connection = require("../db");

// Get user's itineraries
router.get("/itineraries", async (req, res) => {
  try {
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const [itineraries] = await connection
      .promise()
      .query(
        `SELECT * FROM itineraries WHERE user_id = ? ORDER BY created_at DESC`,
        [user_id]
      );

    // Get items for each itinerary
    const itinerariesWithItems = await Promise.all(
      itineraries.map(async (itinerary) => {
        const [items] = await connection.promise().query(
          `SELECT ii.*, 
            CASE 
              WHEN ii.item_type = 'place' THEN tp.name
              WHEN ii.item_type = 'accommodation' THEN a.name
              WHEN ii.item_type = 'restaurant' THEN r.name
              WHEN ii.item_type = 'event' THEN e.title
            END as item_name,
            CASE 
              WHEN ii.item_type = 'place' THEN tp.location
              WHEN ii.item_type = 'accommodation' THEN a.location
              WHEN ii.item_type = 'restaurant' THEN r.location
              WHEN ii.item_type = 'event' THEN e.location
            END as item_location
           FROM itinerary_items ii
           LEFT JOIN tourism_places tp ON ii.item_type = 'place' AND ii.item_id = tp.id
           LEFT JOIN accommodations a ON ii.item_type = 'accommodation' AND ii.item_id = a.id
           LEFT JOIN restaurants r ON ii.item_type = 'restaurant' AND ii.item_id = r.id
           LEFT JOIN events e ON ii.item_type = 'event' AND ii.item_id = e.id
           WHERE ii.itinerary_id = ?
           ORDER BY ii.day_number, ii.order_in_day`,
          [itinerary.id]
        );

        return {
          ...itinerary,
          items,
        };
      })
    );

    res.status(200).json(itinerariesWithItems);
  } catch (error) {
    console.error("Error fetching itineraries:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch itineraries", error: error.message });
  }
});

// Get itinerary by ID
router.get("/itineraries/:itineraryId", async (req, res) => {
  try {
    const { itineraryId } = req.params;
    const { user_id } = req.query;

    // Get itinerary
    const [itineraries] = await connection
      .promise()
      .query("SELECT * FROM itineraries WHERE id = ? AND user_id = ?", [
        itineraryId,
        user_id,
      ]);

    if (itineraries.length === 0) {
      return res.status(404).json({ message: "Itinerary not found" });
    }

    const itinerary = itineraries[0];

    // Get items
    const [items] = await connection.promise().query(
      `SELECT ii.*, 
        CASE 
          WHEN ii.item_type = 'place' THEN tp.name
          WHEN ii.item_type = 'accommodation' THEN a.name
          WHEN ii.item_type = 'restaurant' THEN r.name
          WHEN ii.item_type = 'event' THEN e.title
        END as item_name,
        CASE 
          WHEN ii.item_type = 'place' THEN tp.location
          WHEN ii.item_type = 'accommodation' THEN a.location
          WHEN ii.item_type = 'restaurant' THEN r.location
          WHEN ii.item_type = 'event' THEN e.location
        END as item_location,
        CASE 
          WHEN ii.item_type = 'place' THEN tp.description
          WHEN ii.item_type = 'accommodation' THEN a.description
          WHEN ii.item_type = 'restaurant' THEN r.description
          WHEN ii.item_type = 'event' THEN e.description
        END as item_description
       FROM itinerary_items ii
       LEFT JOIN tourism_places tp ON ii.item_type = 'place' AND ii.item_id = tp.id
       LEFT JOIN accommodations a ON ii.item_type = 'accommodation' AND ii.item_id = a.id
       LEFT JOIN restaurants r ON ii.item_type = 'restaurant' AND ii.item_id = r.id
       LEFT JOIN events e ON ii.item_type = 'event' AND ii.item_id = e.id
       WHERE ii.itinerary_id = ?
       ORDER BY ii.day_number, ii.order_in_day`,
      [itineraryId]
    );

    res.status(200).json({
      ...itinerary,
      items,
    });
  } catch (error) {
    console.error("Error fetching itinerary:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch itinerary", error: error.message });
  }
});

// Create new itinerary
router.post("/itineraries", async (req, res) => {
  try {
    const { user_id, title, description, start_date, end_date, is_public } =
      req.body;

    if (!user_id || !title || !start_date || !end_date) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const [result] = await connection.promise().query(
      `INSERT INTO itineraries (user_id, title, description, start_date, end_date, is_public)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        user_id,
        title,
        description,
        start_date,
        end_date,
        is_public === "true" ? 1 : 0,
      ]
    );

    res.status(201).json({
      message: "Itinerary created successfully",
      itinerary_id: result.insertId,
    });
  } catch (error) {
    console.error("Error creating itinerary:", error);
    res
      .status(500)
      .json({ message: "Failed to create itinerary", error: error.message });
  }
});

// Update itinerary
router.put("/itineraries/:itineraryId", async (req, res) => {
  try {
    const { itineraryId } = req.params;
    const { user_id, title, description, start_date, end_date, is_public } =
      req.body;

    // Check if itinerary exists and belongs to user
    const [existingItinerary] = await connection
      .promise()
      .query("SELECT * FROM itineraries WHERE id = ? AND user_id = ?", [
        itineraryId,
        user_id,
      ]);

    if (existingItinerary.length === 0) {
      return res
        .status(404)
        .json({ message: "Itinerary not found or unauthorized" });
    }

    await connection.promise().query(
      `UPDATE itineraries SET
        title = ?, description = ?, start_date = ?, end_date = ?, 
        is_public = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        title,
        description,
        start_date,
        end_date,
        is_public === "true" ? 1 : 0,
        itineraryId,
      ]
    );

    res.status(200).json({ message: "Itinerary updated successfully" });
  } catch (error) {
    console.error("Error updating itinerary:", error);
    res
      .status(500)
      .json({ message: "Failed to update itinerary", error: error.message });
  }
});

// Delete itinerary
router.delete("/itineraries/:itineraryId", async (req, res) => {
  try {
    const { itineraryId } = req.params;
    const { user_id } = req.body;

    // Check if itinerary exists and belongs to user
    const [existingItinerary] = await connection
      .promise()
      .query("SELECT * FROM itineraries WHERE id = ? AND user_id = ?", [
        itineraryId,
        user_id,
      ]);

    if (existingItinerary.length === 0) {
      return res
        .status(404)
        .json({ message: "Itinerary not found or unauthorized" });
    }

    // Delete itinerary items first (due to foreign key constraint)
    await connection
      .promise()
      .query("DELETE FROM itinerary_items WHERE itinerary_id = ?", [
        itineraryId,
      ]);

    // Delete itinerary
    await connection
      .promise()
      .query("DELETE FROM itineraries WHERE id = ?", [itineraryId]);

    res.status(200).json({ message: "Itinerary deleted successfully" });
  } catch (error) {
    console.error("Error deleting itinerary:", error);
    res
      .status(500)
      .json({ message: "Failed to delete itinerary", error: error.message });
  }
});

// Add item to itinerary
router.post("/itineraries/:itineraryId/items", async (req, res) => {
  try {
    const { itineraryId } = req.params;
    const { user_id, item_type, item_id, day_number, order_in_day, notes } =
      req.body;

    if (!item_type || !item_id || !day_number) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Check if itinerary exists and belongs to user
    const [existingItinerary] = await connection
      .promise()
      .query("SELECT * FROM itineraries WHERE id = ? AND user_id = ?", [
        itineraryId,
        user_id,
      ]);

    if (existingItinerary.length === 0) {
      return res
        .status(404)
        .json({ message: "Itinerary not found or unauthorized" });
    }

    // Validate item exists
    let itemExists = false;
    switch (item_type) {
      case "place":
        const [places] = await connection
          .promise()
          .query("SELECT id FROM tourism_places WHERE id = ?", [item_id]);
        itemExists = places.length > 0;
        break;
      case "accommodation":
        const [accommodations] = await connection
          .promise()
          .query("SELECT id FROM accommodations WHERE id = ?", [item_id]);
        itemExists = accommodations.length > 0;
        break;
      case "restaurant":
        const [restaurants] = await connection
          .promise()
          .query("SELECT id FROM restaurants WHERE id = ?", [item_id]);
        itemExists = restaurants.length > 0;
        break;
      case "event":
        const [events] = await connection
          .promise()
          .query("SELECT id FROM events WHERE id = ?", [item_id]);
        itemExists = events.length > 0;
        break;
    }

    if (!itemExists) {
      return res.status(400).json({ message: "Item does not exist" });
    }

    const [result] = await connection.promise().query(
      `INSERT INTO itinerary_items (itinerary_id, item_type, item_id, day_number, order_in_day, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [itineraryId, item_type, item_id, day_number, order_in_day || 1, notes]
    );

    res.status(201).json({
      message: "Item added to itinerary successfully",
      item_id: result.insertId,
    });
  } catch (error) {
    console.error("Error adding item to itinerary:", error);
    res
      .status(500)
      .json({
        message: "Failed to add item to itinerary",
        error: error.message,
      });
  }
});

// Update itinerary item
router.put("/itineraries/:itineraryId/items/:itemId", async (req, res) => {
  try {
    const { itineraryId, itemId } = req.params;
    const { user_id, day_number, order_in_day, notes } = req.body;

    // Check if itinerary exists and belongs to user
    const [existingItinerary] = await connection
      .promise()
      .query("SELECT * FROM itineraries WHERE id = ? AND user_id = ?", [
        itineraryId,
        user_id,
      ]);

    if (existingItinerary.length === 0) {
      return res
        .status(404)
        .json({ message: "Itinerary not found or unauthorized" });
    }

    await connection.promise().query(
      `UPDATE itinerary_items SET
        day_number = ?, order_in_day = ?, notes = ?
       WHERE id = ? AND itinerary_id = ?`,
      [day_number, order_in_day, notes, itemId, itineraryId]
    );

    res.status(200).json({ message: "Itinerary item updated successfully" });
  } catch (error) {
    console.error("Error updating itinerary item:", error);
    res
      .status(500)
      .json({
        message: "Failed to update itinerary item",
        error: error.message,
      });
  }
});

// Remove item from itinerary
router.delete("/itineraries/:itineraryId/items/:itemId", async (req, res) => {
  try {
    const { itineraryId, itemId } = req.params;
    const { user_id } = req.body;

    // Check if itinerary exists and belongs to user
    const [existingItinerary] = await connection
      .promise()
      .query("SELECT * FROM itineraries WHERE id = ? AND user_id = ?", [
        itineraryId,
        user_id,
      ]);

    if (existingItinerary.length === 0) {
      return res
        .status(404)
        .json({ message: "Itinerary not found or unauthorized" });
    }

    await connection
      .promise()
      .query("DELETE FROM itinerary_items WHERE id = ? AND itinerary_id = ?", [
        itemId,
        itineraryId,
      ]);

    res
      .status(200)
      .json({ message: "Item removed from itinerary successfully" });
  } catch (error) {
    console.error("Error removing item from itinerary:", error);
    res
      .status(500)
      .json({
        message: "Failed to remove item from itinerary",
        error: error.message,
      });
  }
});

// Get suggested itineraries based on preferences
router.get("/itineraries/suggestions", async (req, res) => {
  try {
    const { user_id, days, preferences, start_date } = req.query;

    if (!days || !start_date) {
      return res
        .status(400)
        .json({ message: "Days and start date are required" });
    }

    const numDays = parseInt(days);
    const suggestions = [];

    // Get popular places
    const [popularPlaces] = await connection.promise().query(
      `SELECT * FROM tourism_places 
       ORDER BY review_count DESC, average_rating DESC
       LIMIT ${numDays * 2}`
    );

    // Get upcoming events
    const [upcomingEvents] = await connection.promise().query(
      `SELECT * FROM events 
       WHERE start_date >= ? AND start_date <= DATE_ADD(?, INTERVAL ? DAY)
       ORDER BY start_date ASC
       LIMIT ${numDays}`,
      [start_date, start_date, numDays]
    );

    // Create suggested itinerary
    const suggestedItinerary = {
      title: `${numDays}-Day Sri Lanka Adventure`,
      description: `A curated ${numDays}-day itinerary featuring the best of Sri Lanka`,
      start_date,
      end_date: new Date(
        new Date(start_date).getTime() + (numDays - 1) * 24 * 60 * 60 * 1000
      )
        .toISOString()
        .split("T")[0],
      items: [],
    };

    // Add places and events to itinerary
    let dayCounter = 1;
    let placeIndex = 0;
    let eventIndex = 0;

    for (let day = 1; day <= numDays; day++) {
      // Add a place for the day
      if (placeIndex < popularPlaces.length) {
        suggestedItinerary.items.push({
          item_type: "place",
          item_id: popularPlaces[placeIndex].id,
          day_number: day,
          order_in_day: 1,
          notes: `Visit ${popularPlaces[placeIndex].name}`,
        });
        placeIndex++;
      }

      // Add an event if available for this day
      if (eventIndex < upcomingEvents.length) {
        const eventDate = new Date(upcomingEvents[eventIndex].start_date);
        const startDate = new Date(start_date);
        const daysDiff = Math.floor(
          (eventDate - startDate) / (1000 * 60 * 60 * 24)
        );

        if (daysDiff === day - 1) {
          suggestedItinerary.items.push({
            item_type: "event",
            item_id: upcomingEvents[eventIndex].id,
            day_number: day,
            order_in_day: 2,
            notes: `Attend ${upcomingEvents[eventIndex].title}`,
          });
          eventIndex++;
        }
      }
    }

    suggestions.push(suggestedItinerary);

    res.status(200).json({
      suggestions,
      total_suggestions: suggestions.length,
    });
  } catch (error) {
    console.error("Error generating itinerary suggestions:", error);
    res
      .status(500)
      .json({
        message: "Failed to generate suggestions",
        error: error.message,
      });
  }
});

module.exports = router;
