# AIBlueprint CLI

- Use Bun and TypeScript. `src/cli.ts` registers commands. `src/commands/setup.ts` installs selected `agents-config/` templates into `~/.claude/` or `--folder`, updates hooks, installs dependencies and configures shell aliases. Keep macOS and Linux support. Windows has no shortcuts.
- Before changing Claude Code hooks, commands or settings, check the official docs. Follow [.agents/rules/commands-documentation.md](.agents/rules/commands-documentation.md) when commands change.
- Validate each change with `bun run test:run` (noninteractive Vitest). Manual CLI runs do not replace tests. Use `bun run build` for `dist/`, `dev-test` for isolated setup, `test-local` for linking. `bun run release` bumps, builds, tags and publishes to npm.
- Only create explicitly requested files. Omit generated-by and co-author metadata from commits and PRs.

Use Portly only. Start with `portly status`, reuse healthy servers or register external ones and run `portly take-over <project/server> --json`. Use managed projects for persistent servers. For builds, tests and one-offs, run `job_id="$(portly temp '<command>' --path <folder> --timeout 30m)"` then `portly wait "$job_id"`.
