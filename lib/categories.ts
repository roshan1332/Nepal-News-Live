// Desks shown as tabs. Every story lands in exactly one; anything that
// doesn't match a more specific desk is filed under National.

export type CategoryId = "national" | "business" | "sports" | "world" | "entertainment" | "opinion";

export const CATEGORIES: { id: CategoryId; en: string; ne: string }[] = [
  { id: "national", en: "National", ne: "राष्ट्रिय" },
  { id: "business", en: "Business", ne: "अर्थ" },
  { id: "sports", en: "Sports", ne: "खेलकुद" },
  { id: "world", en: "World", ne: "विश्व" },
  { id: "entertainment", en: "Entertainment", ne: "मनोरञ्जन" },
  { id: "opinion", en: "Opinion", ne: "विचार" },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);
