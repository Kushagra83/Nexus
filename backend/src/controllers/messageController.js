import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';

// @desc    Get total unread messages count across all conversations
// @route   GET /api/v1/messages/unread-count
// @access  Private
export const getUnreadMessageCount = async (req, res, next) => {
  try {
    const unreadCount = await Message.countDocuments({
      sender: { $ne: req.user.id },
      isRead: false
    });
    // However, wait: we only want to count messages where the user is actually a participant in the conversation.
    // It's safer to find the user's conversations first, but an easier way is to just look for the user's conversations and sum them.
    const conversations = await Conversation.find({ participants: req.user.id });
    const conversationIds = conversations.map(c => c._id);

    const count = await Message.countDocuments({
      conversation: { $in: conversationIds },
      sender: { $ne: req.user.id },
      isRead: false
    });

    res.status(200).json({ status: 'success', count });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all conversations for the logged-in user
// @route   GET /api/v1/messages/conversations
// @access  Private
export const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user.id
    })
      .populate('participants', 'name email avatar')
      .sort({ updatedAt: -1 });

    // Attach last message preview to each conversation
    const data = await Promise.all(conversations.map(async (conv) => {
      const lastMessage = await Message.findOne({ conversation: conv._id })
        .sort({ createdAt: -1 })
        .select('text sender createdAt isRead');

      const unreadCount = await Message.countDocuments({
        conversation: conv._id,
        sender: { $ne: req.user.id },
        isRead: false
      });

      return {
        ...conv._doc,
        lastMessage,
        unreadCount
      };
    }));

    res.status(200).json({ status: 'success', data });
  } catch (err) {
    next(err);
  }
};

// @desc    Get or create a conversation with a specific user
// @route   POST /api/v1/messages/conversations
// @access  Private
export const getOrCreateConversation = async (req, res, next) => {
  try {
    const { recipientId } = req.body;
    if (!recipientId) {
      return res.status(400).json({ status: 'error', message: 'recipientId is required' });
    }
    if (recipientId === req.user.id) {
      return res.status(400).json({ status: 'error', message: 'Cannot message yourself' });
    }

    // Check if conversation already exists between these two users
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user.id, recipientId], $size: 2 }
    }).populate('participants', 'name email avatar');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user.id, recipientId]
      });
      conversation = await conversation.populate('participants', 'name email avatar');
    }

    res.status(200).json({ status: 'success', data: conversation });
  } catch (err) {
    next(err);
  }
};

// @desc    Get messages for a conversation
// @route   GET /api/v1/messages/:conversationId
// @access  Private
export const getMessages = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) {
      return res.status(404).json({ status: 'error', message: 'Conversation not found' });
    }

    // Verify user is a participant
    if (!conversation.participants.includes(req.user.id)) {
      return res.status(403).json({ status: 'error', message: 'Not authorized' });
    }

    // Mark unread messages as read
    await Message.updateMany(
      { conversation: conversation._id, sender: { $ne: req.user.id }, isRead: false },
      { isRead: true }
    );

    const messages = await Message.find({ conversation: conversation._id })
      .populate('sender', 'name avatar')
      .sort({ createdAt: 1 });

    res.status(200).json({ status: 'success', data: messages });
  } catch (err) {
    next(err);
  }
};

// @desc    Send a message (REST fallback — primary path is via WebSocket)
// @route   POST /api/v1/messages/:conversationId
// @access  Private
export const sendMessage = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation || !conversation.participants.includes(req.user.id)) {
      return res.status(403).json({ status: 'error', message: 'Not authorized' });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user.id,
      text: req.body.text
    });

    // Bump conversation updatedAt
    conversation.updatedAt = Date.now();
    await conversation.save();

    await message.populate('sender', 'name avatar');
    res.status(201).json({ status: 'success', data: message });
  } catch (err) {
    next(err);
  }
};
