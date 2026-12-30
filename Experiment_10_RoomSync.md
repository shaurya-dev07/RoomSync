# Experiment No. 10: Upload MongoDB + Express Project to GitHub

**Aim:** To upload the RoomSync MongoDB and Express.js project to GitHub by creating a repository, maintaining a proper project folder structure, and including `README.md` and `.gitignore` files.

**Project:** RoomSync — MERN + Socket.IO Student Roommate Discovery & PG/Flat Platform

---

## 1. README.md (Summary)

**Overview:** RoomSync is a full-stack MERN + Socket.IO platform helping college students discover compatible roommates, browse campus-verified PGs/flats with zero brokerage, join per-campus Q&A discussions, and chat in real time with matches and property owners.

**Objectives:**
- Build a full-stack MongoDB, Express.js, React, and Node.js app with Socket.IO real-time messaging.
- Implement JWT authentication with role-based access (`student` and `owner`).
- Model relational data with 7 Mongoose collections (`User`, `Preference`, `Listing`, `Conversation`, `Message`, `CommunityPost`, `Inquiry`).
- Exclude secrets (`.env`) and `node_modules/` via `.gitignore` before uploading to GitHub.

**Tech Stack & Key Dependencies:**
- **Frontend (`package.json`):** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Axios, `socket.io-client`, Motion, Lucide React.
- **Backend (`server/package.json`):** Node.js, Express 4, Mongoose 8, Socket.IO 4, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`, `nodemon`.

**Installation & Execution:**
```bash
# Backend
cd server && npm install && cp .env.example .env
node seed.js && npm run dev   # http://localhost:5000/api/health

# Frontend (root)
npm install && cp .env.example .env
npm run dev                   # http://localhost:5173
```

**Folder Structure:**
```text
Room-Sync/
├── .env.example, .gitignore, package.json, README.md, vite.config.ts
├── server/
│   ├── .env.example, package.json, seed.js, server.js
│   ├── config/db.js
│   ├── middleware/auth.js
│   ├── models/ (User, Preference, Listing, Conversation, Message, CommunityPost, Inquiry)
│   └── routes/ (auth, chat, community, inquiry, listing, preference)
└── src/
    ├── App.tsx, index.css, main.tsx
    ├── api/client.ts
    ├── components/layout/ (AppLayout.tsx, AppNavbar.tsx)
    ├── context/UserContext.tsx
    └── pages/ (Home, Auth, Onboarding, Matches, Listings, ListingDetail, Chat, OwnerDashboard, OwnerPropertyManage)
```

---

## 2. Source Code – Backend (Main Parts)

### `server/server.js` — Express, MongoDB, Routes & Socket.IO
```js
const http = require("http");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { Server } = require("socket.io");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const app = express();
const clientOrigin = process.env.CLIENT_URL || "http://localhost:5173";
app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true, message: "RoomSync API running" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/preferences", require("./routes/preferenceRoutes"));
app.use("/api/listings", require("./routes/listingRoutes"));
const { conversationRouter, messageRouter } = require("./routes/chatRoutes");
app.use("/api/conversations", conversationRouter);
app.use("/api/messages", messageRouter);
app.use("/api/community", require("./routes/communityRoutes"));
app.use("/api/inquiries", require("./routes/inquiryRoutes"));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: clientOrigin, methods: ["GET", "POST", "PUT", "DELETE"], credentials: true },
});
app.set("io", io);
io.on("connection", (socket) => {
  socket.on("join_conversation", (id) => id && socket.join(String(id)));
  socket.on("send_message", (msg) => msg?.conversationId && socket.to(String(msg.conversationId)).emit("receive_message", msg));
});
// ... (remaining code truncated for brevity)
server.listen(process.env.PORT || 5000);
```

### `server/models/Inquiry.js` — Core Mongoose Schema
```js
const mongoose = require("mongoose");

