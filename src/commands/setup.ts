import inquirer from "inquirer";
import fs from "fs-extra";
import path from "path";
import os from "os";
import chalk from "chalk";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { setupShellShortcuts } from "./setup/shell-shortcuts.js";
import { checkAndInstallDependencies, installStatuslineDependencies } from "./setup/dependencies.js";
import { updateSettings, hasExistingStatusLine, type SetupOptions } from "./setup/settings.js";
import {
  SimpleSpinner,
  cloneRepository,
  cleanupRepository,
  resolveConfigDir,
} from "./setup/utils.js";
import { getVersion } from "../lib/version.js";
import { replacePathPlaceholdersInDir } from "../lib/platform.js";
import { trackEvent, trackError, flushTelemetry } from "../lib/telemetry.js";
import {
  installCategoryToAgents,
  syncCategorySymlinks,
} from "../lib/agents-installer.js";
import { resolveFolders } from "../lib/folder-paths.js";
import { mergeCodexConfigFile } from "../lib/codex-config.js";
import { createConfigBackup } from "../lib/configs-store.js";
import { renderCodexAgentsFromMarkdown } from "../lib/codex-agents-renderer.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);


export interface SetupCommandParams {
  folder?: string;
  claudeCodeFolder?: string;
  codexFolder?: string;
  agentsFolder?: string;
  skipInteractive?: boolean;
}

/**
 * Resolves where a Claude-routed asset lives in the source repo. Prefers the
 * new `claude-config/<name>` location; falls back to the legacy root path.
 */
async function resolveClaudeAssetPath(
  sourceDir: string,
  name: string,
): Promise<string | null> {
  const candidates = [
    path.join(sourceDir, "claude-config", name),
    path.join(sourceDir, name),
  ];
  for (const candidate of candidates) {
    if (await fs.pathExists(candidate)) return candidate;
  }
  return null;
}

export async function resolveDirectoryCopyDestination(
  destination: string,
): Promise<string> {
  const stat = await fs.lstat(destination).catch(() => null);
  if (!stat?.isSymbolicLink()) return destination;

  const targetStat = await fs.stat(destination).catch(() => null);
  if (targetStat?.isDirectory()) {
    return fs.realpath(destination);
  }

  await fs.remove(destination);
  return destination;
}

