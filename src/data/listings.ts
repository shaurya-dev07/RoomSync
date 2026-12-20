export type ListingGender = "Girls Only" | "Boys Only" | "Co-ed";
export type ListingType = "PG" | "Flat";
export type ListingCollege =
  | "ABES EC"
  | "KIET"
  | "Galgotias"
  | "NIET"
  | "JSS Noida"
  | "AKGEC";
export type OccupancyOption = "Single" | "Double" | "Triple";

export interface Listing {
  id: string;
  title: string;
  gender: ListingGender;
  genderSubtitle?: string;
  type: ListingType;
  occupancy: string;
  occupancyOptions: OccupancyOption[];
  rent: number;
  rentNote?: string;
  deposit: number;
  locality: string;
  college: ListingCollege;
  distanceKm: number;
  amenities: string[];
  verified: boolean;
  houseRules: string[];
  image: string;
  ownerName: string;
  description: string;
}

export const GENDER_FILTERS = ["All", "Girls Only", "Boys Only", "Co-ed"] as const;
export const COLLEGE_FILTERS = [
  "All Colleges",
  "ABES EC",
  "KIET",
  "Galgotias",
  "NIET",
  "JSS Noida",
  "AKGEC",
] as const;
export const TYPE_FILTERS = ["All", "PG", "Flat"] as const;
export const OCCUPANCY_FILTERS = ["Any", "Single", "Double", "Triple"] as const;
export const AMENITY_OPTIONS = [
  "WiFi",
  "AC",
  "Food",
  "Power Backup",
  "Washing Machine",
  "Study Table",
  "RO",
  "24x7 Security",
  "Lift",
  "Semi-Furnished",
] as const;

