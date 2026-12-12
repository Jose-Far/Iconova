import type { IconItem } from "@/lib/icons";
import { IconCard } from "./IconCard";

interface IconGridProps {
  icons: IconItem[];
  priorityCount?: number;
}

export function IconGrid({ icons, priorityCount = 0 }: IconGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-4">
      {icons.map((icon, index) => (
        <IconCard key={icon.slug} icon={icon} priority={index < priorityCount} />
      ))}
    </div>
  );
}
