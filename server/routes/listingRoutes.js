const express = require("express");
const Listing = require("../models/Listing");
const { protect, requireOwner } = require("../middleware/auth");

const router = express.Router();

// GET /api/listings (public, with query filters)
router.get("/", async (req, res) => {
  try {
    const { gender, college, type, occupancy, search, sort } = req.query;
    const filter = {};

    if (gender && gender !== "All") {
      filter.gender = gender;
    }
    if (college && college !== "All Colleges" && college !== "All") {
      filter.college = college;
    }
    if (type && type !== "All") {
      filter.type = type;
    }
    if (occupancy && occupancy !== "Any" && occupancy !== "All") {
      filter.occupancy = { $regex: String(occupancy), $options: "i" };
    }
    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { title: regex },
        { area: regex },
        { address: regex },
        { college: regex },
        { amenities: regex },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === "rent_asc") {
      sortObj = { rent: 1 };
    } else if (sort === "distance_asc") {
      sortObj = { distanceFromCampus: 1 };
    }

    const listings = await Listing.find(filter).sort(sortObj);
    return res.json({ listings });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch listings.", error: error.message });
  }
});

// GET /api/listings/owner/mine (must be before /:id)
router.get("/owner/mine", protect, requireOwner, async (req, res) => {
  try {
    const listings = await Listing.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ listings });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch owner listings.", error: error.message });
  }
});

// GET /api/listings/:id (public)
router.get("/:id", async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found." });
    }
    return res.json({ listing });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Listing not found." });
    }
    return res.status(500).json({ message: "Failed to fetch listing.", error: error.message });
  }
});

// POST /api/listings (owner only)
router.post("/", protect, requireOwner, async (req, res) => {
  try {
    const body = req.body || {};
    const listing = await Listing.create({
      ownerId: req.user._id,
      ownerName: req.user.name,
      title: body.title,
      description: body.description || "",
      type: body.type,
      gender: body.gender,
      college: body.college,
      area: body.area || "",
      address: body.address,
      distanceFromCampus: Number(body.distanceFromCampus) || 0,
      occupancy: body.occupancy || "Double",
      totalBeds: Number(body.totalBeds) || 1,
      availableBeds: Number(body.availableBeds) ?? 1,
      rent: Number(body.rent),
      deposit: Number(body.deposit) || 0,
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
      rules: {
        curfew: body.rules?.curfew || "10:00 PM",
        visitors: body.rules?.visitors || "Lounge only",
        gateTiming: body.rules?.gateTiming || "6:00 AM – 10:00 PM",
      },
      images: Array.isArray(body.images) ? body.images : [],
      verified: true,
    });

    return res.status(201).json({ listing });
  } catch (error) {
    return res.status(400).json({ message: "Failed to create listing.", error: error.message });
  }
});

// PUT /api/listings/:id (owner only, verify ownership)
router.put("/:id", protect, requireOwner, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found." });
    }
    if (String(listing.ownerId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Not authorized to update this listing." });
    }

    const allowed = [
      "title",
      "description",
      "type",
      "gender",
      "college",
      "area",
      "address",
      "distanceFromCampus",
      "occupancy",
      "totalBeds",
      "availableBeds",
      "rent",
      "deposit",
      "amenities",
      "rules",
      "images",
    ];
    for (const key of allowed) {
      if (req.body && Object.prototype.hasOwnProperty.call(req.body, key)) {
        listing[key] = req.body[key];
      }
    }

    await listing.save();
    return res.json({ listing });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Listing not found." });
    }
    return res.status(400).json({ message: "Failed to update listing.", error: error.message });
  }
});

// DELETE /api/listings/:id (owner only, verify ownership)
router.delete("/:id", protect, requireOwner, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found." });
    }
    if (String(listing.ownerId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Not authorized to delete this listing." });
    }

    await listing.deleteOne();
    return res.json({ ok: true, id: req.params.id });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Listing not found." });
    }
    return res.status(500).json({ message: "Failed to delete listing.", error: error.message });
  }
});

module.exports = router;
