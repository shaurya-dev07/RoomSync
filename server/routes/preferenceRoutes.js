const express = require("express");
const Preference = require("../models/Preference");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

const router = express.Router();

// GET /api/preferences/me
router.get("/me", protect, async (req, res) => {
  try {
    const preference = await Preference.findOne({ userId: req.user._id });
    return res.json({ preference: preference || null });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load preferences.", error: error.message });
  }
});

// PUT /api/preferences/me
router.put("/me", protect, async (req, res) => {
  try {
    const allowed = [
      "city",
      "campusArea",
      "budget",
      "moveInMonth",
      "sleepSchedule",
      "studyVibe",
      "foodHabit",
      "cleanliness",
      "smokingDrinking",
      "lookingFor",
      "bio",
    ];

    const updates = {};
    for (const key of allowed) {
      if (req.body && Object.prototype.hasOwnProperty.call(req.body, key)) {
        updates[key] = req.body[key];
      }
    }

    const preference = await Preference.findOneAndUpdate(
      { userId: req.user._id },
      { $set: updates, $setOnInsert: { userId: req.user._id } },
      { new: true, upsert: true, runValidators: true },
    );

    return res.json({ preference });
  } catch (error) {
    return res.status(500).json({ message: "Failed to save preferences.", error: error.message });
  }
});

// GET /api/preferences/matches
router.get("/matches", protect, async (req, res) => {
  try {
    const otherStudents = await User.find({
      _id: { $ne: req.user._id },
      role: "student",
    })
      .select("-password")
      .lean();

    const studentIds = otherStudents.map((s) => s._id);
    const prefs = await Preference.find({ userId: { $in: studentIds } }).lean();
    const prefByUserId = new Map(prefs.map((p) => [String(p.userId), p]));

    const matches = otherStudents.map((student) => ({
      user: student,
      preferences: prefByUserId.get(String(student._id)) || null,
    }));

    return res.json({ matches });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch matches.", error: error.message });
  }
});

module.exports = router;
