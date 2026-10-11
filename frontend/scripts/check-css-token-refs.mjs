import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const sourceRoot = path.join(process.cwd(), "src");
const sourceExtensions = new Set([".css", ".vue", ".js", ".jsx", ".ts", ".tsx"]);
const externalToken = /^--(?:reka-|radix-|tw-|vaul-|vis-|headlessui-)/;
// Tailwind v4 generates these theme variables instead of declaring them in src.
const externalExactTokens = new Set(["--spacing", "--font-sans"]);
const externalShadowToken = /^--shadow-(?:2xs|xs|sm|md|lg|xl|2xl)$/;
const definitions = new Set();
const customMediaDefinitions = new Set();
const tokenDefinitions = new Map();
const tokenDependencies = new Map();
const sourceTokenReferences = new Set();
// ChartStyle.vue emits --color-<series-key> from user-provided chart config.
const dynamicPrefixes = new Set();
const references = [];
const customMediaReferences = [];
const radiusViolations = [];

function maskComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\r\n]/g, " "))
    .replace(/(^|\s)\/\/[^\r\n]*/gm, (comment) =>
      comment.replace(/[^\r\n]/g, " "),
    );
}

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!["node_modules", "dist", "coverage"].includes(entry.name)) {
        files.push(...(await collectFiles(entryPath)));
      }
    } else if (sourceExtensions.has(path.extname(entry.name))) {
      files.push(entryPath);
    }
  }
  return files;
}

function hasFallback(source, functionStart, tokenEnd) {
  const open = source.indexOf("(", functionStart);
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === "(") depth += 1;
    if (source[index] === ")") {
      depth -= 1;
      if (depth === 0) {
        return source.slice(tokenEnd, index).trimStart().startsWith(",");
      }
    }
  }
  return false;
}

function lineAt(source, index) {
  return source.slice(0, index).split("\n").length;
}