const inquirySchema = new mongoose.Schema(
  {
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    studentName: { type: String, trim: true, default: "" },
    studentPhone: { type: String, trim: true, default: "" },
    type: { type: String, enum: ["interest", "visit", "callback"], required: true },
    preferredDate: { type: String, trim: true, default: "" },
    note: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["new", "contacted", "scheduled", "closed"], default: "new" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Inquiry", inquirySchema);
```

### `server/routes/chatRoutes.js` — Protected Route & MongoDB Query
```js
messageRouter.post("/:conversationId", protect, async (req, res) => {
  const { text } = req.body || {};
  if (!text || !String(text).trim()) return res.status(400).json({ message: "Message text is required." });

  const conversation = await Conversation.findById(req.params.conversationId);
  if (!conversation) return res.status(404).json({ message: "Conversation not found." });

  const message = await Message.create({
    conversationId: conversation._id,
    senderId: req.user._id,
    senderName: req.user.name,
    senderRole: req.user.role,
    text: String(text).trim(),
  });
  conversation.updatedAt = new Date();
  await conversation.save();
  req.app.get("io")?.to(String(conversation._id)).emit("receive_message", message);
  return res.status(201).json({ message });
});
// ... (remaining code truncated for brevity)
```

---

## 3. Source Code – Frontend (Main Parts)

### `src/App.tsx` — Main Routing Setup
```tsx
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { UserProvider } from "@/context/UserContext";
// ... (page imports truncated for brevity)

export function App() {
  return (
    <UserProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="onboarding" element={<OnboardingPage />} />
            <Route path="matches" element={<MatchesPage />} />
            <Route path="listings" element={<ListingsPage />} />
            <Route path="listings/:id" element={<ListingDetailPage />} />
            <Route path="owner/dashboard" element={<OwnerDashboardPage />} />
            <Route path="owner/properties/:id" element={<OwnerPropertyManagePage />} />
            <Route path="chat" element={<ChatPage initialTab="messages" />} />
            <Route path="community" element={<ChatPage initialTab="community" />} />
            <Route path="auth" element={<AuthPage />} />
            <Route path="login" element={<AuthPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </UserProvider>
  );
}
```

### `src/api/client.ts` — Axios Instance & JWT Interceptor
```ts
import axios from "axios";

export const TOKEN_STORAGE_KEY = "roomsync_token";
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default apiClient;
```

### `src/components/layout/AppNavbar.tsx` — Role-Aware Navigation Bar
```tsx
const BASE_NAV_LINKS = ["Flats / PGs", "Roommates", "Community"] as const;
const STUDENT_NAV_LINKS = ["Flats / PGs", "Roommates", "Messages", "Community"] as const;
const OWNER_NAV_LINKS = ["Dashboard", "Messages"] as const;

const LINK_TO_PATH: Record<string, string> = {
  "Flats / PGs": "/listings",
  Roommates: "/matches",
  Messages: "/chat?tab=messages",
  Community: "/community",
  Dashboard: "/owner/dashboard",
};

function resolveCurrentLabel(pathname: string): string {
  if (pathname.startsWith("/owner/")) return "Dashboard";
  if (pathname.startsWith("/listings")) return "Flats / PGs";
  if (pathname.startsWith("/matches")) return "Roommates";
  if (pathname.startsWith("/community")) return "Community";
  if (pathname.startsWith("/chat")) return "Messages";
  return "";
}
// ... (remaining code truncated for brevity)
```

---
## 4. `.gitignore` File
```gitignore
node_modules/
server/node_modules/
.env
.env.local
.env.production
.env.*.local
server/.env
server/.env.local
server/.env.production
dist/
build/
logs/
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.vscode/
.idea/
.DS_Store
Thumbs.db
```
---
## 5. GitHub Repository Link
- **URL:** https://github.com/shaurya-dev07/RoomSync
- **Remote:** `origin  git@github.com:shaurya-dev07/RoomSync.git`
---
## 6. Snapshots / Screenshots
- **Fig. 10.1:** Created GitHub repository (`RoomSync`) — `[Insert screenshot]`
- **Fig. 10.2:** Uploaded project folder structure and source files on GitHub — `[Insert screenshot]`
- **Fig. 10.3:** `README.md` file rendered on GitHub — `[Insert screenshot]`
- **Fig. 10.4:** `.gitignore` file on GitHub — `[Insert screenshot]`
- **Fig. 10.5:** Successful `git push` operation in the terminal — `[Insert screenshot]`
- **Fig. 10.6:** Home / Landing page (`/`) UI snapshot — `[Insert screenshot]`
- **Fig. 10.7:** Flats & PGs Listings page (`/listings`) UI snapshot — `[Insert screenshot]`
- **Fig. 10.8:** Real-Time Chat / Owner Dashboard UI snapshot — `[Insert screenshot]`