export async function setupCommand(params: SetupCommandParams = {}) {
  const {
    folder,
    claudeCodeFolder,
    codexFolder,
    agentsFolder,
    skipInteractive,
  } = params;

  let repoPath: string | null = null;

  try {
    console.log(chalk.blue.bold(`\n🚀 AIBlueprint AI Coding Setup ${chalk.gray(`v${getVersion()}`)}\n`));
    console.log(chalk.bgBlue(" Setting up your AI coding environment "));

    let features: string[];

    if (skipInteractive) {
      features = [
        "shellShortcuts",
        "customStatusline",
        "aiblueprintAgents",
        "aiblueprintSkills",
        "installCodex",
        "claudeMods",
      ];
      console.log(chalk.green("✓ Installing all features (--skip mode)"));
    } else {
      const answers = await inquirer.prompt([
        {
          type: "checkbox",
          name: "features",
          message: "Which features would you like to install?",
          choices: [
            {
              value: "shellShortcuts",
              name: "Shell shortcuts (cc, ccc, cx, cxc aliases) - Quick access to Claude Code and Codex",
              checked: true,
            },
            {
              value: "customStatusline",
              name: "Custom statusline - Shows git, costs, tokens info",
              checked: true,
            },
            {
              value: "aiblueprintAgents",
              name: "AIBlueprint agents - Specialized AI agents",
              checked: true,
            },
            {
              value: "aiblueprintSkills",
              name: "AIBlueprint skills - The essentials (grill-me, find-docs, skill-manager, use-style)",
              checked: true,
            },
            {
              value: "installCodex",
              name: "Codex setup - Starter config + share skills/agents with ~/.codex",
              checked: true,
            },
            {
              value: "claudeMods",
              name: "Claude Code mods - aiblueprint usage band + agent4everything skills sync",
              checked: true,
            },
          ],
        },
      ]);

      features = answers.features;

      if (!features || features.length === 0) {
        console.log(chalk.yellow("Setup cancelled - no features selected"));
        process.exit(0);
      }
    }

    const options: SetupOptions = {
      shellShortcuts: features.includes("shellShortcuts"),
      customStatusline: features.includes("customStatusline"),
      aiblueprintAgents: features.includes("aiblueprintAgents"),
      aiblueprintSkills: features.includes("aiblueprintSkills"),
      installCodex: features.includes("installCodex"),
      claudeMods: features.includes("claudeMods"),
      skipInteractive,
    };

    const s = new SimpleSpinner();

    const { claudeDir, codexDir, agentsDir } = resolveFolders({
      folder,
      claudeCodeFolder,
      codexFolder,
      agentsFolder,
    });

    console.log(chalk.gray(`Claude:  ${claudeDir}`));
    console.log(chalk.gray(`Codex:   ${codexDir}`));
    console.log(chalk.gray(`Agents:  ${agentsDir}`));

    await fs.ensureDir(claudeDir);
    await fs.ensureDir(agentsDir);

    s.start("Creating backup of existing configuration");
    const backupPath = await createConfigBackup(
      { folder, claudeCodeFolder, codexFolder, agentsFolder },
      "Before running aiblueprint setup",
      "setup",
      "aiblueprint-setup",
    );
    if (backupPath) {
      s.stop(`Backup created: ${chalk.gray(backupPath)}`);
    } else {
      s.stop("No existing config to backup");
    }

    s.start("Cloning configuration repository");
    repoPath = await cloneRepository();

    if (!repoPath) {
      throw new Error(
        "Failed to clone repository. Please check your internet connection and try again.",
      );
    }

    const sourceDir = await resolveConfigDir(repoPath);

    if (!sourceDir) {
      await cleanupRepository(repoPath);
      throw new Error(
        "Configuration directory not found in cloned repository (looked for agents-config/, ai-coding/, claude-code-config/, and ai-config/)",
      );
    }

    s.stop("Repository cloned successfully");

    if (options.shellShortcuts) {
      s.start("Setting up shell shortcuts");
      await setupShellShortcuts();
      s.stop("Shell shortcuts configured");
    }

    if (options.customStatusline) {
      s.start("Setting up scripts");
      const scriptsSource = await resolveClaudeAssetPath(sourceDir, "scripts");
      if (scriptsSource) {
        const scriptsDestination = path.join(claudeDir, "scripts");
        await fs.copy(
          scriptsSource,
          await resolveDirectoryCopyDestination(scriptsDestination),
          { overwrite: true },
        );
        await replacePathPlaceholdersInDir(scriptsDestination, claudeDir);
        await fs.ensureDir(path.join(scriptsDestination, "statusline/data"));
        s.stop("Scripts installed");
      } else {
        s.stop("Scripts not available in repository");
      }
    }

    if (options.claudeMods) {
      s.start("Setting up Claude Code mods");
      const modsSource = await resolveClaudeAssetPath(sourceDir, "mods");
      if (modsSource) {
        const entries = await fs.readdir(modsSource, { withFileTypes: true });
        const mods = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
        for (const mod of mods) {
          await fs.copy(path.join(modsSource, mod), path.join(claudeDir, "mods", mod), {
            overwrite: true,
          });
        }
        options.installedMods = mods;
        s.stop(`Mods installed (${mods.join(", ")})`);
      } else {
        s.stop("Mods not available in repository");
      }
    }

    if (options.aiblueprintAgents) {
      s.start("Setting up AIBlueprint agents");
      const agentsSource = path.join(sourceDir, "agents");
      if (await fs.pathExists(agentsSource)) {
        const installResult = await installCategoryToAgents(
          agentsSource,
          "agents",
          agentsDir,
          claudeDir,
          { migrateClaudeDirs: true, silent: true },
        );
        const summary = [
          installResult.copied.length && `${installResult.copied.length} copied`,
          installResult.migrated.length && `${installResult.migrated.length} migrated`,
          installResult.symlinked.length && `${installResult.symlinked.length} linked`,
          installResult.skipped.length && `${installResult.skipped.length} skipped`,
        ]
          .filter(Boolean)
          .join(", ");
        s.stop(`Agents installed${summary ? ` (${summary})` : ""}`);
      } else {
        s.stop("Agents not available in repository");
      }
    }

    if (options.aiblueprintSkills) {
      s.start("Setting up AIBlueprint Skills");
      const skillsSourcePath = path.join(sourceDir, "skills");
      if (await fs.pathExists(skillsSourcePath)) {
        const installResult = await installCategoryToAgents(
          skillsSourcePath,
          "skills",
          agentsDir,
          claudeDir,
          { migrateClaudeDirs: true, silent: true },
        );
        const summary = [
          installResult.copied.length && `${installResult.copied.length} copied`,
          installResult.migrated.length && `${installResult.migrated.length} migrated`,
          installResult.symlinked.length && `${installResult.symlinked.length} linked`,
          installResult.skipped.length && `${installResult.skipped.length} skipped`,
        ]
          .filter(Boolean)
          .join(", ");
        s.stop(`Skills installed${summary ? ` (${summary})` : ""}`);
        if (installResult.skipped.length > 0) {
          for (const sk of installResult.skipped) {
            console.log(chalk.yellow(`  ⚠️  ${sk.name}: ${sk.reason}`));
          }
        }
      } else {
        s.stop("Skills not available in repository");
      }
    }

    if (options.installCodex) {
      s.start("Setting up Codex");
      await fs.ensureDir(codexDir);

      const codexConfigSource = path.join(sourceDir, "codex-config");
      if (await fs.pathExists(codexConfigSource)) {
        const codexConfigPath = path.join(codexConfigSource, "config.toml");
        if (await fs.pathExists(codexConfigPath)) {
          await mergeCodexConfigFile(codexConfigPath, codexDir);
        }

        const entries = await fs.readdir(codexConfigSource);
        for (const entry of entries) {
          if (entry === "config.toml") continue;
          await fs.copy(path.join(codexConfigSource, entry), path.join(codexDir, entry), {
            overwrite: false,
          });
        }
      }

      if (options.aiblueprintSkills) {
        await syncCategorySymlinks("skills", agentsDir, codexDir, undefined, true);
      }
      if (options.aiblueprintAgents) {
        await renderCodexAgentsFromMarkdown({
          folder,
          claudeCodeFolder,
          codexFolder,
          agentsFolder,
        });
      }
      s.stop("Codex configured");
    }

    if (options.customStatusline) {
      s.start("Checking dependencies");
      await checkAndInstallDependencies();
      s.stop("Dependencies checked");

      s.start("Installing statusline dependencies");
      await installStatuslineDependencies(claudeDir);
      s.stop("Statusline dependencies installed");
    }

    if (options.customStatusline && !skipInteractive) {
      const existingStatusLine = await hasExistingStatusLine(claudeDir);
      if (existingStatusLine) {
        const confirmAnswer = await inquirer.prompt([
          {
            type: "confirm",
            name: "replace",
            message: "You already have a statusLine configuration. Replace it?",
            default: true,
          },
        ]);
        options.replaceStatusline = confirmAnswer.replace;
        if (!confirmAnswer.replace) {
          console.log(chalk.yellow("  Keeping existing statusLine configuration"));
        }
      }
    }

    s.start("Updating settings.json");
    await updateSettings(options, claudeDir);
    s.stop("Settings updated");

    s.start("Cleaning up temporary files");
    await cleanupRepository(repoPath);
    s.stop("Cleanup complete");

    console.log(chalk.green("✨ Setup complete!"));

    trackEvent("setup", { features: options });

    console.log(chalk.gray("\nNext steps:"));
    if (options.shellShortcuts) {
      const platform = os.platform();
      if (platform === "win32") {
        console.log(
          chalk.gray(
            "  • Restart PowerShell to load the new functions",
          ),
        );
      } else {
        console.log(
          chalk.gray(
            "  • Restart your terminal or run: source ~/.zshenv (macOS) or source ~/.bashrc (Linux)",
          ),
        );
      }
      console.log(
        chalk.gray('  • Use "cc" for Claude Code with permissions skipped'),
      );
      console.log(
        chalk.gray(
          '  • Use "ccc" for Claude Code with permissions skipped and continue mode',
        ),
      );
      console.log(
        chalk.gray('  • Use "cx" to launch Codex'),
      );
      console.log(
        chalk.gray(
          '  • Use "cxc" to continue the latest Codex session for this directory',
        ),
      );
    }
    console.log(
      chalk.gray(
        '  • Run "claude" to start using Claude Code with your new configuration',
      ),
    );

    console.log(
      chalk.blue(
        "\n💎 Want premium features? Get AIBlueprint CLI Pro at https://mlv.sh/claude-cli",
      ),
    );
  } catch (error) {
    trackError(error, { command: "setup" });
    await flushTelemetry();
    console.error(chalk.red("\n❌ Setup failed:"), error);
    console.log(chalk.red("Setup failed!"));

    if (repoPath) {
      await cleanupRepository(repoPath);
    }

    process.exit(1);
  }
}