const files = await collectFiles(sourceRoot);
for (const file of files) {
  const raw = await readFile(file, "utf8");
  const source = maskComments(raw);
  const relativeFile = path.relative(process.cwd(), file).replaceAll(path.sep, "/");
  const isTokenFile = relativeFile.startsWith("src/styles/tokens/");

  if (isTokenFile) {
    const tokenDeclaration = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]*(?:;|(?=\}|$)))/g;
    for (const match of source.matchAll(tokenDeclaration)) {
      const token = match[1];
      const locations = tokenDefinitions.get(token) ?? [];
      locations.push({ file: relativeFile, line: lineAt(source, match.index) });
      tokenDefinitions.set(token, locations);

      const dependencies = tokenDependencies.get(token) ?? new Set();
      for (const dependency of match[2].matchAll(/\bvar\(\s*(--[a-zA-Z0-9_-]+)/g)) {
        dependencies.add(dependency[1]);
      }
      tokenDependencies.set(token, dependencies);
    }
  } else {
    for (const match of source.matchAll(/(?<![a-zA-Z0-9_-])(--[a-zA-Z0-9_-]+)/g)) {
      // A custom-property declaration is a definition, not evidence that a
      // token is consumed. References in the declaration value still count.
      if (/^\s*:/.test(source.slice(match.index + match[1].length))) continue;
      sourceTokenReferences.add(match[1]);
    }
  }

  // UI corner lengths belong to tokens; zero and percentage geometry remain valid.
  // Canvas drawing and standalone report HTML are outside this CSS/Vue contract.
  if ([".css", ".vue"].includes(path.extname(file)) && !relativeFile.startsWith("src/styles/tokens/")) {
    const patterns = [
      /border(?:-[a-z]+)*-radius\s*:[^;\n}]*?\b\d+(?:\.\d+)?(?:px|rem|em)\b/g,
      /rounded(?:-[a-z]+)*-\[\d+(?:\.\d+)?(?:px|rem|em)\]/g,
      /--[a-zA-Z0-9_-]*radius\s*:\s*\d+(?:\.\d+)?(?:px|rem|em)\b/g,
    ];
    for (const pattern of patterns) {
      for (const match of source.matchAll(pattern)) {
        radiusViolations.push({ file: relativeFile, line: lineAt(source, match.index) });
      }
    }
  }

  for (const match of source.matchAll(/(--[a-zA-Z0-9_-]+)(?:['"])?\s*:/g)) {
    definitions.add(match[1]);
  }
  for (const match of source.matchAll(/@custom-media\s+(--[a-zA-Z0-9_-]+)\s*\(/g)) {
    customMediaDefinitions.add(match[1]);
  }
  for (const match of source.matchAll(/(--[a-zA-Z0-9_-]+)\$\{/g)) {
    dynamicPrefixes.add(match[1]);
  }
  for (const match of source.matchAll(/setProperty\(\s*['"](--[a-zA-Z0-9_-]+)['"]/g)) {
    definitions.add(match[1]);
  }

  for (const match of source.matchAll(/\bvar\(\s*(--[a-zA-Z0-9_-]+)/g)) {
    if (!hasFallback(source, match.index, match.index + match[0].length)) {
      references.push({
        token: match[1],
        file: relativeFile,
        line: lineAt(source, match.index),
      });
    }
  }
  for (const match of source.matchAll(/@media\s+([^{}]+)\{/gi)) {
    for (const alias of match[1].matchAll(/\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g)) {
      customMediaReferences.push({
        token: alias[1],
        file: relativeFile,
        line: lineAt(source, match.index + alias.index),
      });
    }
  }
}

const missing = references
  .filter(
    ({ token }) =>
      !definitions.has(token)
      && !externalToken.test(token)
      && !externalExactTokens.has(token)
      && !externalShadowToken.test(token)
      && ![...dynamicPrefixes].some((prefix) => token.startsWith(prefix)),
  )
  .filter(
    ({ token, file, line }, index, list) =>
      list.findIndex(
        (item) => item.token === token && item.file === file && item.line === line,
      ) === index,
  );

const missingCustomMedia = customMediaReferences
  .filter(({ token }) => !customMediaDefinitions.has(token))
  .filter(
    ({ token, file, line }, index, list) =>
      list.findIndex(
        (item) => item.token === token && item.file === file && item.line === line,
      ) === index,
  );

const liveTokens = new Set();
for (const token of tokenDefinitions.keys()) {
  if (
    sourceTokenReferences.has(token)
    || [...dynamicPrefixes].some((prefix) => token.startsWith(prefix))
  ) liveTokens.add(token);
}

const pendingTokens = [...liveTokens];
while (pendingTokens.length > 0) {
  const token = pendingTokens.pop();
  for (const dependency of tokenDependencies.get(token) ?? []) {
    if (tokenDefinitions.has(dependency) && !liveTokens.has(dependency)) {
      liveTokens.add(dependency);
      pendingTokens.push(dependency);
    }
  }
}

const unusedTokens = [...tokenDefinitions]
  .filter(([token]) => !liveTokens.has(token));

if (missing.length > 0) {
  for (const item of missing) {
    process.stderr.write(item.file + ":" + item.line + " references undefined " + item.token + "\n");
  }
  process.stderr.write("CSS token check failed: " + missing.length + " unresolved reference(s).\n");
  process.exitCode = 1;
} else {
  process.stdout.write(
    "CSS token check passed: " + references.length + " reference(s), " + definitions.size + " definition(s).\n",
  );
}

if (missingCustomMedia.length > 0) {
  for (const item of missingCustomMedia) {
    process.stderr.write(item.file + ":" + item.line + " references undefined custom media " + item.token + "\n");
  }
  process.stderr.write(
    "CSS custom media check failed: " + missingCustomMedia.length + " unresolved reference(s).\n",
  );
  process.exitCode = 1;
} else {
  process.stdout.write(
    "CSS custom media check passed: " + customMediaReferences.length + " reference(s), " + customMediaDefinitions.size + " definition(s).\n",
  );
}

if (radiusViolations.length > 0) {
  for (const item of radiusViolations) {
    process.stderr.write(item.file + ":" + item.line + " must use a radius token instead of a literal length.\n");
  }
  process.exitCode = 1;
} else {
  process.stdout.write("UI radius source check passed.\n");
}

if (unusedTokens.length > 0) {
  for (const [token, locations] of unusedTokens) {
    for (const location of locations) {
      process.stderr.write(
        location.file + ":" + location.line + " defines unused " + token + "\n",
      );
    }
  }
  process.stderr.write(
    "CSS token usage check failed: " + unusedTokens.length + " unused token(s).\n",
  );
  process.exitCode = 1;
} else {
  process.stdout.write(
    "CSS token usage check passed: " + liveTokens.size + " reachable token(s).\n",
  );
}
