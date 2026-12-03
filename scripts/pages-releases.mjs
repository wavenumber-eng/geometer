// @ts-check

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  escapeAttribute,
  escapeHtml,
  insertTokenBreaks,
  renderPageFooter,
  renderPageTopbar,
} from "./pages-markdown.mjs";

const RELEASE_FILE_RE = /^(\d{4}-\d{2}-\d{2})\.md$/u;

/**
 * Reads `docs/releases/YYYY-MM-DD.md` files and renders:
 *   - `releases/index.html`
 *   - `releases/<YYYY-MM-DD>.html` for every release note
 *
 * @param {string} repositoryRoot
 * @returns {Promise<Array<{ path: string, html: string }>>}
 */
export async function renderReleasePages(repositoryRoot) {
  const releasesDir = join(repositoryRoot, "docs", "releases");
  const entries = await readdir(releasesDir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && RELEASE_FILE_RE.test(entry.name))
    .map((entry) => entry.name)
    .sort((left, right) => right.localeCompare(left));

  const releases = [];
  for (const fileName of files) {
    const date = fileName.slice(0, -3);
    const markdown = (await readFile(join(releasesDir, fileName), "utf8")).replace(/\r\n/gu, "\n");
    releases.push(parseReleaseNote({ date, markdown }));
  }

  const latestRelease = releases.find(
    (release) => !release.badges.some((badge) => badge.cls === "badge-yanked"),
  );
  if (latestRelease) {
    const nonDefaultBadges = latestRelease.badges.filter((badge) => badge.cls !== "badge-release");
    latestRelease.badges = [{ label: "Latest", cls: "badge-latest" }, ...nonDefaultBadges];
  }

  const pages = [
    {
      path: "releases/index.html",
      html: renderReleasesIndex(releases),
    },
  ];
  for (let index = 0; index < releases.length; index += 1) {
    const release = releases[index];
    const newer = index > 0 ? releases[index - 1] : null;
    const older = index + 1 < releases.length ? releases[index + 1] : null;
    pages.push({
      path: `releases/${release.date}.html`,
      html: renderReleaseDetailPage(release, { newer, older }),
    });
  }
  return pages;
}

function parseReleaseNote({ date, markdown }) {
  const versions = extractVersions(date, markdown);
  const versionLabel = versions.join(", ");
  const badges = detectBadges(markdown);
  const summary = extractSummary(markdown);
  const bodyHtml = renderMarkdownBody(markdown, versionLabel);
  return {
    date,
    slug: `${date}.html`,
    versions,
    versionLabel,
    badges,
    summary,
    bodyHtml,
  };
}

