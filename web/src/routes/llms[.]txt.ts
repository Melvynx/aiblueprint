import { getDocsTree, type NavDoc } from "@public-site/docs/doc-manager";
import { getChrome, REPO_URL, SITE_URL } from "@public-site/docs/locale";
import { createFileRoute } from "@tanstack/react-router";

// llms.txt (https://llmstxt.org): a plain-text map of the docs for AI assistants and crawlers.
// It is built from the same MDX files as the site, so new pages show up automatically.
function docLine(doc: NavDoc): string {
  const description = doc.attributes.description
    ? `: ${doc.attributes.description}`
    : "";
  return `- [${doc.attributes.title}](${SITE_URL}${doc.url})${description}`;
}

function section(title: string, docs: NavDoc[]): string {
  if (docs.length === 0) return "";
  return `## ${title}\n\n${docs.map(docLine).join("\n")}\n`;
}

function buildLlmsTxt(): string {
  const copy = getChrome("en");
  const cli = getDocsTree("en", "cli");
  const editing = getDocsTree("en", "editing");

  const sections = [
    section(copy.sections.introduction, cli.rootDocs),
    ...cli.folders.map((folder) => section(folder.name, folder.docs)),
    section(copy.sections.editing, editing.rootDocs),
    ...editing.folders.map((group) =>
      section(`${copy.sections.editing}: ${group.name}`, group.docs),
    ),
  ].filter(Boolean);

  return `# ${copy.siteTitle}

> AIBlueprint is an MIT-licensed CLI for developers who code with AI agents (Claude Code, Codex, OpenCode). One command, \`npx aiblueprint-cli@latest agents setup\`, installs curated agents, skills, a statusline, safety hooks and shell shortcuts into ~/.claude, ~/.codex and a shared ~/.agents folder, so every tool stays in sync.

${sections.join("\n")}
## Optional

- [Documentation en français](${SITE_URL}/fr): French version of this documentation.
- [Style examples](${SITE_URL}/examples): ${copy.examplesDescription}
- [GitHub repository](${REPO_URL}): Source code of the AIBlueprint CLI.
- [npm package](https://www.npmjs.com/package/aiblueprint-cli): The published aiblueprint-cli package.
`;
}

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET() {
        return new Response(buildLlmsTxt(), {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      },
    },
  },
});