export const INITIAL_LISTINGS: Listing[] = [
  // Near ABES Engineering College (Ghaziabad)
  {
    id: "shashi-girls-pg",
    title: "Shashi Girls PG",
    gender: "Girls Only",
    type: "PG",
    occupancy: "Double",
    occupancyOptions: ["Double"],
    rent: 7000,
    deposit: 7000,
    locality: "Crossings Republik Road",
    college: "ABES EC",
    distanceKm: 0.8,
    amenities: ["WiFi", "AC", "Power Backup", "Food"],
    verified: true,
    ownerName: "Shashi Bala",
    description:
      "Well-kept girls PG minutes from ABES EC with home-style meals, ventilated double rooms, and reliable inverter backup.",
    houseRules: [
      "Gate entry closes at 9:30 PM (late pass with prior notice)",
      "Vegetarian home-cooked meals included",
      "Visitors permitted only in the ground-floor lounge",
      "1-month notice period before vacating",
    ],
    image:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=960&q=80",
  },
  {
    id: "ganesha-pg",
    title: "Ganesha PG",
    gender: "Boys Only",
    type: "PG",
    occupancy: "Double / Triple",
    occupancyOptions: ["Double", "Triple"],
    rent: 6000,
    deposit: 6000,
    locality: "Dundahera, Crossings Republik",
    college: "ABES EC",
    distanceKm: 0.7,
    amenities: ["WiFi", "AC", "Food", "Power Backup"],
    verified: true,
    ownerName: "Rajesh Sharma",
    description:
      "Affordable boys accommodation walking distance from ABES Engineering College with freshly prepared meals and high-speed WiFi.",
    houseRules: [
      "Quiet hours observed from 11:00 PM to 6:30 AM",
      "No smoking inside bedrooms",
      "Electricity billed separately as per sub-meter",
      "Valid college ID required at move-in",
    ],
    image:
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=960&q=80",
  },
  {
    id: "ajnara-gen-x-2bhk",
    title: "2 BHK in Ajnara Gen X",
    gender: "Girls Only",
    genderSubtitle: "Flatmates",
    type: "Flat",
    occupancy: "Double",
    occupancyOptions: ["Double"],
    rent: 8500,
    rentNote: "per bed (₹17,000 flat)",
    deposit: 8500,
    locality: "Crossings Republik",
    college: "ABES EC",
    distanceKm: 1.2,
    amenities: ["Semi-Furnished", "Security", "Lift", "WiFi"],
    verified: true,
    ownerName: "Meera Nair (Tenant Lead)",
    description:
      "Bright 2 BHK flat inside a gated society with lift access, modular kitchen, balcony, and 24×7 society security.",
    houseRules: [
      "Shared kitchen and utility bills split equally",
      "No loud music after 10:30 PM",
      "Maintenance included in monthly rent",
      "6-month minimum stay preferred",
    ],
    image:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=960&q=80",
  },
  {
    id: "mothers-homes-pg",
    title: "Mothers Homes PG",
    gender: "Co-ed",
    type: "PG",
    occupancy: "Double",
    occupancyOptions: ["Double"],
    rent: 9500,
    deposit: 9500,
    locality: "Crossings Republik Road",
    college: "ABES EC",
    distanceKm: 1.7,
    amenities: ["Food", "AC", "WiFi", "Power Backup"],
    verified: true,
    ownerName: "Anil Verma",
    description:
      "Comfortable co-ed PG with separate floors, spacious wardrobes, daily housekeeping, and nutritious meals.",
    houseRules: [
      "Separate floors for boys and girls",
      "Daily room cleaning included",
      "Biometric entry with CCTV in corridors",
      "1-month security deposit refundable on exit",
    ],
    image:
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=960&q=80",
  },

  // Near KIET Group of Institutions (Muradnagar, Ghaziabad)
  {
    id: "prime-living-pg",
    title: "Prime Living PG",
    gender: "Boys Only",
    type: "PG",
    occupancy: "Single / Double",
    occupancyOptions: ["Single", "Double"],
    rent: 5500,
    deposit: 5500,
    locality: "Muradnagar",
    college: "KIET",
    distanceKm: 0.4,
    amenities: ["AC", "WiFi", "Food", "Power Backup"],
    verified: true,
    ownerName: "Vikram Tyagi",
    description:
      "Quiet student-focused PG just 400 meters from KIET campus with study-friendly rooms, RO water, and regular meal timings.",
    houseRules: [
      "No alcohol or smoking on premises",
      "Dinner served until 9:30 PM",
      "Two-wheeler parking available inside",
      "Parent contact details required on registration",
    ],
    image:
      "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=960&q=80",
  },
  {
    id: "kiet-2bhk-apartment",
    title: "2 BHK Student Apartment (Muradnagar)",
    gender: "Girls Only",
    type: "Flat",
    occupancy: "Single / Double",
    occupancyOptions: ["Single", "Double"],
    rent: 4500,
    deposit: 4500,
    locality: "Near KIET Main Gate",
    college: "KIET",
    distanceKm: 0.4,
    amenities: ["Study Table", "Almirah", "WiFi", "Food"],
    verified: true,
    ownerName: "Sunita Garg",
    description:
      "Budget-friendly furnished 2 BHK right beside KIET Main Gate, featuring individual study tables, almirahs, and optional tiffin service.",
    houseRules: [
      "Dedicated study hours from 8:00 PM onwards",
      "Optional home tiffin billed monthly",
      "Keep common kitchen clean after use",
      "1-month notice prior to move-out",
    ],
    image:
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=960&q=80",
  },

  // Near Galgotias University (Greater Noida)
  {
    id: "alice-girls-pg",
    title: "Alice Girls PG",
    gender: "Girls Only",
    type: "PG",
    occupancy: "Double / Triple",
    occupancyOptions: ["Double", "Triple"],
    rent: 10999,
    deposit: 10000,
    locality: "Pari Chowk Area, Greater Noida",
    college: "Galgotias",
    distanceKm: 1.2,
    amenities: ["AC", "Food", "WiFi", "Power Backup"],
    verified: true,
    ownerName: "Kavita Singh",
    description:
      "Modern girls PG near Pari Chowk offering bright air-conditioned rooms, attached balconies, nutritious food, and reliable WiFi.",
    houseRules: [
      "Entry cutoff at 10:00 PM",
      "No outside overnight guests allowed",
      "Laundry and housekeeping included twice a week",
      "Zero brokerage fee",
    ],
    image:
      "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=960&q=80",
  },
  {
    id: "siddhi-pg",
    title: "Siddhi PG",
    gender: "Co-ed",
    type: "PG",
    occupancy: "Double / Triple",
    occupancyOptions: ["Double", "Triple"],
    rent: 8000,
    deposit: 8000,
    locality: "Sector 17A, Greater Noida",
    college: "Galgotias",
    distanceKm: 0.9,
    amenities: ["Food", "Washing Machine", "RO", "WiFi", "Study Table"],
    verified: true,
    ownerName: "Deepak Yadav",
    description:
      "Student-friendly PG in Sector 17A close to Galgotias University with RO drinking water, washing machine access, and dedicated study desks.",
    houseRules: [
      "Separate wings for male and female residents",
      "Washing machine open from 7:00 AM to 9:00 PM",
      "No loud gatherings on weeknights",
      "Refundable deposit settled within 7 days of checkout",
    ],
    image:
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=960&q=80",
  },

  // Near NIET (Knowledge Park 2, Greater Noida)
  {
    id: "kp2-girls-pg",
    title: "Knowledge Park 2 Girls PG",
    gender: "Girls Only",
    type: "PG",
    occupancy: "Single / Double / Triple",
    occupancyOptions: ["Single", "Double", "Triple"],
    rent: 10000,
    deposit: 10000,
    locality: "Knowledge Park 2",
    college: "NIET",
    distanceKm: 0.5,
    amenities: ["WiFi", "AC", "Food", "24x7 Security"],
    verified: true,
    ownerName: "Neha Chaudhary",
    description:
      "Safe, well-monitored girls PG steps from NIET with round-the-clock security guard, CCTV coverage, and wholesome daily meals.",
    houseRules: [
      "24×7 female warden available on site",
      "Entry curfew at 9:30 PM on weekdays",
      "Visitor lounge access until 7:00 PM",
      "AC electricity charged as per actual meter",
    ],
    image:
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=960&q=80",
  },
  {
    id: "living-athens-house-pg",
    title: "Living Athens House PG",
    gender: "Boys Only",
    type: "PG",
    occupancy: "Double / Triple",
    occupancyOptions: ["Double", "Triple"],
    rent: 8500,
    deposit: 8500,
    locality: "Knowledge Park 2",
    college: "NIET",
    distanceKm: 0.6,
    amenities: ["4 Meals/Day", "AC", "WiFi", "Gaming Zone"],
    verified: true,
    ownerName: "Rohan Khanna",
    description:
      "Lively yet well-managed boys residence offering 4 meals a day, high-speed fiber WiFi, air-conditioned rooms, and a common gaming lounge.",
    houseRules: [
      "Common gaming zone closes at 11:00 PM",
      "No smoking inside rooms",
      "Biometric attendance for safety",
      "Guests allowed in lounge only",
    ],
    image:
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=960&q=80",
  },

  // Near JSS Academy of Technical Education (Sector 62, Noida)
  {
    id: "vibestay-girls-pg",
    title: "VibeStay Girls PG",
    gender: "Girls Only",
    type: "PG",
    occupancy: "Double / Triple",
    occupancyOptions: ["Double", "Triple"],
    rent: 6999,
    deposit: 7000,
    locality: "Sector 62, NH-24 Noida",
    college: "JSS Noida",
    distanceKm: 0.6,
    amenities: ["AC", "Food", "Power Backup", "WiFi"],
    verified: true,
    ownerName: "Pooja Malhotra",
    description:
      "Calm, sunlit girls PG right along Sector 62 with easy metro access, power backup, home-style meals, and quiet study corners.",
    houseRules: [
      "Main gate locks at 10:00 PM",
      "No overnight outside guests",
      "Quiet hours after 11:00 PM",
      "1-month notice period required",
    ],
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=960&q=80",
  },

  // Near AKGEC (Ajay Kumar Garg Engineering College, Ghaziabad)
  {
    id: "kd-girls-pg",
    title: "KD Girls PG",
    gender: "Girls Only",
    type: "PG",
    occupancy: "Double",
    occupancyOptions: ["Double"],
    rent: 4600,
    deposit: 5000,
    locality: "Avantika Colony, Shastri Nagar",
    college: "AKGEC",
    distanceKm: 0.4,
    amenities: ["WiFi", "AC", "Food", "Power Backup"],
    verified: true,
    ownerName: "Kiran Devi",
    description:
      "Pocket-friendly, safe girls PG in Avantika Colony just a short walk from AKGEC with dependable WiFi, AC rooms, and daily meals.",
    houseRules: [
      "Entry gate closes at 9:00 PM",
      "Home-cooked breakfast and dinner included",
      "Visitors allowed with prior warden approval",
      "Electricity as per sub-meter usage",
    ],
    image:
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=960&q=80",
  },
];
