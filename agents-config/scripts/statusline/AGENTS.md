# Claude Code status line

Use Bun. Keep the free version independent of OAuth, a spend database or a usage API. Synchronize `statusline.config.json`, `defaults.json` and `src/commands/interactive-config.ts`.

- Use the hook payload first, falling back to transcript parsing in `lib/context.ts`. Handle staged and unstaged changes in `lib/git.ts`. Keep rendering pure in `lib/render-pure.ts`.
- Missing transcripts yield zero tokens, Git failures show `no-git` and missing settings use defaults. Keep invalid-input errors short.
- Run `bun run test`, `bun run statusline:test-fixtures` and `bun run statusline:config`. Pipe a hook payload to `bun run statusline:start` to check output.
