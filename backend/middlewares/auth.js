const jwt = require("jsonwebtoken");
const connection = require("../db");

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your_jwt_secret"
    );
    
    const [users] = await connection
      .promise()
      .query(
        "SELECT id, username, email, full_name, phone_number, profile_image, preferences, role, is_active FROM users WHERE id = ?",
        [decoded.userId]
      );

    if (users.length === 0) {
      return res.status(401).json({ message: "Invalid token" });
    }

    const user = users[0];
    
    // Check if account is active
    if (!user.is_active) {
      return res.status(401).json({ message: "Account is deactivated" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

// Middleware to require admin role
const requireAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({ 
        message: "Admin access required",
        error: "Insufficient permissions"
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: "Authorization error" });
  }
};

// Middleware to require user role (any authenticated user)
const requireUser = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!['user', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ 
        message: "Valid user account required",
        error: "Invalid user role"
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: "Authorization error" });
  }
};

// Middleware to check if user owns the resource or is admin
const requireOwnershipOrAdmin = (resourceTable, resourceIdField = 'id') => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // Admin can access any resource
      if (req.user.role === 'admin') {
        return next();
      }

      // Get the resource ID from params or body
      const resourceId = req.params[resourceIdField] || req.body[resourceIdField];
      
      if (!resourceId) {
        return res.status(400).json({ message: "Resource ID required" });
      }

      // Check if user owns the resource
      const [resources] = await connection
        .query(
          `SELECT user_id FROM ${resourceTable} WHERE ${resourceIdField} = ?`,
          [resourceId]
        );

      if (resources.length === 0) {
        return res.status(404).json({ message: "Resource not found" });
      }

      if (resources[0].user_id !== req.user.id) {
        return res.status(403).json({ 
          message: "Access denied",
          error: "You can only access your own resources"
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({ message: "Authorization error" });
    }
  };
};

// Middleware to log user activity
const logUserActivity = (activityType) => {
  return async (req, res, next) => {
    try {
      if (req.user) {
        await connection.query(
          "INSERT INTO analytics (event_type, user_id, item_type, metadata) VALUES (?, ?, ?, ?)",
          [
            activityType,
            req.user.id,
            req.route?.path || 'unknown',
            JSON.stringify({
              method: req.method,
              url: req.originalUrl,
              timestamp: new Date().toISOString()
            })
          ]
        );
      }
      next();
    } catch (error) {
      // Don't block the request if logging fails
      next();
    }
  };
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireUser,
  requireOwnershipOrAdmin,
  logUserActivity
};
