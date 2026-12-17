let ioInstance = null;

const initSocket = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('join:workshop', (workshopId) => {
      if (workshopId) {
        socket.join(`workshop:${workshopId}`);
      }
    });

    socket.on('leave:workshop', (workshopId) => {
      if (workshopId) {
        socket.leave(`workshop:${workshopId}`);
      }
    });

    socket.on('join:user', (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};

const emitEvent = (eventName, payload, room = null) => {
  if (!ioInstance) return;
  if (room) {
    ioInstance.to(room).emit(eventName, payload);
  } else {
    ioInstance.emit(eventName, payload);
  }
};

module.exports = { initSocket, emitEvent };
