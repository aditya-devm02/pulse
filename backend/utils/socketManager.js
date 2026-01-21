// Socket.io instance manager to avoid circular dependencies
let socketIO = null;

export const setSocketIO = (io) => {
  socketIO = io;
};

export const getSocketIO = () => {
  if (!socketIO) {
    throw new Error('Socket.io not initialized. Call setSocketIO first.');
  }
  return socketIO;
};