function extractVersions(date, markdown) {
  if (/v0\.1\.0/u.test(markdown)) {
    return ["v0.1.0 – v0.1.3"];
  }
  const found = [];
  for (const match of markdown.matchAll(/^##\s+`(\d{4}\.\d+\.\d+(?:\.\d+)?)`/gmu)) {
    if (!found.includes(match[1])) found.push(match[1]);
  }
  if (found.length > 0) return found;

  const h1Match = markdown.match(/^#\s+Geometer\s+(\d{4}\.\d+\.\d+(?:\.\d+)?)/mu);
  if (h1Match) return [h1Match[1]];

  const [year, month, day] = date.split("-").map((part) => Number.parseInt(part, 10));
  return [`${year}.${month}.${day}`];
}

function detectBadges(markdown) {
  const badges = [];
  if (/\*\*Yanked\b/iu.test(markdown) || />\s*Yanked\b/iu.test(markdown)) {
    badges.push({ label: "Yanked", cls: "badge-yanked" });
  }
  if (/^#{2,3}\s+Breaking\b/imu.test(markdown)) {
    badges.push({ label: "Breaking", cls: "badge-breaking" });
  }
  if (/^#{2,3}\s+Deprecat/imu.test(markdown)) {
    badges.push({ label: "Deprecations", cls: "badge-deprecated" });
  }
  if (badges.length === 0) {
    badges.push({ label: "Release", cls: "badge-release" });
  }
  return badges;
}

function extractSummary(markdown) {
  const lines = markdown.split("\n");
  const candidates = [];
  let index = 0;

  while (index < lines.length) {
    const trimmed = lines[index].trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("|")) {
      index += 1;
      continue;
    }
    if (trimmed.startsWith("```")) {
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) index += 1;
      index += 1;
      continue;
    }
    if (trimmed.startsWith(">")) {
      const quote = [];
      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quote.push(lines[index].trim().replace(/^>\s?/u, ""));
        index += 1;
      }
      const text = stripInlineMarkdown(quote.join(" ")).replace(/\s+/gu, " ").trim();
      if (/^Yanked\b/iu.test(text)) {
        candidates.unshift(text);
      }
      continue;
    }
    if (trimmed.startsWith("- ")) {
      const item = [trimmed.slice(2).trim()];
      index += 1;
      while (
        index < lines.length &&
        lines[index].trim() &&
        !lines[index].trim().startsWith("- ") &&
        !lines[index].trim().startsWith("#") &&
        /^\s+/u.test(lines[index])
      ) {
        item.push(lines[index].trim());
        index += 1;
      }
      const text = stripInlineMarkdown(item.join(" ")).replace(/\s+/gu, " ").trim();
      if (text && !/^Release tag:/iu.test(text)) candidates.push(text);
      continue;
    }
    const para = [trimmed];
    index += 1;
    while (index < lines.length) {
      const next = lines[index].trim();
      if (
        !next ||
        next.startsWith("#") ||
        next.startsWith(">") ||
        next.startsWith("- ") ||
        next.startsWith("|") ||
        next.startsWith("```")
      ) {
        break;
      }
      para.push(next);
      index += 1;
    }
    const text = stripInlineMarkdown(para.join(" ")).replace(/\s+/gu, " ").trim();
    if (
      text &&
      !/^Release identity:/iu.test(text) &&
      !/^Geometer\s+\d{4}\.\d+\.\d+\s+uses tag\b/iu.test(text) &&
      !/^See the changelog\b/iu.test(text)
    ) {
      candidates.push(text);
    }
  }

  const plain = candidates[0] || "";
  if (plain.length <= 220) return plain;

  const sentences = splitSentences(plain);
  if (sentences.length > 0) {
    let combined = sentences[0];
    if (sentences.length > 1 && combined.length + 1 + sentences[1].length <= 240) {
      combined = `${combined} ${sentences[1]}`;
    }
    if (combined.length <= 320) {
      return combined;
    }
  }

  const clipped = plain.slice(0, 207);
  const lastSpace = clipped.lastIndexOf(" ");
  return `${(lastSpace > 120 ? clipped.slice(0, lastSpace) : clipped).trim()}…`;
}

function splitSentences(text) {
  const sentences = [];
  let start = 0;
  for (const match of text.matchAll(/[.!?](?=\s+\S|$)/gu)) {
    const end = (match.index ?? 0) + 1;
    const slice = text.slice(start, end).trim();
    if (slice) sentences.push(slice);
    start = end;
  }
  const tail = text.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences;
}

function stripInlineMarkdown(text) {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/gu, "$1")
    .replace(/`([^`]+)`/gu, "$1")
    .replace(/\*\*([^*]+)\*\*/gu, "$1")
    .replace(/\*([^*]+)\*/gu, "$1");
}

function renderBadgesHtml(badges) {
  return `<div class="badge-row">${badges
    .map((badge) => `<span class="badge ${badge.cls}">${escapeHtml(badge.label)}</span>`)
    .join("")}</div>`;
}

function renderReleasesIndex(releases) {
  const latest =
    releases.find((release) => !release.badges.some((badge) => badge.cls === "badge-yanked")) ??
    releases[0];
  const rowsHtml = releases
    .map(
      (release) => `            <tr>
              <td class="release-col-version"><a href="${escapeAttribute(release.slug)}"><code class="nowrap">${escapeHtml(release.versionLabel)}</code></a></td>
              <td class="release-col-date"><span class="nowrap">${escapeHtml(release.date)}</span></td>
              <td class="release-col-status">${renderBadgesHtml(release.badges)}</td>
              <td class="release-col-summary">${escapeHtml(release.summary)}</td>
            </tr>`,
    )
    .join("\n");

  const latestHref = latest ? latest.slug : "../index.html";
  const latestLabel = latest ? `Latest (${latest.versionLabel})` : "Home";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Geometer release archive with version history, breaking changes, deprecations, and migration notes across Python, Rust, TypeScript, C ABI, and WebAssembly.">
  <title>Releases — Geometer</title>
  <link rel="icon" type="image/svg+xml" href="../assets/logo.svg">
  <link rel="stylesheet" href="../pages.css">
</head>
<body data-page-kind="releases-index">
${renderPageTopbar({ rootRel: "../", subtitle: "Geometer · Releases", activeNav: "releases" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">Date-Based Versioning (CalVer) &middot; ${releases.length} Releases</p>
      <h1>Release Notes &amp; Migration Archive</h1>
      <p class="lede">
        Geometer uses UTC date-based versions: Git tags <code>vYYYY-MM-DD</code>, Python wheels
        <code>wn-geometer==YYYY.M.D</code>, and integer C ABI generations <code>YYYYMMDD</code>. Breaking changes,
        deprecations, and yanked versions are tagged below for quick scanning.
      </p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="${escapeAttribute(latestHref)}">${escapeHtml(latestLabel)} &rarr;</a>
        <a class="btn" href="../cli.html">CLI &amp; IPC Reference</a>
        <a class="btn" href="../wasm.html">WebAssembly Guide</a>
      </div>
    </section>

    <section id="release-history" class="section" aria-labelledby="history-heading">
      <div class="section-head">
        <p class="section-kicker">Newest First</p>
        <h2 id="history-heading">All Releases</h2>
      </div>
      <div class="table-wrap releases-table-wrap">
        <table class="releases-table">
          <thead>
            <tr>
              <th>Version</th>
              <th>Date</th>
              <th>Status</th>
              <th>Summary</th>
            </tr>
          </thead>
          <tbody>
${rowsHtml}
          </tbody>
        </table>
      </div>
    </section>
  </main>

${renderPageFooter({ rootRel: "../", contextLabel: "Releases" })}
</body>
</html>
`;
}

