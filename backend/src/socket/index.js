import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';

// Map userId -> socketId for online presence
const onlineUsers = new Map();

const setupSocket = (io) => {
  // Authenticate socket connections via JWT
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication error'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('name avatar');
      if (!user) return next(new Error('Authentication error'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    onlineUsers.set(userId, socket.id);

    // Broadcast online status
    io.emit('user:online', Array.from(onlineUsers.keys()));

    // Join user to their own room for targeted events
    socket.join(userId);

    // Handle sending a message
    socket.on('message:send', async (data) => {
      try {
        const { conversationId, text } = data;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.map(p => p.toString()).includes(userId)) {
          return socket.emit('error', { message: 'Not authorized' });
        }

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          text
        });

        conversation.updatedAt = Date.now();
        await conversation.save();

        await message.populate('sender', 'name avatar');

        // Emit to all participants in the conversation
        conversation.participants.forEach(participantId => {
          io.to(participantId.toString()).emit('message:received', {
            ...message._doc,
            conversationId
          });
        });
      } catch (err) {
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicator
    socket.on('typing:start', (data) => {
      const { conversationId, recipientId } = data;
      io.to(recipientId).emit('typing:start', {
        conversationId,
        userId,
        userName: socket.user.name
      });
    });

    socket.on('typing:stop', (data) => {
      const { conversationId, recipientId } = data;
      io.to(recipientId).emit('typing:stop', {
        conversationId,
        userId
      });
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      io.emit('user:online', Array.from(onlineUsers.keys()));
    });
  });
};

export default setupSocket;
