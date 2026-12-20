const express = require("express");
const Inquiry = require("../models/Inquiry");
const Listing = require("../models/Listing");
const { protect, requireOwner } = require("../middleware/auth");

const router = express.Router();

// POST /api/inquiries (student creates interest / visit / callback request)
router.post("/", protect, async (req, res) => {
  try {
    const {
      listingId,
      type,
      studentPhone = "",
      preferredDate = "",
      note = "",
    } = req.body || {};

    if (!listingId) {
      return res.status(400).json({ message: "listingId is required." });
    }
    if (!["interest", "visit", "callback"].includes(type)) {
      return res
        .status(400)
        .json({ message: "type must be interest, visit, or callback." });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found." });
    }

    const inquiry = await Inquiry.create({
      listingId: listing._id,
      ownerId: listing.ownerId,
      studentId: req.user._id,
      studentName: req.user.name || "Student",
      studentPhone: String(studentPhone || req.user.phone || "").trim(),
      type,
      preferredDate: String(preferredDate).trim(),
      note: String(note).trim(),
      status: type === "visit" && preferredDate ? "scheduled" : "new",
    });

    return res.status(201).json({ inquiry });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Listing not found." });
    }
    return res
      .status(400)
      .json({ message: "Failed to submit inquiry.", error: error.message });
  }
});

// GET /api/inquiries/owner (all inquiries for logged-in owner)
router.get("/owner", protect, requireOwner, async (req, res) => {
  try {
    const inquiries = await Inquiry.find({ ownerId: req.user._id })
      .populate("listingId", "title area rent")
      .sort({ createdAt: -1 });
    return res.json({ inquiries });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to fetch owner inquiries.", error: error.message });
  }
});

// GET /api/inquiries/listing/:listingId (inquiries + counts for one owned listing)
router.get("/listing/:listingId", protect, requireOwner, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.listingId);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found." });
    }
    if (String(listing.ownerId) !== String(req.user._id)) {
      return res
        .status(403)
        .json({ message: "Not authorized to view inquiries for this listing." });
    }

    const inquiries = await Inquiry.find({ listingId: listing._id }).sort({
      createdAt: -1,
    });

    const interestedCount = inquiries.filter((i) => i.type === "interest").length;
    const visitCount = inquiries.filter((i) => i.type === "visit").length;
    const callbackCount = inquiries.filter((i) => i.type === "callback").length;

    return res.json({
      inquiries,
      counts: {
        interestedCount,
        visitCount,
        callbackCount,
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Listing not found." });
    }
    return res
      .status(500)
      .json({ message: "Failed to fetch listing inquiries.", error: error.message });
  }
});

// PUT /api/inquiries/:id/status (owner updates inquiry status)
router.put("/:id/status", protect, requireOwner, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!["new", "contacted", "scheduled", "closed"].includes(status)) {
      return res.status(400).json({ message: "Invalid inquiry status." });
    }

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) {
      return res.status(404).json({ message: "Inquiry not found." });
    }
    if (String(inquiry.ownerId) !== String(req.user._id)) {
      return res
        .status(403)
        .json({ message: "Not authorized to update this inquiry." });
    }

    inquiry.status = status;
    await inquiry.save();
    return res.json({ inquiry });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Inquiry not found." });
    }
    return res
      .status(400)
      .json({ message: "Failed to update inquiry status.", error: error.message });
  }
});

module.exports = router;
