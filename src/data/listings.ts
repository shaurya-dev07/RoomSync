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
  fullAddress?: string;
  college: ListingCollege;
  distanceKm: number;
  amenities: string[];
  verified: boolean;
  houseRules: string[];
  image: string;
  images?: string[];
  ownerId?: string;
  ownerName: string;
  description: string;
  bedsTotal?: number;
  bedsAvailable?: number;
  rating?: number;
  reviewCount?: number;
  curfew?: string;
  visitors?: string;
  gateTiming?: string;
}

export const CUSTOM_LISTINGS_KEY = "roomsync_custom_listings";
export const SHORTLIST_KEY = "roomsync_shortlisted_listings";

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
export const COLLEGES_ONLY: ListingCollege[] = [
  "ABES EC",
  "KIET",
  "Galgotias",
  "NIET",
  "JSS Noida",
  "AKGEC",
];
export const TYPE_FILTERS = ["All", "PG", "Flat"] as const;
export const OCCUPANCY_FILTERS = ["Any", "Single", "Double", "Triple"] as const;
export const AMENITY_OPTIONS = [
  "WiFi",
  "AC",
  "Food",
  "Laundry",
  "Parking",
  "Power Backup",
] as const;

export const FALLBACK_GALLERY_IMAGES = [
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
];

// Approximate inter-campus road distances (km) for the interactive Campus Distance Card
export const CAMPUS_DISTANCE_MATRIX: Record<
  ListingCollege,
  Record<ListingCollege, number>
> = {
  "ABES EC": {
    "ABES EC": 0,
    KIET: 17.5,
    Galgotias: 32.4,
    NIET: 29.8,
    "JSS Noida": 8.6,
    AKGEC: 6.4,
  },
  KIET: {
    "ABES EC": 17.5,
    KIET: 0,
    Galgotias: 47.2,
    NIET: 44.6,
    "JSS Noida": 22.8,
    AKGEC: 12.1,
  },
  Galgotias: {
    "ABES EC": 32.4,
    KIET: 47.2,
    Galgotias: 0,
    NIET: 4.9,
    "JSS Noida": 31.2,
    AKGEC: 34.5,
  },
  NIET: {
    "ABES EC": 29.8,
    KIET: 44.6,
    Galgotias: 4.9,
    NIET: 0,
    "JSS Noida": 28.1,
    AKGEC: 31.9,
  },
  "JSS Noida": {
    "ABES EC": 8.6,
    KIET: 22.8,
    Galgotias: 31.2,
    NIET: 28.1,
    "JSS Noida": 0,
    AKGEC: 11.4,
  },
  AKGEC: {
    "ABES EC": 6.4,
    KIET: 12.1,
    Galgotias: 34.5,
    NIET: 31.9,
    "JSS Noida": 11.4,
    AKGEC: 0,
  },
};

export function getListingImages(listing: Listing): string[] {
  if (listing.images && listing.images.length > 0) {
    return listing.images.filter(Boolean);
  }
  const pool = FALLBACK_GALLERY_IMAGES.filter((url) => url !== listing.image);
  return [listing.image, ...pool.slice(0, 2)];
}

