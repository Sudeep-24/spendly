import {
  Briefcase,
  Car,
  Film,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Plane,
  PlusCircle,
  Repeat,
  ShoppingBag,
  Sparkles,
  Tag,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import { getCategoryColor } from '@/lib/constants';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  salary: Briefcase,
  freelance: Laptop,
  investments: TrendingUp,
  bonus: Sparkles,
  'rental income': Home,
  'other income': PlusCircle,
  food: Utensils,
  rent: Home,
  transport: Car,
  shopping: ShoppingBag,
  utilities: Zap,
  entertainment: Film,
  healthcare: HeartPulse,
  education: GraduationCap,
  subscriptions: Repeat,
  travel: Plane,
  other: Tag,
};

interface CategoryIconProps {
  category: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function CategoryIcon({ category, size = 'md', className }: CategoryIconProps) {
  const Icon = ICON_MAP[category.trim().toLowerCase()] ?? Tag;
  const color = getCategoryColor(category);

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-xl shrink-0',
        size === 'sm' ? 'h-8 w-8' : 'h-10 w-10',
        className
      )}
      style={{
        backgroundColor: `${color}1A`,
        color,
      }}
      aria-hidden="true"
    >
      <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-4 w-4'} />
    </span>
  );
}
