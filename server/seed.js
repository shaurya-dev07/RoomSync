const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const User = require("./models/User");
const Listing = require("./models/Listing");

dotenv.config();

const SEED_LISTINGS = [
  {
    title: "Shashi Girls PG",
    description:
      "Well-kept girls PG minutes from ABES EC with home-style meals, ventilated double rooms, and reliable inverter backup.",
    type: "PG",
    gender: "Girls Only",
    college: "ABES EC",
    area: "Crossings Republik Road",
    address: "Plot 14, Crossings Republik Road, Near ABES EC, Ghaziabad",
    distanceFromCampus: 0.8,
    occupancy: "Double",
    totalBeds: 6,
    availableBeds: 2,
    rent: 7000,
    deposit: 7000,
    amenities: ["WiFi", "AC", "Power Backup", "Food"],
    rules: {
      curfew: "9:30 PM",
      visitors: "Lounge only until 7 PM",
      gateTiming: "6:00 AM – 9:30 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Shashi Bala",
    verified: true,
  },
  {
    title: "Ganesha PG",
    description:
      "Affordable boys accommodation walking distance from ABES Engineering College with freshly prepared meals and high-speed WiFi.",
    type: "PG",
    gender: "Boys Only",
    college: "ABES EC",
    area: "Dundahera, Crossings Republik",
    address: "Lane 3, Dundahera, Crossings Republik, Ghaziabad",
    distanceFromCampus: 0.7,
    occupancy: "Double / Triple",
    totalBeds: 9,
    availableBeds: 3,
    rent: 6000,
    deposit: 6000,
    amenities: ["WiFi", "AC", "Food", "Power Backup"],
    rules: {
      curfew: "10:30 PM",
      visitors: "Daytime only",
      gateTiming: "5:30 AM – 10:30 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Rajesh Sharma",
    verified: true,
  },
  {
    title: "2 BHK in Ajnara Gen X",
    description:
      "Bright 2 BHK flat inside a gated society with lift access, modular kitchen, balcony, and 24×7 society security.",
    type: "Flat",
    gender: "Girls Only",
    college: "ABES EC",
    area: "Crossings Republik",
    address: "Tower C, Ajnara Gen X, Crossings Republik, Ghaziabad",
    distanceFromCampus: 1.2,
    occupancy: "Double",
    totalBeds: 4,
    availableBeds: 2,
    rent: 8500,
    deposit: 8500,
    amenities: ["Semi-Furnished", "Security", "Lift", "WiFi", "Parking"],
    rules: {
      curfew: "Flexible",
      visitors: "Prior flatmate consent",
      gateTiming: "24×7 Society Security",
    },
    images: [
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Meera Nair",
    verified: true,
  },
  {
    title: "Mothers Homes PG",
    description:
      "Comfortable co-ed PG with separate floors, spacious wardrobes, daily housekeeping, and nutritious meals.",
    type: "PG",
    gender: "Co-ed",
    college: "ABES EC",
    area: "Crossings Republik Road",
    address: "Sector 2, Crossings Republik Road, Ghaziabad",
    distanceFromCampus: 1.7,
    occupancy: "Double",
    totalBeds: 8,
    availableBeds: 3,
    rent: 9500,
    deposit: 9500,
    amenities: ["Food", "AC", "WiFi", "Power Backup", "Laundry"],
    rules: {
      curfew: "10:00 PM",
      visitors: "Common area until 8 PM",
      gateTiming: "6:00 AM – 10:00 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Anil Verma",
    verified: true,
  },
  {
    title: "Prime Living PG",
    description:
      "Quiet student-focused PG just 400 meters from KIET campus with study-friendly rooms, RO water, and regular meal timings.",
    type: "PG",
    gender: "Boys Only",
    college: "KIET",
    area: "Muradnagar",
    address: "NH-58 Service Road, Muradnagar, Ghaziabad",
    distanceFromCampus: 0.4,
    occupancy: "Single / Double",
    totalBeds: 6,
    availableBeds: 2,
    rent: 5500,
    deposit: 5500,
    amenities: ["AC", "WiFi", "Food", "Power Backup", "Parking"],
    rules: {
      curfew: "10:00 PM",
      visitors: "Allowed in lounge",
      gateTiming: "5:30 AM – 10:00 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Vikram Tyagi",
    verified: true,
  },
  {
    title: "2 BHK Student Apartment (Muradnagar)",
    description:
      "Budget-friendly furnished 2 BHK right beside KIET Main Gate, featuring individual study tables, almirahs, and optional tiffin service.",
    type: "Flat",
    gender: "Girls Only",
    college: "KIET",
    area: "Near KIET Main Gate",
    address: "Shyam Enclave, Near KIET Main Gate, Muradnagar",
    distanceFromCampus: 0.4,
    occupancy: "Single / Double",
    totalBeds: 4,
    availableBeds: 1,
    rent: 4500,
    deposit: 4500,
    amenities: ["Study Table", "Almirah", "WiFi", "Food"],
    rules: {
      curfew: "9:00 PM",
      visitors: "Female guests daytime",
      gateTiming: "6:00 AM – 9:00 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Sunita Garg",
    verified: true,
  },
  {
    title: "Alice Girls PG",
    description:
      "Modern girls PG near Pari Chowk offering bright air-conditioned rooms, attached balconies, nutritious food, and reliable WiFi.",
    type: "PG",
    gender: "Girls Only",
    college: "Galgotias",
    area: "Pari Chowk Area, Greater Noida",
    address: "Block B, Pari Chowk Area, Greater Noida",
    distanceFromCampus: 1.2,
    occupancy: "Double / Triple",
    totalBeds: 10,
    availableBeds: 4,
    rent: 10999,
    deposit: 10000,
    amenities: ["AC", "Food", "WiFi", "Power Backup", "Laundry"],
    rules: {
      curfew: "10:00 PM",
      visitors: "Lounge only until 7 PM",
      gateTiming: "6:00 AM – 10:00 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Kavita Singh",
    verified: true,
  },
  {
    title: "Siddhi PG",
    description:
      "Student-friendly PG in Sector 17A close to Galgotias University with RO drinking water, washing machine access, and dedicated study desks.",
    type: "PG",
    gender: "Co-ed",
    college: "Galgotias",
    area: "Sector 17A, Greater Noida",
    address: "Plot 28, Sector 17A, Greater Noida",
    distanceFromCampus: 0.9,
    occupancy: "Double / Triple",
    totalBeds: 12,
    availableBeds: 5,
    rent: 8000,
    deposit: 8000,
    amenities: ["Food", "Laundry", "WiFi", "Study Table", "Parking"],
    rules: {
      curfew: "10:30 PM",
      visitors: "Common area until 8 PM",
      gateTiming: "6:00 AM – 10:30 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Deepak Yadav",
    verified: true,
  },
  {
    title: "Knowledge Park 2 Girls PG",
    description:
      "Safe, well-monitored girls PG steps from NIET with round-the-clock security guard, CCTV coverage, and wholesome daily meals.",
    type: "PG",
    gender: "Girls Only",
    college: "NIET",
    area: "Knowledge Park 2",
    address: "Plot 9, Knowledge Park 2, Greater Noida",
    distanceFromCampus: 0.5,
    occupancy: "Single / Double / Triple",
    totalBeds: 9,
    availableBeds: 3,
    rent: 10000,
    deposit: 10000,
    amenities: ["WiFi", "AC", "Food", "Power Backup"],
    rules: {
      curfew: "9:30 PM",
      visitors: "Lounge until 7 PM",
      gateTiming: "6:00 AM – 9:30 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Neha Chaudhary",
    verified: true,
  },
  {
    title: "Living Athens House PG",
    description:
      "Lively yet well-managed boys residence offering 4 meals a day, high-speed fiber WiFi, air-conditioned rooms, and a common gaming lounge.",
    type: "PG",
    gender: "Boys Only",
    college: "NIET",
    area: "Knowledge Park 2",
    address: "Block D, Knowledge Park 2, Greater Noida",
    distanceFromCampus: 0.6,
    occupancy: "Double / Triple",
    totalBeds: 12,
    availableBeds: 4,
    rent: 8500,
    deposit: 8500,
    amenities: ["Food", "AC", "WiFi", "Parking"],
    rules: {
      curfew: "11:00 PM",
      visitors: "Lounge only",
      gateTiming: "24×7 Biometric Entry",
    },
    images: [
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Rohan Khanna",
    verified: true,
  },
  {
    title: "VibeStay Girls PG",
    description:
      "Calm, sunlit girls PG right along Sector 62 with easy metro access, power backup, home-style meals, and quiet study corners.",
    type: "PG",
    gender: "Girls Only",
    college: "JSS Noida",
    area: "Sector 62, NH-24 Noida",
    address: "C-42, Sector 62, NH-24, Noida",
    distanceFromCampus: 0.6,
    occupancy: "Double / Triple",
    totalBeds: 8,
    availableBeds: 2,
    rent: 6999,
    deposit: 7000,
    amenities: ["AC", "Food", "Power Backup", "WiFi", "Laundry"],
    rules: {
      curfew: "10:00 PM",
      visitors: "Daytime lounge access",
      gateTiming: "6:00 AM – 10:00 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Pooja Malhotra",
    verified: true,
  },
  {
    title: "KD Girls PG",
    description:
      "Pocket-friendly, safe girls PG in Avantika Colony just a short walk from AKGEC with dependable WiFi, AC rooms, and daily meals.",
    type: "PG",
    gender: "Girls Only",
    college: "AKGEC",
    area: "Avantika Colony, Shastri Nagar",
    address: "G-18, Avantika Colony, Shastri Nagar, Ghaziabad",
    distanceFromCampus: 0.4,
    occupancy: "Double",
    totalBeds: 6,
    availableBeds: 2,
    rent: 4600,
    deposit: 5000,
    amenities: ["WiFi", "AC", "Food", "Power Backup"],
    rules: {
      curfew: "9:00 PM",
      visitors: "With prior warden approval",
      gateTiming: "6:00 AM – 9:00 PM",
    },
    images: [
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80",
    ],
    ownerName: "Kiran Devi",
    verified: true,
  },
];

async function runSeed() {
  await connectDB();

  const existingCount = await Listing.countDocuments();
  if (existingCount > 0) {
    console.log(`Listings collection already has ${existingCount} docs. Skipping seed.`);
    await mongoose.disconnect();
    return;
  }

  let seedOwner = await User.findOne({ email: "owner@roomsync.in" });
  if (!seedOwner) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash("roomsync123", salt);
    seedOwner = await User.create({
      name: "RoomSync Verified Partner",
      email: "owner@roomsync.in",
      password: hashedPassword,
      role: "owner",
      phone: "9876543210",
      verified: true,
    });
  }

  const docs = SEED_LISTINGS.map((item) => ({
    ...item,
    ownerId: seedOwner._id,
  }));

  await Listing.insertMany(docs);
  console.log(`Seeded ${docs.length} NCR campus listings.`);
  await mongoose.disconnect();
}

runSeed().catch((error) => {
  console.error("Seed failed:", error.message);
  process.exit(1);
});
