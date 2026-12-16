"use client";

import type { CategoryInfo } from "@/lib/site";
import { FilterChipScroller } from "./catalog/FilterChipScroller";

interface CategoryFilterProps {
  categories: Array<CategoryInfo & { count: number }>;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  totalCount: number;
}

export function CategoryFilter({
  categories,
  selectedCategory,
  onSelectCategory,
  totalCount,
}: CategoryFilterProps) {
  return (
    <FilterChipScroller
      allCount={totalCount}
      allLabel="All"
      chips={categories.map((cat) => ({
        id: cat.slug,
        label: cat.name,
        count: cat.count,
      }))}
      selectedId={selectedCategory}
      onSelect={onSelectCategory}
      ariaLabel="Filter icons by category"
    />
  );
}
