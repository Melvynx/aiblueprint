# Skills Documentation

Reusable Claude Code skills shipped with AIBlueprint. Each skill installs into
`~/.claude/skills/` and is invoked from Claude Code with `/<skill-name>` (or by
matching the situations described in its `description`).

## Installing skills

```bash
# Install every AIBlueprint skill
npx skills@latest add melvynx/aiblueprint

# Install a single skill
npx skills@latest add melvynx/aiblueprint --skill <skill-name>
```

Replace `<skill-name>` with one of the identifiers below (e.g. `find-docs`).

## Free catalog

Every directory under `agents-config/skills/` is installed by the free CLI setup.

| Skill | Description |
|-------|-------------|
| `grill-me` | Sharpen a plan with rounds of questions before you build (runs `grilling`) |
| `find-docs` | Read the current docs of a library before answering or coding |
| `skill-manager` | Create, edit and prune skills and project rules |
| `use-style` | Apply a named visual style before any UI work |

---

## use-style

```bash
npx skills@latest add melvynx/aiblueprint --skill use-style
```

**What it does:** Applies a named visual style guide before designing or implementing
any UI (landing pages, app shells, components).

**Use it for:** `$use-style <name>`, `/useskill <name>`, "list styles", or referencing
a known style such as `ios-app`, `grid`, `vercel`, `black-grid`, `stripe`,
`linear`, `new-york-times`, `anthropic`, `gumroad`, `raycast`, `dusk`, `luma`,
or `testspirite`.

**Key points:**
- Invocation: explicit (`$use-style grid`, `/useskill list`) or implicit (referencing
  a recognized product/aesthetic like Vercel, Linear, Stripe, Anthropic, Luma…).
- `list` (or no inferable style) makes it print the available styles and ask which to
  use before designing.
- Workflow: read `styles/<name>.md` from the skill directory, then prefer any
  project-level overrides over the portable spec.