function renderReleaseDetailPage(release, { newer, older }) {
  const newerLink = newer
    ? `<a class="btn" href="${escapeAttribute(newer.slug)}">&larr; Newer: ${escapeHtml(newer.versionLabel)}</a>`
    : `<a class="btn" href="index.html">&larr; All Releases</a>`;
  const olderLink = older
    ? `<a class="btn" href="${escapeAttribute(older.slug)}">Older: ${escapeHtml(older.versionLabel)} &rarr;</a>`
    : `<a class="btn" href="index.html">All Releases &rarr;</a>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Geometer ${escapeAttribute(release.versionLabel)} (${escapeAttribute(release.date)}) release notes: ${escapeAttribute(release.summary)}">
  <title>Geometer ${escapeHtml(release.versionLabel)} — Releases</title>
  <link rel="icon" type="image/svg+xml" href="../assets/logo.svg">
  <link rel="stylesheet" href="../pages.css">
</head>
<body data-page-kind="release-detail">
${renderPageTopbar({ rootRel: "../", subtitle: "Geometer · Releases", activeNav: "releases" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">Release Notes &middot; ${escapeHtml(release.date)}</p>
      <h1>Geometer ${escapeHtml(release.versionLabel)}</h1>
      <div class="release-meta">
        ${renderBadgesHtml(release.badges)}
      </div>
      <div class="hero-actions">
        <a class="btn btn-primary" href="index.html">&larr; All Releases</a>
        <a class="btn" href="../cli.html">CLI &amp; IPC Reference</a>
        <a class="btn" href="../wasm.html">WebAssembly Guide</a>
      </div>
    </section>

    <section class="section release-prose">
${release.bodyHtml}
    </section>

    <nav class="pager" aria-label="Adjacent releases">
      ${newerLink}
      ${olderLink}
    </nav>
  </main>

${renderPageFooter({ rootRel: "../", contextLabel: `Release ${release.versionLabel}` })}
</body>
</html>
`;
}

/**
 * Renders structured release-note Markdown (headings, paragraphs, blockquotes,
 * bullet lists, pipe tables, fenced code blocks) to clean semantic HTML.
 */
