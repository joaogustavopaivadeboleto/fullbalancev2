import {
  Tag,
  Utensils,
  ShoppingCart,
  Car,
  Home,
  Film,
  Pill,
  BookOpen,
  Smartphone,
  UtensilsCrossed,
  Briefcase,
  Laptop,
  TrendingUp,
  Plane,
  Gift,
  Zap,
  PawPrint,
  Shirt,
  Lightbulb,
  HeartPulse,
  Wallet,
  CreditCard,
  Fuel,
  Coffee,
  Dumbbell,
  Music,
  Gamepad2,
  Baby,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: { name: string; icon: LucideIcon }[] = [
  { name: "tag", icon: Tag },
  { name: "utensils", icon: Utensils },
  { name: "shopping-cart", icon: ShoppingCart },
  { name: "car", icon: Car },
  { name: "home", icon: Home },
  { name: "film", icon: Film },
  { name: "pill", icon: Pill },
  { name: "book", icon: BookOpen },
  { name: "smartphone", icon: Smartphone },
  { name: "restaurant", icon: UtensilsCrossed },
  { name: "briefcase", icon: Briefcase },
  { name: "laptop", icon: Laptop },
  { name: "trending-up", icon: TrendingUp },
  { name: "plane", icon: Plane },
  { name: "gift", icon: Gift },
  { name: "zap", icon: Zap },
  { name: "pet", icon: PawPrint },
  { name: "shirt", icon: Shirt },
  { name: "lightbulb", icon: Lightbulb },
  { name: "health", icon: HeartPulse },
  { name: "wallet", icon: Wallet },
  { name: "card", icon: CreditCard },
  { name: "fuel", icon: Fuel },
  { name: "coffee", icon: Coffee },
  { name: "gym", icon: Dumbbell },
  { name: "music", icon: Music },
  { name: "game", icon: Gamepad2 },
  { name: "baby", icon: Baby },
  { name: "education", icon: GraduationCap },
];

const MAP: Record<string, LucideIcon> = Object.fromEntries(
  CATEGORY_ICONS.map((c) => [c.name, c.icon]),
);

// Legacy emoji → lucide fallback
const EMOJI_MAP: Record<string, string> = {
  "🍔": "utensils",
  "🛒": "shopping-cart",
  "🚗": "car",
  "🏠": "home",
  "🎬": "film",
  "💊": "pill",
  "📚": "book",
  "📱": "smartphone",
  "🍽️": "restaurant",
  "💼": "briefcase",
  "💻": "laptop",
  "📈": "trending-up",
  "✈️": "plane",
  "🎁": "gift",
  "⚡": "zap",
  "🐶": "pet",
  "👕": "shirt",
  "💡": "lightbulb",
  "🏷️": "tag",
};

export function resolveCategoryIcon(value?: string | null): LucideIcon {
  if (!value) return Tag;
  if (MAP[value]) return MAP[value];
  const mapped = EMOJI_MAP[value];
  if (mapped && MAP[mapped]) return MAP[mapped];
  return Tag;
}
