import type { MetadataRoute } from "next";
import { listarPosts } from "@/lib/blog";
import { STUDIO } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = STUDIO.url;
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/clube`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/blog`, changeFrequency: "weekly", priority: 0.8 },
    ...listarPosts().map((p) => ({
      url: `${base}/blog/${p.slug}`,
      lastModified: new Date(p.data),
      priority: 0.7,
    })),
    { url: `${base}/privacidade`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
