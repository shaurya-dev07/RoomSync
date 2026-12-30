# RoomSync

**RoomSync** is a full-stack **MERN + Socket.IO** student roommate discovery and PG/flat accommodation platform. It helps college students find compatible roommates based on lifestyle preferences, browse campus-verified PGs and shared flats with zero brokerage, ask questions in a Campus Community forum, and chat in real time with both matches and property owners. Property owners get a dedicated dashboard to publish listings and track student inquiries (interest, scheduled visits, and callback requests).

---

## Objectives

- Build a complete full-stack web application using **MongoDB**, **Express.js**, **React**, and **Node.js** (MERN) with real-time **Socket.IO** messaging.
- Implement secure JWT authentication with role-based access control for **Students** and **Property Owners**.
- Model relational application data cleanly in **MongoDB** using **Mongoose** schemas.
- Provide lifestyle-based roommate onboarding, multi-filter PG/flat discovery (including explicit gender eligibility and campus filters), and real-time inquiry tracking.
- Maintain repository hygiene and security by excluding secrets (`.env`) and dependencies (`node_modules/`) via `.gitignore` before uploading to GitHub.

---

## Technologies Used

### Frontend
- **React 19** with **TypeScript**
- **Vite** (dev server & bundler)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM v7**
- **Axios** (REST API client with JWT bearer interceptor)
- **Socket.IO Client** (real-time 1:1 messaging)
- **Motion** (`motion` / animations) & **Lucide React** (icons)

### Backend
- **Node.js** & **Express.js**
- **Socket.IO** (room-based real-time chat server)
- **Mongoose** (MongoDB ODM)
- **JSON Web Tokens (`jsonwebtoken`)** (authentication & protected routes)
- **bcryptjs** (password hashing)
- **CORS** & **dotenv**

### Database (MongoDB + Mongoose)
The backend defines 7 Mongoose models (6 core collections plus `Inquiry` for owner lead tracking):
1. **`User`** (`server/models/User.js`) — Accounts for `student` and `owner` roles, hashed passwords, college, phone, verification flag.
2. **`Preference`** (`server/models/Preference.js`) — Student roommate preferences (city, campus area, budget, move-in timing, sleep/study vibe, food habit, cleanliness, bio).
3. **`Listing`** (`server/models/Listing.js`) — PG & Flat listings with explicit `gender` (`Girls Only` / `Boys Only` / `Co-ed`), college, distance, rent, deposit, bed counts, amenities, rules, and photos.
4. **`Conversation`** (`server/models/Conversation.js`) — 1:1 threads (`match` or `owner`) linking participants and optional listing references.
5. **`Message`** (`server/models/Message.js`) — Individual chat messages scoped to a `Conversation`.
6. **`CommunityPost`** (`server/models/CommunityPost.js`) — Per-campus Q&A posts with upvotes and embedded replies.
7. **`Inquiry`** (`server/models/Inquiry.js`) — Student lead tracking (`interest`, `visit`, `callback`) with owner-managed status (`new`, `contacted`, `scheduled`, `closed`).

### Tools
- **Git & GitHub** (version control & hosting)
- **Nodemon** (backend auto-reload during development)
- **MongoDB / MongoDB Atlas**

---

## Folder Structure