function renderMarkdownBody(markdown, versionLabel = "") {
  const lines = markdown.split("\n");
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    // Skip top-level H1 (already shown in the page hero).
    if (/^#\s+/u.test(trimmed)) {
      index += 1;
      continue;
    }

    // Fenced code block.
    if (trimmed.startsWith("```")) {
      const codeLines = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(`      <pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    // Headings (## and ###).
    const headingMatch = trimmed.match(/^(#{2,4})\s+(.+)$/u);
    if (headingMatch) {
      const level = headingMatch[1].length;
      if (
        blocks.length === 0 &&
        level === 2 &&
        versionLabel &&
        stripInlineMarkdown(headingMatch[2]).trim() === versionLabel
      ) {
        index += 1;
        continue;
      }
      blocks.push(`      <h${level}>${renderInlineMarkdown(headingMatch[2])}</h${level}>`);
      index += 1;
      continue;
    }

    // Blockquote callout.
    if (trimmed.startsWith(">")) {
      const quoteLines = [];
      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quoteLines.push(lines[index].trim().replace(/^>\s?/u, ""));
        index += 1;
      }
      blocks.push(
        `      <aside class="doc-callout"><p>${renderInlineMarkdown(quoteLines.join(" "))}</p></aside>`,
      );
      continue;
    }

    // Pipe table.
    if (
      trimmed.startsWith("|") &&
      index + 1 < lines.length &&
      /^\|[\s:-]+(?:\|[\s:-]+)+\|?$/u.test(lines[index + 1].trim())
    ) {
      const headerCells = splitTableRow(trimmed);
      index += 2;
      const bodyRows = [];
      while (index < lines.length && lines[index].trim().startsWith("|")) {
        bodyRows.push(splitTableRow(lines[index].trim()));
        index += 1;
      }
      const thead = `<thead><tr>${headerCells
        .map((cell) => `<th>${renderInlineMarkdown(cell)}</th>`)
        .join("")}</tr></thead>`;
      const tbody = `<tbody>${bodyRows
        .map(
          (row) =>
            `<tr>${row
              .map((cell) => `<td>${insertTokenBreaks(renderInlineMarkdown(cell))}</td>`)
              .join("")}</tr>`,
        )
        .join("")}</tbody>`;
      blocks.push(`      <div class="table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Unordered list.
    if (trimmed.startsWith("- ")) {
      const items = [];
      while (index < lines.length) {
        const current = lines[index].trim();
        if (current.startsWith("- ")) {
          items.push(current.slice(2).trim());
          index += 1;
        } else if (
          current &&
          !current.startsWith("#") &&
          !current.startsWith(">") &&
          !current.startsWith("|") &&
          !current.startsWith("```") &&
          /^\s+/u.test(lines[index])
        ) {
          items[items.length - 1] = `${items[items.length - 1]} ${current}`;
          index += 1;
        } else {
          break;
        }
      }
      const listHtml = items
        .map((item) => `        <li>${renderInlineMarkdown(item)}</li>`)
        .join("\n");
      blocks.push(`      <ul>\n${listHtml}\n      </ul>`);
      continue;
    }

    // Paragraph.
    const paraLines = [];
    while (index < lines.length) {
      const current = lines[index].trim();
      if (
        !current ||
        current.startsWith("#") ||
        current.startsWith(">") ||
        current.startsWith("- ") ||
        current.startsWith("|") ||
        current.startsWith("```")
      ) {
        break;
      }
      paraLines.push(current);
      index += 1;
    }
    blocks.push(`      <p>${renderInlineMarkdown(paraLines.join(" "))}</p>`);
  }

  return blocks.join("\n");
}

function splitTableRow(line) {
  return line
    .replace(/^\|/u, "")
    .replace(/\|$/u, "")
    .split("|")
    .map((cell) => cell.trim());
}

function renderInlineMarkdown(text) {
  // Replace inline code spans with private-use placeholder tokens first so
  // Markdown links and bold/italic emphasis can safely span inline code.
  const codeTokens = [];
  const tokenized = text.replace(/`([^`]+)`/gu, (_match, inner) => {
    const token = `\uE000CODE_${codeTokens.length}\uE001`;
    codeTokens.push(`<code>${escapeHtml(inner)}</code>`);
    return token;
  });
  const rendered = renderInlineProse(tokenized);
  return rendered.replace(
    /\uE000CODE_(\d+)\uE001/gu,
    (_match, idx) => codeTokens[Number(idx)] ?? "",
  );
}

function renderInlineProse(text) {
  let result = "";
  const linkRe = /\[([^\]]+)\]\(([^)]+)\)/gu;
  let lastIndex = 0;

  for (const match of text.matchAll(linkRe)) {
    const start = match.index ?? 0;
    result += formatEmphasis(escapeHtml(text.slice(lastIndex, start)));
    const labelHtml = formatEmphasis(escapeHtml(match[1]));
    const target = rewriteReleaseLink(match[2].trim());
    if (target) {
      result += `<a href="${escapeAttribute(target)}">${labelHtml}</a>`;
    } else {
      result += labelHtml;
    }
    lastIndex = start + match[0].length;
  }
  result += formatEmphasis(escapeHtml(text.slice(lastIndex)));
  return result;
}

function formatEmphasis(escaped) {
  return escaped.replace(/\*\*([^*]+)\*\*/gu, "<strong>$1</strong>");
}

function rewriteReleaseLink(target) {
  if (/^https?:\/\//iu.test(target)) return target;
  if (/^\d{4}-\d{2}-\d{2}\.md$/u.test(target)) {
    return target.replace(/\.md$/u, ".html");
  }
  if (target.endsWith("CHANGELOG.md")) {
    return "https://github.com/wavenumber-eng/geometer/blob/main/CHANGELOG.md";
  }
  if (
    target.endsWith("mesh-illustration-native.md") ||
    target.endsWith("mesh-illustration-geometry.md")
  ) {
    return "../algorithms/toon-illustration.html";
  }
  return "";
}
