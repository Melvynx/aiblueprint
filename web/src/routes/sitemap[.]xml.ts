import { getEveryDoc } from "@public-site/docs/doc-manager";
import { SITE_URL } from "@public-site/docs/locale";
import { createFileRoute } from "@tanstack/react-router";

// sitemap.xml: the list of every public page, for search engines and AI crawlers.
// It is built from the same MDX files as the site, so new pages show up automatically.
function getPublicPaths(): string[] {
  const docPaths = [...getEveryDoc("en"), ...getEveryDoc("fr")].map(
    (doc) => doc.url,
  );
  return Array.from(new Set([...docPaths, "/examples", "/fr/examples"]));
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET() {
        const urls = getPublicPaths()
          .map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`)
          .join("\n");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

        return new Response(xml, {
          headers: { "Content-Type": "application/xml; charset=utf-8" },
        });
      },
    },
  },
});
