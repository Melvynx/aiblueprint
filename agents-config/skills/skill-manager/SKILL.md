---
name: skill-manager
description: Create, edit, audit, or prune Claude, Codex, and Cursor skills/rules. Use for SKILL.md, .cursor/rules, AGENTS.md, frontmatter, references, scripts, and skill discovery.
---

For project rules, read [the rule guide](references/rules.md) before changing `AGENTS.md`, its relative `CLAUDE.md` symlink or modular instructions. Follow the requested scope and preserve project-specific constraints.

Write skills in plain imperative prose, no headings, no bold, no decoration, a numbered list only for ordered steps. Length follows the job; a long skill is fine when every line changes behavior. Give the goal and the judgment to apply rather than rigid checklists or fixed thresholds, so the skill adapts to the request. Cut theory, rationale, filler, and restated model defaults.

To write one, confirm 2 to 3 trigger prompts with the user and pick the platform from the path (`.claude` → Claude, `.agents` → Codex, `.cursor` → Cursor; ask if unclear). Write the frontmatter, then a body that reads inspect → act → return → stop. Description 50 to 300 chars: capability first, then `Use when` + trigger words. User-only workflows get `disable-model-invocation: true`. Put deterministic work in `scripts/` and platform or schema detail in `references/`, and name when to open each. Run `bun ~/.agents/skills/skill-manager/scripts/inspect-description.ts <skill-root>`.

To audit, ask of each line whether removing it changes behavior. Delete no-ops, duplicates, stale rules, and headings. State the positive target; keep prohibitions only as hard guardrails.

Personal skills live in `~/.agents/skills/<name>/`; `~/.claude/skills` and `~/.codex/skills` symlink to it, `~/.cursor/skills` does not. Platform layout and frontmatter: [claude-code.md](references/claude-code.md), [codex.md](references/codex.md), [cursor.md](references/cursor.md). Description rules: [description-recommandation.md](references/description-recommandation.md). Research with `$find-docs`.
