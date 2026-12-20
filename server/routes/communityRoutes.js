const express = require("express");
const CommunityPost = require("../models/CommunityPost");
const { protect } = require("../middleware/auth");

const router = express.Router();

// GET /api/community (public, optional ?college= filter)
router.get("/", async (req, res) => {
  try {
    const { college } = req.query;
    const filter = {};
    if (college && college !== "All" && college !== "All Colleges") {
      filter.college = String(college);
    }

    const posts = await CommunityPost.find(filter).sort({ createdAt: -1 });
    return res.json({ posts });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to fetch community posts.", error: error.message });
  }
});

// POST /api/community
router.post("/", protect, async (req, res) => {
  try {
    const { college, question, details = "" } = req.body || {};
    if (!college || !String(college).trim()) {
      return res.status(400).json({ message: "College is required." });
    }
    if (!question || !String(question).trim()) {
      return res.status(400).json({ message: "Question is required." });
    }

    const post = await CommunityPost.create({
      authorId: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      college: String(college).trim(),
      question: String(question).trim(),
      details: String(details).trim(),
      upvotes: [req.user._id],
      replies: [],
    });

    return res.status(201).json({ post });
  } catch (error) {
    return res
      .status(400)
      .json({ message: "Failed to create post.", error: error.message });
  }
});

// PUT /api/community/:id/upvote
router.put("/:id/upvote", protect, async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    const userIdStr = String(req.user._id);
    const existingIndex = post.upvotes.findIndex((id) => String(id) === userIdStr);
    if (existingIndex >= 0) {
      post.upvotes.splice(existingIndex, 1);
    } else {
      post.upvotes.push(req.user._id);
    }

    await post.save();
    return res.json({ post });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Post not found." });
    }
    return res
      .status(500)
      .json({ message: "Failed to toggle upvote.", error: error.message });
  }
});

// POST /api/community/:id/reply
router.post("/:id/reply", protect, async (req, res) => {
  try {
    const { text } = req.body || {};
    if (!text || !String(text).trim()) {
      return res.status(400).json({ message: "Reply text is required." });
    }

    const post = await CommunityPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    post.replies.push({
      authorId: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      text: String(text).trim(),
      createdAt: new Date(),
    });

    await post.save();
    return res.status(201).json({ post });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Post not found." });
    }
    return res
      .status(400)
      .json({ message: "Failed to post reply.", error: error.message });
  }
});

module.exports = router;
