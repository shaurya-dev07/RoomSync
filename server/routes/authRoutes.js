const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

const router = express.Router();

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

function sanitizeUser(userDoc) {
  return {
    id: userDoc._id,
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    college: userDoc.college || "",
    phone: userDoc.phone || "",
    verified: Boolean(userDoc.verified),
    createdAt: userDoc.createdAt,
    updatedAt: userDoc.updatedAt,
  };
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, college = "", phone = "" } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Name is required." });
    }
    if (!email || !String(email).trim()) {
      return res.status(400).json({ message: "Email is required." });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedRole = role === "owner" ? "owner" : "student";

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res
        .status(400)
        .json({ message: "An account with this email already exists. Please sign in." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(password), salt);

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: normalizedRole,
      college: String(college).trim(),
      phone: String(phone).trim(),
    });

    const token = signToken(user._id);
    return res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: "Registration failed.", error: error.message });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!user) {
      return res
        .status(401)
        .json({ message: "No account found with this email. Please sign up first." });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Incorrect password. Please try again." });
    }

    if (role && user.role !== role) {
      const registeredLabel = user.role === "owner" ? "Property Owner" : "Student";
      return res.status(403).json({
        message: `This email is registered as a ${registeredLabel}. Please switch tabs.`,
      });
    }

    const token = signToken(user._id);
    return res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: "Login failed.", error: error.message });
  }
});

// GET /api/auth/me
router.get("/me", protect, async (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;