export function getEstimatedDistanceKm(
  listing: Listing,
  targetCollege: ListingCollege,
): number {
  if (listing.college === targetCollege) return listing.distanceKm;
  const base = CAMPUS_DISTANCE_MATRIX[listing.college]?.[targetCollege] ?? 10;
  return Number((base + listing.distanceKm).toFixed(1));
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export interface ApiListingDoc {
  _id: string;
  title: string;
  description?: string;
  type: ListingType;
  gender: ListingGender;
  college: string;
  area?: string;
  address?: string;
  distanceFromCampus?: number;
  occupancy?: string;
  totalBeds?: number;
  availableBeds?: number;
  rent: number;
  deposit?: number;
  amenities?: string[];
  rules?: {
    curfew?: string;
    visitors?: string;
    gateTiming?: string;
  };
  images?: string[];
  ownerId?: string;
  ownerName?: string;
  verified?: boolean;
}

export function normalizeApiListing(doc: ApiListingDoc): Listing {
  const occupancyStr = doc.occupancy || "Double";
  const occOptions: OccupancyOption[] = (["Single", "Double", "Triple"] as const).filter((o) =>
    occupancyStr.toLowerCase().includes(o.toLowerCase()),
  );
  const imgs =
    Array.isArray(doc.images) && doc.images.filter(Boolean).length > 0
      ? doc.images.filter(Boolean)
      : FALLBACK_GALLERY_IMAGES;
  const curfew = doc.rules?.curfew || "10:00 PM";
  const visitors = doc.rules?.visitors || "Lounge only";
  const gateTiming = doc.rules?.gateTiming || "6:00 AM – 10:00 PM";

  return {
    id: doc._id,
    title: doc.title,
    gender: doc.gender,
    type: doc.type,
    occupancy: occupancyStr,
    occupancyOptions: occOptions.length > 0 ? occOptions : ["Double"],
    rent: doc.rent,
    deposit: doc.deposit ?? doc.rent,
    locality: doc.area || doc.address || "",
    fullAddress: doc.address || doc.area || "",
    college: (COLLEGES_ONLY.includes(doc.college as ListingCollege)
      ? doc.college
      : "ABES EC") as ListingCollege,
    distanceKm: Number(doc.distanceFromCampus ?? 0),
    amenities: Array.isArray(doc.amenities) ? doc.amenities : [],
    verified: Boolean(doc.verified),
    houseRules: [
      `Gender eligibility: ${doc.gender}`,
      `Curfew: ${curfew}`,
      `Visitors: ${visitors}`,
      `Gate timing: ${gateTiming}`,
    ],
    image: imgs[0] ?? FALLBACK_GALLERY_IMAGES[0],
    images: imgs,
    ownerId: doc.ownerId ? String(doc.ownerId) : undefined,
    ownerName: doc.ownerName || "Verified Owner",
    description: doc.description || "",
    bedsTotal: doc.totalBeds ?? 6,
    bedsAvailable: doc.availableBeds ?? 2,
    rating: 0,
    reviewCount: 0,
    curfew,
    visitors,
    gateTiming,
  };
}

export function loadCustomListings(): Listing[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_LISTINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Listing[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomListings(listings: Listing[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_LISTINGS_KEY, JSON.stringify(listings));
  } catch {
    // Ignore storage errors
  }
}

export function loadAllListings(): Listing[] {
  return [...loadCustomListings(), ...INITIAL_LISTINGS];
}

export function loadShortlist(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SHORTLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function saveShortlist(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SHORTLIST_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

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
    fullAddress: "Plot 14, Crossings Republik Road, Near ABES EC, Ghaziabad",
    college: "ABES EC",
    distanceKm: 0.8,
    amenities: ["WiFi", "AC", "Power Backup", "Food"],
    verified: true,
    ownerName: "Shashi Bala",
    bedsTotal: 6,
    bedsAvailable: 2,
    rating: 4.6,
    reviewCount: 14,
    curfew: "9:30 PM",
    visitors: "Lounge only until 7 PM",
    gateTiming: "6:00 AM – 9:30 PM",
    description:
      "Well-kept girls PG minutes from ABES EC with home-style meals, ventilated double rooms, and reliable inverter backup.",
    houseRules: [
      "Gate entry closes at 9:30 PM (late pass with prior notice)",
      "Vegetarian home-cooked meals included",
      "Visitors permitted only in the ground-floor lounge",
      "1-month notice period before vacating",
    ],
    image:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80",
    ],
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
    fullAddress: "Lane 3, Dundahera, Crossings Republik, Ghaziabad",
    college: "ABES EC",
    distanceKm: 0.7,
    amenities: ["WiFi", "AC", "Food", "Power Backup"],
    verified: true,
    ownerName: "Rajesh Sharma",
    bedsTotal: 9,
    bedsAvailable: 3,
    rating: 4.3,
    reviewCount: 9,
    curfew: "10:30 PM",
    visitors: "Daytime only",
    gateTiming: "5:30 AM – 10:30 PM",
    description:
      "Affordable boys accommodation walking distance from ABES Engineering College with freshly prepared meals and high-speed WiFi.",
    houseRules: [
      "Quiet hours observed from 11:00 PM to 6:30 AM",
      "No smoking inside bedrooms",
      "Electricity billed separately as per sub-meter",
      "Valid college ID required at move-in",
    ],
    image:
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80",
    ],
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
    fullAddress: "Tower C, Ajnara Gen X, Crossings Republik, Ghaziabad",
    college: "ABES EC",
    distanceKm: 1.2,
    amenities: ["Semi-Furnished", "Security", "Lift", "WiFi", "Parking"],
    verified: true,
    ownerName: "Meera Nair",
    bedsTotal: 4,
    bedsAvailable: 2,
    rating: 4.8,
    reviewCount: 7,
    curfew: "Flexible",
    visitors: "Prior flatmate consent",
    gateTiming: "24×7 Society Security",
    description:
      "Bright 2 BHK flat inside a gated society with lift access, modular kitchen, balcony, and 24×7 society security.",
    houseRules: [
      "Shared kitchen and utility bills split equally",
      "No loud music after 10:30 PM",
      "Maintenance included in monthly rent",
      "6-month minimum stay preferred",
    ],
    image:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
    ],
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
    fullAddress: "Sector 2, Crossings Republik Road, Ghaziabad",
    college: "ABES EC",
    distanceKm: 1.7,
    amenities: ["Food", "AC", "WiFi", "Power Backup", "Laundry"],
    verified: true,
    ownerName: "Anil Verma",
    bedsTotal: 8,
    bedsAvailable: 3,
    rating: 4.5,
    reviewCount: 11,
    curfew: "10:00 PM",
    visitors: "Common area until 8 PM",
    gateTiming: "6:00 AM – 10:00 PM",
    description:
      "Comfortable co-ed PG with separate floors, spacious wardrobes, daily housekeeping, and nutritious meals.",
    houseRules: [
      "Separate floors for boys and girls",
      "Daily room cleaning included",
      "Biometric entry with CCTV in corridors",
      "1-month security deposit refundable on exit",
    ],
    image:
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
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
    fullAddress: "NH-58 Service Road, Muradnagar, Ghaziabad",
    college: "KIET",
    distanceKm: 0.4,
    amenities: ["AC", "WiFi", "Food", "Power Backup", "Parking"],
    verified: true,
    ownerName: "Vikram Tyagi",
    bedsTotal: 6,
    bedsAvailable: 2,
    rating: 4.4,
    reviewCount: 12,
    curfew: "10:00 PM",
    visitors: "Allowed in lounge",
    gateTiming: "5:30 AM – 10:00 PM",
    description:
      "Quiet student-focused PG just 400 meters from KIET campus with study-friendly rooms, RO water, and regular meal timings.",
    houseRules: [
      "No alcohol or smoking on premises",
      "Dinner served until 9:30 PM",
      "Two-wheeler parking available inside",
      "Parent contact details required on registration",
    ],
    image:
      "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80",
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
    fullAddress: "Shyam Enclave, Near KIET Main Gate, Muradnagar",
    college: "KIET",
    distanceKm: 0.4,
    amenities: ["Study Table", "Almirah", "WiFi", "Food"],
    verified: true,
    ownerName: "Sunita Garg",
    bedsTotal: 4,
    bedsAvailable: 1,
    rating: 4.7,
    reviewCount: 6,
    curfew: "9:00 PM",
    visitors: "Female guests daytime",
    gateTiming: "6:00 AM – 9:00 PM",
    description:
      "Budget-friendly furnished 2 BHK right beside KIET Main Gate, featuring individual study tables, almirahs, and optional tiffin service.",
    houseRules: [
      "Dedicated study hours from 8:00 PM onwards",
      "Optional home tiffin billed monthly",
      "Keep common kitchen clean after use",
      "1-month notice prior to move-out",
    ],
    image:
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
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
    fullAddress: "Block B, Pari Chowk Area, Greater Noida",
    college: "Galgotias",
    distanceKm: 1.2,
    amenities: ["AC", "Food", "WiFi", "Power Backup", "Laundry"],
    verified: true,
    ownerName: "Kavita Singh",
    bedsTotal: 10,
    bedsAvailable: 4,
    rating: 4.6,
    reviewCount: 18,
    curfew: "10:00 PM",
    visitors: "Lounge only until 7 PM",
    gateTiming: "6:00 AM – 10:00 PM",
    description:
      "Modern girls PG near Pari Chowk offering bright air-conditioned rooms, attached balconies, nutritious food, and reliable WiFi.",
    houseRules: [
      "Entry cutoff at 10:00 PM",
      "No outside overnight guests allowed",
      "Laundry and housekeeping included twice a week",
      "Zero brokerage fee",
    ],
    image:
      "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80",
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
    fullAddress: "Plot 28, Sector 17A, Greater Noida",
    college: "Galgotias",
    distanceKm: 0.9,
    amenities: ["Food", "Laundry", "WiFi", "Study Table", "Parking"],
    verified: true,
    ownerName: "Deepak Yadav",
    bedsTotal: 12,
    bedsAvailable: 5,
    rating: 4.2,
    reviewCount: 10,
    curfew: "10:30 PM",
    visitors: "Common area until 8 PM",
    gateTiming: "6:00 AM – 10:30 PM",
    description:
      "Student-friendly PG in Sector 17A close to Galgotias University with RO drinking water, washing machine access, and dedicated study desks.",
    houseRules: [
      "Separate wings for male and female residents",
      "Washing machine open from 7:00 AM to 9:00 PM",
      "No loud gatherings on weeknights",
      "Refundable deposit settled within 7 days of checkout",
    ],
    image:
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80",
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
    fullAddress: "Plot 9, Knowledge Park 2, Greater Noida",
    college: "NIET",
    distanceKm: 0.5,
    amenities: ["WiFi", "AC", "Food", "Power Backup"],
    verified: true,
    ownerName: "Neha Chaudhary",
    bedsTotal: 9,
    bedsAvailable: 3,
    rating: 4.7,
    reviewCount: 15,
    curfew: "9:30 PM",
    visitors: "Lounge until 7 PM",
    gateTiming: "6:00 AM – 9:30 PM",
    description:
      "Safe, well-monitored girls PG steps from NIET with round-the-clock security guard, CCTV coverage, and wholesome daily meals.",
    houseRules: [
      "24×7 female warden available on site",
      "Entry curfew at 9:30 PM on weekdays",
      "Visitor lounge access until 7:00 PM",
      "AC electricity charged as per actual meter",
    ],
    image:
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80",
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
    fullAddress: "Block D, Knowledge Park 2, Greater Noida",
    college: "NIET",
    distanceKm: 0.6,
    amenities: ["Food", "AC", "WiFi", "Parking"],
    verified: true,
    ownerName: "Rohan Khanna",
    bedsTotal: 12,
    bedsAvailable: 4,
    rating: 4.5,
    reviewCount: 16,
    curfew: "11:00 PM",
    visitors: "Lounge only",
    gateTiming: "24×7 Biometric Entry",
    description:
      "Lively yet well-managed boys residence offering 4 meals a day, high-speed fiber WiFi, air-conditioned rooms, and a common gaming lounge.",
    houseRules: [
      "Common gaming zone closes at 11:00 PM",
      "No smoking inside rooms",
      "Biometric attendance for safety",
      "Guests allowed in lounge only",
    ],
    image:
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80",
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
    fullAddress: "C-42, Sector 62, NH-24, Noida",
    college: "JSS Noida",
    distanceKm: 0.6,
    amenities: ["AC", "Food", "Power Backup", "WiFi", "Laundry"],
    verified: true,
    ownerName: "Pooja Malhotra",
    bedsTotal: 8,
    bedsAvailable: 2,
    rating: 4.6,
    reviewCount: 13,
    curfew: "10:00 PM",
    visitors: "Daytime lounge access",
    gateTiming: "6:00 AM – 10:00 PM",
    description:
      "Calm, sunlit girls PG right along Sector 62 with easy metro access, power backup, home-style meals, and quiet study corners.",
    houseRules: [
      "Main gate locks at 10:00 PM",
      "No overnight outside guests",
      "Quiet hours after 11:00 PM",
      "1-month notice period required",
    ],
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80",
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
    fullAddress: "G-18, Avantika Colony, Shastri Nagar, Ghaziabad",
    college: "AKGEC",
    distanceKm: 0.4,
    amenities: ["WiFi", "AC", "Food", "Power Backup"],
    verified: true,
    ownerName: "Kiran Devi",
    bedsTotal: 6,
    bedsAvailable: 2,
    rating: 4.4,
    reviewCount: 8,
    curfew: "9:00 PM",
    visitors: "With prior warden approval",
    gateTiming: "6:00 AM – 9:00 PM",
    description:
      "Pocket-friendly, safe girls PG in Avantika Colony just a short walk from AKGEC with dependable WiFi, AC rooms, and daily meals.",
    houseRules: [
      "Entry gate closes at 9:00 PM",
      "Home-cooked breakfast and dinner included",
      "Visitors allowed with prior warden approval",
      "Electricity as per sub-meter usage",
    ],
    image:
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80",
  },
];
