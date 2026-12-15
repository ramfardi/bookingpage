import { defaultData } from "./defaultData";

/*
 * Pet grooming version of the "pet" template, used by /setup when the
 * business signed up from /pet-grooming (setup?industry=pet-grooming).
 * The site's templateId stays "pet", so every pet feature (rebook
 * reminders, price estimate, pet name on bookings) works the same.
 *
 * serviceDurations: starting length of each service in minutes. The
 * owner can change each one in setup and the editor; booked
 * appointments block this much time.
 */

const services: { name: string; minutes: number }[] = [
  // Dogs: main services
  { name: "Full Groom (Bath + Haircut)", minutes: 120 },
  { name: "Bath & Brush", minutes: 60 },
  { name: "Bath & Tidy (Face, Feet & Sanitary Trim)", minutes: 75 },
  { name: "Puppy Intro Groom", minutes: 60 },
  { name: "De-Shedding Treatment", minutes: 90 },
  { name: "Hand Stripping", minutes: 120 },
  { name: "Medicated Bath", minutes: 60 },
  { name: "Flea & Tick Bath", minutes: 60 },

  // Cats
  { name: "Cat Groom", minutes: 90 },
  { name: "Cat Lion Cut", minutes: 90 },

  // Quick visits and add-ons
  { name: "Nail Trim", minutes: 15 },
  { name: "Nail Grinding", minutes: 20 },
  { name: "Ear Cleaning", minutes: 15 },
  { name: "Teeth Brushing", minutes: 15 },
  { name: "Paw Pad & Sanitary Trim", minutes: 20 },
  { name: "Dematting", minutes: 30 },
  { name: "Anal Gland Expression", minutes: 15 },
  { name: "Blueberry Facial", minutes: 15 },
];

export const groomingDefaultData = {
  ...defaultData,

  businessName: "Pet Grooming",

  landing: {
    header1: "Professional",
    header2: "Pet Grooming",
    subheader1:
      "Gentle baths, haircuts and nail trims for dogs and cats",
    subheader2:
      "Book your pet's next groom online in minutes",
  },

  about: {
    title: "About Our Grooming",
    description:
      "We give every dog and cat a calm, gentle grooming experience, from a quick nail trim to a full breed-style haircut, so they look great and feel comfortable.",
    highlights: [
      "Gentle, patient handling",
      "Breed-specific cuts",
      "Clean, safe equipment",
    ],
    gallery: [],
  },

  services: services.map((s) => s.name),

  serviceDurations: Object.fromEntries(services.map((s) => [s.name, s.minutes])) as Record<string, number>,
};

export const petGrooming = {
  id: "pet" as const,
  label: "Pet Grooming",
  defaultData: groomingDefaultData,
};
