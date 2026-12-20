const mongoose = require("mongoose");

const preferenceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    city: {
      type: String,
      trim: true,
      default: "Ghaziabad",
    },
    campusArea: {
      type: String,
      trim: true,
      default: "",
    },
    budget: {
      type: Number,
      default: 8500,
    },
    moveInMonth: {
      type: String,
      trim: true,
      default: "Next Month",
    },
    sleepSchedule: {
      type: String,
      trim: true,
      default: "Early Bird",
    },
    studyVibe: {
      type: String,
      trim: true,
      default: "Quiet Room",
    },
    foodHabit: {
      type: String,
      trim: true,
      default: "Veg",
    },
    cleanliness: {
      type: Number,
      min: 1,
      max: 5,
      default: 4,
    },
    smokingDrinking: {
      type: String,
      trim: true,
      default: "Non-smoker / Non-drinker",
    },
    lookingFor: {
      type: String,
      trim: true,
      default: "Either",
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Preference", preferenceSchema);
