import type { MetadataRoute } from "next";
import { getAllIcons, getCategories } from "@/lib/icons";
import { getAll2DIcons } from "@/lib/icons-2d";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const icons = getAllIcons();
  const icons2D = getAll2DIcons();
  const categories = getCategories();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/icons`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/icons-2d`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/credits`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/license`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${SITE_URL}/categories/${cat.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const iconRoutes: MetadataRoute.Sitemap = icons.map((icon) => ({
    url: `${SITE_URL}/icons/${icon.slug}`,
    lastModified: icon.createdAt,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const icon2DRoutes: MetadataRoute.Sitemap = icons2D.map((icon) => ({
    url: `${SITE_URL}/icons-2d/${icon.slug}`,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [...staticRoutes, ...categoryRoutes, ...iconRoutes, ...icon2DRoutes];
}
