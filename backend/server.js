// server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const rateLimit = require("express-rate-limit");
const http = require('http');
const { initSocket } = require('./socket');

// Import routes
const authRoutes = require("./routes/auth");
const tourismRoutes = require("./routes/tourism");
const reviewsRoutes = require("./routes/reviews");
const eventsRoutes = require("./routes/events");
const itinerariesRoutes = require("./routes/itineraries");
const notificationsRoutes = require('./routes/notifications');
const bookingsRoutes = require('./routes/bookings');

// Admin routes
const adminAccommodationsRoutes = require("./routes/admin-accommodations");
const adminRestaurantsRoutes = require("./routes/admin-restaurants");
const adminTransportationRoutes = require("./routes/admin-transportation");

const app = express();
const server = http.createServer(app);
initSocket(server);

// Security middleware
app.use(helmet());

// Compression middleware
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later.",
});
app.use("/api/", limiter);

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "*",
    credentials: true,
  })
);

// Body parsing middleware - FIXED CONFIGURATION
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Static file serving
app.use("/uploads", express.static("uploads"));

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/tourism", tourismRoutes);
app.use("/api/reviews", reviewsRoutes);
app.use("/api/events", eventsRoutes);
app.use("/api/itineraries", itinerariesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/bookings', bookingsRoutes);

// Admin API routes
app.use("/api/admin/accommodations", adminAccommodationsRoutes);
app.use("/api/admin/restaurants", adminRestaurantsRoutes);
app.use("/api/admin/transportation", adminTransportationRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    message: "Internal server error",
    error:
      process.env.NODE_ENV === "development"
        ? err.message
        : "Something went wrong",
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
});
