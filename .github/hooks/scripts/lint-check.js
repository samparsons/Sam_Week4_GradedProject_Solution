#!/usr/bin/env node
/**
 * PostToolUse hook — runs ESLint on any src/*.js file edited by the agent.
 * Injects a systemMessage if ESLint reports errors so the agent can self-correct.
 */
import { execSync } from 'child_process';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '../../..');

let input;
try {
  const raw = readFileSync('/dev/stdin', 'utf8').trim();
  input = raw ? JSON.parse(raw) : {};
} catch {
  process.exit(0);
}

// Normalise across different agent hook payloads
const toolName = input.tool_name ?? input.toolName ?? '';
const toolInput = input.tool_input ?? input.toolInput ?? {};
const filePath = toolInput.filePath ?? toolInput.file_path ?? '';

const EDIT_TOOLS = new Set([
  'replace_string_in_file',
  'create_file',
  'multi_replace_string_in_file',
]);

// Only lint .js files inside src/
if (!EDIT_TOOLS.has(toolName) || !filePath.endsWith('.js') || !filePath.includes('/src/')) {
  process.exit(0);
}

try {
  execSync(`npx eslint --no-ignore "${filePath}"`, {
    cwd: projectRoot,
    stdio: 'pipe',
  });
  // No errors — exit cleanly
  process.exit(0);
} catch (err) {
  const output = (err.stdout?.toString() ?? '') + (err.stderr?.toString() ?? '');
  const errorLines = output.split('\n').filter((l) => l.includes(' error '));

  if (errorLines.length > 0) {
    // Inject a non-blocking message so the agent sees and fixes the errors
    process.stdout.write(
      JSON.stringify({
        continue: true,
        systemMessage: `ESLint found ${errorLines.length} error(s) in ${filePath}:\n${errorLines.join('\n')}\n\nPlease fix these before continuing.`,
      })
    );
  }
  process.exit(0);
}
