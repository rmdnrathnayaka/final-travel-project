const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let ioInstance;

function initSocket(server) {
  ioInstance = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || '*',
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
    // Client may send auth token after connect
    socket.on('auth', (token) => {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
        const userRoom = `user:${decoded.userId}`;
        socket.join(userRoom);
        socket.emit('auth:ok');
      } catch (err) {
        socket.emit('auth:error', 'Invalid token');
      }
    });
  });

  return ioInstance;
}

function getIO() {
  if (!ioInstance) throw new Error('Socket.io not initialized');
  return ioInstance;
}

function emitGlobal(event, payload) {
  if (!ioInstance) return;
  ioInstance.emit(event, payload);
}

function emitToUser(userId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
}

module.exports = { initSocket, getIO, emitGlobal, emitToUser };
