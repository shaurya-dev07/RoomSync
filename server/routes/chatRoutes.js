const express = require("express");
const Conversation = require("../models/Conversation");
const Listing = require("../models/Listing");
const Message = require("../models/Message");
const { protect } = require("../middleware/auth");
const mongoose = require("mongoose");

const conversationRouter = express.Router();
const messageRouter = express.Router();

// GET /api/conversations
conversationRouter.get("/", protect, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participantIds: req.user._id,
    })
      .populate("participantIds", "name email role")
      .populate("listingId", "title area rent")
      .sort({ updatedAt: -1 });
    console.log("[chat] GET conversations", {
      userId: req.user._id,
      count: conversations.length,
    });
    return res.json({ conversations });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to fetch conversations.", error: error.message });
  }
});

// POST /api/conversations
conversationRouter.post("/", protect, async (req, res) => {
  try {
    const {
      type = "match",
      title = "Conversation",
      subtitle = "",
      participantIds = [],
      listingId = null,
    } = req.body || {};

    const participantSet = new Set([String(req.user._id)]);
    let listingOwnerId = null;

    if (listingId) {
      const listing = await Listing.findById(listingId).select("ownerId title rent");
      if (!listing) {
        return res.status(404).json({ message: "Listing not found." });
      }
      listingOwnerId = listing.ownerId;
      if (listing.ownerId) {
        participantSet.add(String(listing.ownerId));
      }
    }

    // Always add any explicitly passed participantIds too (e.g. when Owner messages a Student)
    for (const id of Array.isArray(participantIds) ? participantIds : []) {
      if (mongoose.Types.ObjectId.isValid(id)) {
        participantSet.add(String(id));
      }
    }

    const uniqueParticipants = Array.from(participantSet)
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (type === "owner" && uniqueParticipants.length < 2) {
      return res.status(400).json({
        message: "Owner conversation requires both student and owner IDs.",
      });
    }

    const query = {
      type,
      participantIds: { $all: uniqueParticipants, $size: uniqueParticipants.length },
    };
    if (listingId) {
      query.listingId = listingId;
    }

    let conversation = await Conversation.findOne(query);
    if (!conversation) {
      conversation = await Conversation.create({
        type,
        title: String(title).trim(),
        subtitle: String(subtitle).trim(),
        participantIds: uniqueParticipants,
        listingId: listingId || null,
      });
    }

    console.log("[chat] POST conversation", {
      participantIds: conversation.participantIds,
      listingOwnerId,
    });

    return res.status(201).json({ conversation });
  } catch (error) {
    return res
      .status(400)
      .json({ message: "Failed to create conversation.", error: error.message });
  }
});

// GET /api/messages/:conversationId
messageRouter.get("/:conversationId", protect, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found." });
    }
    if (!conversation.participantIds.some((id) => String(id) === String(req.user._id))) {
      return res.status(403).json({ message: "Forbidden." });
    }
    const messages = await Message.find({
      conversationId: req.params.conversationId,
    }).sort({ createdAt: 1 });
    return res.json({ messages });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Conversation not found." });
    }
    return res
      .status(500)
      .json({ message: "Failed to fetch messages.", error: error.message });
  }
});

// POST /api/messages/:conversationId
messageRouter.post("/:conversationId", protect, async (req, res) => {
  try {
    const { text } = req.body || {};
    if (!text || !String(text).trim()) {
      return res.status(400).json({ message: "Message text is required." });
    }

    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found." });
    }
    if (!conversation.participantIds.some((id) => String(id) === String(req.user._id))) {
      return res.status(403).json({ message: "Forbidden." });
    }

    const message = await Message.create({
      conversationId: conversation._id,
      senderId: req.user._id,
      senderName: req.user.name,
      senderRole: req.user.role,
      text: String(text).trim(),
    });

    conversation.updatedAt = new Date();
    await conversation.save();

    const io = req.app.get("io");
    if (io) {
      io.to(String(conversation._id)).emit("receive_message", message);
    }

    return res.status(201).json({ message });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Conversation not found." });
    }
    return res
      .status(400)
      .json({ message: "Failed to send message.", error: error.message });
  }
});

module.exports = { conversationRouter, messageRouter };
