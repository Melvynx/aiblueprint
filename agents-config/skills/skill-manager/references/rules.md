Use `AGENTS.md` as the editable project index. Keep `CLAUDE.md` as a relative symlink to `AGENTS.md` in the same folder. Leave the global `~/.claude/CLAUDE.md` link to `~/.agents/AGENTS.md` intact.

1. Inspect both paths with `ls -l` and `readlink` before writing. Read existing instructions and check for local changes. Avoid writing through an unknown symlink.
2. If only `CLAUDE.md` holds the rules, preserve its content in a regular `AGENTS.md`. If both hold rules, merge unique instructions first. For a reverse link, save the actual content before replacing the link. Preserve local-only instructions privately.
3. Verify the merged content before replacing the old file. Create the relative link, check `readlink CLAUDE.md` returns `AGENTS.md` and confirm both paths resolve to the same readable file.
4. Keep shared constraints, commands and links in the index. Put scoped rules in `.agents/rules/<name>.md` with one link and a short trigger in the index. Use `.claude/rules/` with `paths:` only for Claude-specific globs. See [examples](rules/examples.md) when creating a rule.
5. For edits, change only the requested section. For cleanup, flag orphans and broken links, remove repetitions, linter defaults and details discoverable from code. Preserve safety checks, approval gates and unusual project requirements. Review the diff and verify links.

Use the user’s stated scope and content. Ask about unresolved decisions before writing. Aim for an index under 80 lines and individual rule files under 60 when practical.
