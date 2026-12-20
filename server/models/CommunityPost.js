const mongoose = require("mongoose");

const replySchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    authorRole: {
      type: String,
      enum: ["student", "owner"],
      required: true,
    },
    text: {
      type: String,
      required: [true, "Reply text is required"],
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true },
);

const communityPostSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    authorRole: {
      type: String,
      enum: ["student", "owner"],
      required: true,
    },
    college: {
      type: String,
      required: true,
      trim: true,
    },
    question: {
      type: String,
      required: [true, "Question is required"],
      trim: true,
    },
    details: {
      type: String,
      trim: true,
      default: "",
    },
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    replies: {
      type: [replySchema],
      default: [],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("CommunityPost", communityPostSchema);
