const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    ownerName: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Property title is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    type: {
      type: String,
      enum: ["PG", "Flat"],
      required: true,
    },
    gender: {
      type: String,
      enum: ["Girls Only", "Boys Only", "Co-ed"],
      required: true,
    },
    college: {
      type: String,
      required: true,
      trim: true,
    },
    area: {
      type: String,
      trim: true,
      default: "",
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    distanceFromCampus: {
      type: Number,
      default: 0,
    },
    occupancy: {
      type: String,
      trim: true,
      default: "Double",
    },
    totalBeds: {
      type: Number,
      min: 1,
      default: 1,
    },
    availableBeds: {
      type: Number,
      min: 0,
      default: 1,
    },
    rent: {
      type: Number,
      required: true,
      min: 0,
    },
    deposit: {
      type: Number,
      default: 0,
      min: 0,
    },
    amenities: {
      type: [String],
      default: [],
    },
    rules: {
      curfew: {
        type: String,
        trim: true,
        default: "10:00 PM",
      },
      visitors: {
        type: String,
        trim: true,
        default: "Lounge only",
      },
      gateTiming: {
        type: String,
        trim: true,
        default: "6:00 AM – 10:00 PM",
      },
    },
    images: {
      type: [String],
      default: [],
    },
    verified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Listing", listingSchema);
