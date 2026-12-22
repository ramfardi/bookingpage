/*
 * Pet grooming homepage "Amenities": the owner ticks the ones that apply
 * in the editor (About tab); they're saved as ids in homepage.amenities and
 * DEFAULT_AMENITIES are ticked until the owner changes the list. They're
 * shown as a row of badges (components/pet/AmenitiesSection.tsx).
 * Add new ones at the end; never reuse or rename an id.
 */

export type Amenity = { id: string; label: string; emoji: string; group: "care" | "business" | "pay" };

export const AMENITIES: Amenity[] = [
  // How pets are cared for
  { id: "cage-free", label: "Cage-free", emoji: "🐕", group: "care" },
  { id: "one-on-one", label: "One-on-one grooming", emoji: "🤝", group: "care" },
  { id: "fear-free", label: "Fear Free certified", emoji: "💛", group: "care" },
  { id: "certified", label: "Certified groomer", emoji: "🎓", group: "care" },
  { id: "cats", label: "Cats welcome", emoji: "🐈", group: "care" },
  { id: "seniors", label: "Senior & special-needs pets", emoji: "🦮", group: "care" },
  { id: "natural-products", label: "Natural, gentle products", emoji: "🌿", group: "care" },
  { id: "hand-dry", label: "Hand drying, no cage dryers", emoji: "💨", group: "care" },

  // The business
  { id: "locally-owned", label: "Locally owned", emoji: "🏡", group: "business" },
  { id: "mobile", label: "Comes to your door", emoji: "🚐", group: "business" },
  { id: "parking", label: "Parking lot", emoji: "🅿️", group: "business" },
  { id: "wheelchair", label: "Wheelchair accessible", emoji: "♿", group: "business" },
  { id: "pet-supplies", label: "Pet supplies for sale", emoji: "🛍️", group: "business" },
  { id: "insured", label: "Insured", emoji: "🛡️", group: "business" },
  { id: "weekend", label: "Weekend appointments", emoji: "📅", group: "business" },
  { id: "evening", label: "Evening appointments", emoji: "🌙", group: "business" },

  // Payments
  { id: "credit-card", label: "Accepts credit cards", emoji: "💳", group: "pay" },
  { id: "debit", label: "Accepts debit", emoji: "🏧", group: "pay" },
  { id: "apple-pay", label: "Accepts Apple Pay", emoji: "📱", group: "pay" },
  { id: "google-pay", label: "Accepts Google Pay / Android Pay", emoji: "📲", group: "pay" },
  { id: "e-transfer", label: "Accepts e-Transfer", emoji: "🔁", group: "pay" },
  { id: "cash", label: "Accepts cash", emoji: "💵", group: "pay" },
];

export const AMENITY_GROUPS: { id: Amenity["group"]; label: string }[] = [
  { id: "care", label: "Pet care" },
  { id: "business", label: "Business" },
  { id: "pay", label: "Payments" },
];

/* Ticked until the owner changes the list (homepage.amenities not saved yet). */
export const DEFAULT_AMENITIES = ["certified", "credit-card", "debit", "e-transfer"];

/* The ticked ids: the saved list, or the defaults if none is saved ([] = none). */
export const amenityIds = (saved?: string[]) => saved ?? DEFAULT_AMENITIES;

/* The ticked amenities, in list order (unknown ids are skipped). */
export const chosenAmenities = (saved?: string[]) => {
  const set = new Set(amenityIds(saved));
  return AMENITIES.filter((a) => set.has(a.id));
};
