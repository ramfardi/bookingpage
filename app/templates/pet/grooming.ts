import { defaultData } from "./defaultData";

/*
 * Pet grooming version of the "pet" template, used by /setup when the
 * business signed up from /pet-grooming (setup?industry=pet-grooming).
 * The site's templateId stays "pet", so every pet feature (rebook
 * reminders, price estimate, pet name on bookings) works the same.
 *
 * serviceDetails: the starting Services page. The first ones are ticked,
 * priced and described, with a built-in photo (public/images/pet/services/),
 * so a new groomer has a complete page and only changes what differs.
 * The rest are unticked extras. `includes` makes a package.
 * serviceDurations: starting length of each service in minutes; booked
 * appointments block this much time.
 */

export type TemplateService = {
  name: string;
  minutes: number;
  enabled?: boolean;
  price?: string;
  description?: string;
  imageUrl?: string;
  includes?: string[];
};

// Built-in photos (public/images/pet/services/, 400x400 WebP from Pexels).
const photo = (name: string) => `/images/pet/services/${name}.webp`;

const services: TemplateService[] = [
  // Ticked by default: a complete menu with one package
  {
    name: "Full Groom: Small Dogs",
    minutes: 120,
    enabled: true,
    price: "From $115",
    description: "Bath, blow-dry, full haircut, nails, ears and sanitary trim, for dogs up to 25 lb.",
    imageUrl: photo("full-groom"),
  },
  {
    name: "Full Groom: Medium & Large Dogs",
    minutes: 150,
    enabled: true,
    price: "From $145",
    description: "Everything in our full groom for dogs over 25 lb. Doodles and heavy coats may need extra time.",
    imageUrl: photo("full-groom-large"),
  },
  {
    name: "Bath & Tidy",
    minutes: 75,
    enabled: true,
    price: "From $85",
    description: "Shampoo, blow-dry, brush-out, nails, ears and a tidy of face, feet and sanitary. No full haircut.",
    imageUrl: photo("bath-and-tidy"),
  },
  {
    name: "Cat Groom",
    minutes: 90,
    enabled: true,
    price: "From $130",
    description: "Gentle bath and blow-dry, or a lion cut for matted coats. Calm, quiet and cat-only tools.",
    imageUrl: photo("cat-groom"),
  },
  {
    name: "Puppy's First Groom",
    minutes: 60,
    enabled: true,
    price: "$70",
    description: "For puppies under 6 months: a short, happy bath, nail trim and face tidy to build confidence.",
    imageUrl: photo("puppy-groom"),
  },
  {
    name: "De-shedding Treatment",
    minutes: 30,
    enabled: true,
    price: "$35",
    description: "Undercoat rake and de-shedding shampoo to remove loose hair. Great for huskies, labs and shepherds.",
    imageUrl: photo("de-shedding"),
  },
  {
    name: "Nail Trim & File",
    minutes: 15,
    enabled: true,
    price: "$25",
    description: "Quick trim and smooth file. Add it to any groom, or book it on its own.",
    imageUrl: photo("nail-trim"),
  },
  {
    name: "Spa Day Package",
    minutes: 120,
    enabled: true,
    price: "$125",
    description: "Our most popular reset between haircuts: a deep-clean bath, de-shedding and smooth nails.",
    imageUrl: photo("spa-day"),
    includes: ["Bath & Tidy", "De-shedding Treatment", "Nail Trim & File"],
  },

  // Extras: unticked, ready to switch on (add a price)
  { name: "Bath & Brush", minutes: 60, description: "Shampoo, blow-dry and a thorough brush-out. No trimming.", imageUrl: photo("bath-and-brush") },
  { name: "Hand Stripping", minutes: 120, description: "Hand-plucked coat for wire-haired breeds like terriers and schnauzers. Keeps the natural texture and colour.", imageUrl: photo("hand-stripping") },
  { name: "Medicated Bath", minutes: 60, description: "Gentle medicated shampoo for itchy or sensitive skin, as advised by your vet.", imageUrl: photo("medicated-bath") },
  { name: "Flea & Tick Bath", minutes: 60, description: "Flea and tick shampoo with a careful check of the coat and skin.", imageUrl: photo("flea-and-tick-bath") },
  { name: "Cat Lion Cut", minutes: 90, description: "Short body clip with a fluffy mane, boots and tail tip. Great for matted or long coats.", imageUrl: photo("cat-lion-cut") },
  { name: "Dematting", minutes: 30, description: "Careful removal of knots and mats, so the coat can grow out instead of being shaved.", imageUrl: photo("dematting") },
  { name: "Nail Grinding", minutes: 20, description: "Smooth, rounded nails with a quiet grinder. No sharp edges.", imageUrl: photo("nail-grinding") },
  { name: "Paw Pad & Sanitary Trim", minutes: 20, description: "Tidy paw pads and sanitary area for cleaner, safer paws.", imageUrl: photo("paw-pad-trim") },
  { name: "Teeth Brushing", minutes: 15, description: "Pet-safe toothpaste for fresher breath between vet dental visits.", imageUrl: photo("teeth-brushing") },
  { name: "Ear Cleaning", minutes: 15, description: "Gentle ear cleaning and a quick check for redness or odour.", imageUrl: photo("ear-cleaning") },
  { name: "Blueberry Facial", minutes: 15, description: "Gentle blueberry face wash that brightens the face and helps with tear stains.", imageUrl: photo("blueberry-facial") },
  { name: "Anal Gland Expression", minutes: 15, description: "External gland expression to keep your pet comfortable.", imageUrl: photo("anal-glands") },
];

export const groomingDefaultData = {
  ...defaultData,

  businessName: "Pet Grooming",

  landing: {
    header1: "Mobile Grooming",
    header2: "That Comes to You",
    subheader1:
      "Stress-free dog and cat grooming in our fully equipped van, right outside your door.",
    subheader2:
      "Book your pet's next groom online in minutes",
  },

  about: {
    title: "One Groomer, One Pet, One Calm Van",
    description:
      "We bring the grooming salon to your driveway, so your pet never has to sit in a noisy salon or a crate. We groom one pet at a time with warm water, quiet dryers and plenty of treats, and have them back inside in about two hours. Seniors, anxious rescues and first-time puppies are always welcome.",
    highlights: [
      "One pet at a time, no cages",
      "Gentle, patient handling",
      "Hypoallergenic and oatmeal shampoos",
      "Self-contained van with its own water and power",
    ],
    gallery: [],
  },

  services: services.map((s) => s.name),

  serviceDetails: services,

  serviceDurations: Object.fromEntries(services.map((s) => [s.name, s.minutes])) as Record<string, number>,
};

export const petGrooming = {
  id: "pet" as const,
  label: "Pet Grooming",
  defaultData: groomingDefaultData,
};