```text
Room-Sync/
├── .env.example                 # Frontend environment variable template
├── .gitignore                   # Git ignore rules (env files, node_modules, builds, logs)
├── index.html                   # Vite HTML entry point
├── package.json                 # Frontend dependencies and scripts
├── README.md                    # Project documentation
├── vite.config.ts               # Vite configuration
├── server/
│   ├── .env.example             # Backend environment variable template
│   ├── package.json             # Backend dependencies and scripts
│   ├── seed.js                  # Seeds 12 sample NCR campus PG/flat listings
│   ├── server.js                # Express + Socket.IO server entry point
│   ├── config/
│   │   └── db.js                # MongoDB / Mongoose connection helper
│   ├── middleware/
│   │   └── auth.js              # JWT protect & requireOwner middleware
│   ├── models/
│   │   ├── CommunityPost.js
│   │   ├── Conversation.js
│   │   ├── Inquiry.js
│   │   ├── Listing.js
│   │   ├── Message.js
│   │   ├── Preference.js
│   │   └── User.js
│   └── routes/
│       ├── authRoutes.js        # /api/auth
│       ├── chatRoutes.js        # /api/conversations & /api/messages
│       ├── communityRoutes.js   # /api/community
│       ├── inquiryRoutes.js     # /api/inquiries
│       ├── listingRoutes.js     # /api/listings
│       └── preferenceRoutes.js  # /api/preferences
└── src/
    ├── App.tsx                  # Route definitions
    ├── index.css                # Global styles & Tailwind theme tokens
    ├── main.tsx                 # React root mount
    ├── api/
    │   └── client.ts            # Configured Axios instance with JWT interceptor
    ├── components/
    │   ├── layout/
    │   │   ├── AppLayout.tsx
    │   │   └── AppNavbar.tsx
    │   ├── shared/
    │   │   └── PagePlaceholder.tsx
    │   └── uibrik/
    │       └── classic-navbar/
    ├── context/
    │   └── UserContext.tsx      # Auth session, preferences & conversation helpers
    ├── data/
    │   ├── chat.ts              # Chat/Community types, seed fallback & normalizers
    │   └── listings.ts          # Listing types, distance helpers & normalizers
    ├── lib/
    │   └── utils.ts
    └── pages/
        ├── AuthPage.tsx
        ├── ChatPage.tsx
        ├── HomePage.tsx
        ├── ListingDetailPage.tsx
        ├── ListingsPage.tsx
        ├── MatchesPage.tsx
        ├── NotFoundPage.tsx
        ├── OnboardingPage.tsx
        ├── OwnerDashboardPage.tsx
        └── OwnerPropertyManagePage.tsx
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/roomsync`) or a **MongoDB Atlas** connection string
- **Git**

---

## Installation & Execution

### 1. Clone the Repository
```bash
git clone https://github.com/shaurya-dev07/RoomSync.git
cd RoomSync
```

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
cp .env.example .env
```
Update `server/.env` with your real values:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/roomsync
JWT_SECRET=your_super_secret_jwt_key
CLIENT_URL=http://localhost:5173
```

Seed the sample NCR campus listings (safe to run once; skips if listings already exist):
```bash
node seed.js
```

Start the backend server:
```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```
Verify the API health check at: `http://localhost:5000/api/health`

### 3. Frontend Setup (Root Folder)
Open a new terminal in the project root:
```bash
npm install
cp .env.example .env
```
Confirm `.env` contains:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the Vite development server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Key Dependencies

### Frontend (`package.json`)
| Package | Version | Purpose |
| --- | --- | --- |
| `react` / `react-dom` | `^19.3.1` | UI framework |
| `react-router-dom` | `^7.18.8` | Client-side routing |
| `axios` | `^1.22.0` | HTTP requests to REST API |
| `socket.io-client` | `^4.8.4` | Real-time messaging client |
| `lucide-react` | `^1.94.0` | Icon library |
| `motion` | `^15.0.3` | UI animations |
| `clsx` / `tailwind-merge` | `^2.1.1` / `^3.7.3` | Utility class merging |
| `tailwindcss` / `@tailwindcss/vite` | `^4.3.5` | Styling |
| `typescript` | `^7.1.2` | Type checking |
| `vite` | `^8.4.4` | Dev server & build tool |

### Backend (`server/package.json`)
| Package | Version | Purpose |
| --- | --- | --- |
| `express` | `^4.21.2` | REST API framework |
| `mongoose` | `^8.9.5` | MongoDB ODM |
| `socket.io` | `^4.8.4` | Real-time WebSocket server |
| `jsonwebtoken` | `^9.0.2` | JWT auth tokens |
| `bcryptjs` | `^2.4.3` | Password hashing |
| `cors` | `^2.8.5` | Cross-origin requests |
| `dotenv` | `^16.4.7` | Environment variable loader |
| `nodemon` (dev) | `^3.1.9` | Auto-restart during dev |

---

## Security Note

- Sensitive environment files (`.env`, `.env.local`, `.env.production`, `server/.env`, `server/.env.local`, `server/.env.production`) and dependency folders (`node_modules/`, `server/node_modules/`) are excluded via `.gitignore` and **must never be committed to GitHub**.
- Only `.env.example` and `server/.env.example` template files are tracked to document the required configuration keys.
