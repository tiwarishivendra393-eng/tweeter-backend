import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import ApiError from "../utils/ApiError.js";
import { deliverMessage } from "../services/messageDelivery.js";
import { scheduleAutoReply } from "../services/messageBot.js";
import { getUnreadCountForUser } from "../services/unreadMessages.js";

export const getUnreadCount = async (req, res, next) => {
  try {
    const unreadCount = await getUnreadCountForUser(req.user._id);
    res.json({
      success: true,
      message: "Unread count fetched",
      data: { unreadCount },
    });
  } catch (error) {
    next(error);
  }
};

export const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate("participants", "name username headline avatar")
      .sort({ lastMessageAt: -1 });

    const withUnread = await Promise.all(
      conversations.map(async (convo) => {
        const unread = await Message.countDocuments({
          conversation: convo._id,
          sender: { $ne: req.user._id },
          read: false,
        });
        convo.unreadCount = unread;
        return convo.toPublicJSON(req.user._id);
      })
    );

    res.json({
      success: true,
      message: "Conversations fetched",
      data: { conversations: withUnread },
    });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) throw new ApiError(404, "Conversation not found");

    const isParticipant = conversation.participants.some((p) =>
      p.equals(req.user._id)
    );
    if (!isParticipant) throw new ApiError(403, "Not authorized");

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const messages = await Message.find({ conversation: conversation._id })
      .populate("sender", "name avatar")
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit);

    await Message.updateMany(
      {
        conversation: conversation._id,
        sender: { $ne: req.user._id },
        read: false,
      },
      { read: true }
    );

    const participant = await Conversation.findById(req.params.id).populate(
      "participants",
      "name username headline avatar"
    );

    res.json({
      success: true,
      message: "Messages fetched",
      data: {
        conversation: participant.toPublicJSON(req.user._id),
        messages: messages.map((m) => m.toPublicJSON()),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const { text } = req.body;
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) throw new ApiError(404, "Conversation not found");

    const isParticipant = conversation.participants.some((p) =>
      p.equals(req.user._id)
    );
    if (!isParticipant) throw new ApiError(403, "Not authorized");

    const io = req.app.get("io");
    const messageData = await deliverMessage({
      io,
      conversationId: conversation._id.toString(),
      senderId: req.user._id,
      text,
    });

    scheduleAutoReply({
      io,
      conversationId: conversation._id.toString(),
      humanSenderId: req.user._id,
      incomingText: text,
    });

    res.status(201).json({
      success: true,
      message: "Message sent",
      data: { message: messageData },
    });
  } catch (error) {
    next(error);
  }
};

export const createConversation = async (req, res, next) => {
  try {
    const { participantId } = req.body;

    if (participantId === req.user._id.toString()) {
      throw new ApiError(400, "Cannot message yourself");
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, participantId] },
    }).populate("participants", "name username headline avatar");

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, participantId],
      });
      await conversation.populate("participants", "name username headline avatar");
    }

    res.status(201).json({
      success: true,
      message: "Conversation ready",
      data: { conversation: conversation.toPublicJSON(req.user._id) },
    });
  } catch (error) {
    next(error);
  }
};
