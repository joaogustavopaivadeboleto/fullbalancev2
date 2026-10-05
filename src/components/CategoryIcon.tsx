import { resolveCategoryIcon } from "@/lib/categoryIcons";
import { cn } from "@/lib/utils";

interface Props {
  icon?: string | null;
  color?: string;
  className?: string;
  size?: number;
}

export const CategoryIcon = ({ icon, color, className, size = 16 }: Props) => {
  const Icon = resolveCategoryIcon(icon);
  return <Icon className={cn(className)} size={size} style={color ? { color } : undefined} strokeWidth={2} />;
};
