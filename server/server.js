const http = require("http");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { Server } = require("socket.io");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const preferenceRoutes = require("./routes/preferenceRoutes");
const listingRoutes = require("./routes/listingRoutes");
const { conversationRouter, messageRouter } = require("./routes/chatRoutes");
const communityRoutes = require("./routes/communityRoutes");
const inquiryRoutes = require("./routes/inquiryRoutes");

dotenv.config();
connectDB();

const app = express();

const clientOrigin = process.env.CLIENT_URL || "http://localhost:5173";

app.use(
  cors({
    origin: clientOrigin,
    credentials: true,
  }),
);
app.use(express.json());

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, message: "RoomSync API running" });
});

// REST API routes
app.use("/api/auth", authRoutes);
app.use("/api/preferences", preferenceRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/conversations", conversationRouter);
app.use("/api/messages", messageRouter);
app.use("/api/community", communityRoutes);
app.use("/api/inquiries", inquiryRoutes);

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: clientOrigin,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
});

app.set("io", io);

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on("join_conversation", (conversationId) => {
    if (!conversationId) return;
    const room = String(conversationId);
    socket.join(room);
    console.log(`Socket ${socket.id} joined conversation: ${room}`);
  });

  socket.on("send_message", (message) => {
    if (!message || !message.conversationId) return;
    const room = String(message.conversationId);
    console.log(`Socket ${socket.id} send_message to room: ${room}`);
    socket.to(room).emit("receive_message", message);
  });

  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`RoomSync server running on http://localhost:${PORT}`);
});
