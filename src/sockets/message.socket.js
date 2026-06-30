export const initMessageSocket = (io) => {
  io.on("connection", (socket) => {
    socket.on("join_user", (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
      }
    });

    socket.on("leave_user", (userId) => {
      if (userId) {
        socket.leave(`user:${userId}`);
      }
    });

    socket.on("join_conversation", (conversationId) => {
      socket.join(conversationId);
    });

    socket.on("leave_conversation", (conversationId) => {
      socket.leave(conversationId);
    });
  });
};
