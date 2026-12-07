import JSZip from 'jszip';

export interface ExtractedCodeFile {
  id: string;
  filename: string;
  language: string;
  content: string;
  lines: number;
  bytes: number;
}

export interface ExtractedArtifacts {
  files: ExtractedCodeFile[];
  hasMultipleFiles: boolean;
  hasLargeSingleFile: boolean;
  hasLargeDocument: boolean;
  suggestedDocFilename: string;
}

const LANG_EXTENSION_MAP: Record<string, { ext: string; defaultName: string }> = {
  python: { ext: 'py', defaultName: 'main.py' },
  py: { ext: 'py', defaultName: 'main.py' },
  javascript: { ext: 'js', defaultName: 'index.js' },
  js: { ext: 'js', defaultName: 'index.js' },
  typescript: { ext: 'ts', defaultName: 'index.ts' },
  ts: { ext: 'ts', defaultName: 'index.ts' },
  tsx: { ext: 'tsx', defaultName: 'App.tsx' },
  jsx: { ext: 'jsx', defaultName: 'App.jsx' },
  html: { ext: 'html', defaultName: 'index.html' },
  css: { ext: 'css', defaultName: 'styles.css' },
  scss: { ext: 'scss', defaultName: 'styles.scss' },
  json: { ext: 'json', defaultName: 'data.json' },
  sql: { ext: 'sql', defaultName: 'query.sql' },
  bash: { ext: 'sh', defaultName: 'script.sh' },
  sh: { ext: 'sh', defaultName: 'script.sh' },
  shell: { ext: 'sh', defaultName: 'script.sh' },
  zsh: { ext: 'sh', defaultName: 'script.sh' },
  yaml: { ext: 'yml', defaultName: 'config.yml' },
  yml: { ext: 'yml', defaultName: 'config.yml' },
  xml: { ext: 'xml', defaultName: 'data.xml' },
  markdown: { ext: 'md', defaultName: 'document.md' },
  md: { ext: 'md', defaultName: 'document.md' },
  java: { ext: 'java', defaultName: 'Main.java' },
  cpp: { ext: 'cpp', defaultName: 'main.cpp' },
  'c++': { ext: 'cpp', defaultName: 'main.cpp' },
  c: { ext: 'c', defaultName: 'main.c' },
  go: { ext: 'go', defaultName: 'main.go' },
  rust: { ext: 'rs', defaultName: 'main.rs' },
  rs: { ext: 'rs', defaultName: 'main.rs' },
  php: { ext: 'php', defaultName: 'index.php' },
  ruby: { ext: 'rb', defaultName: 'script.rb' },
  rb: { ext: 'rb', defaultName: 'script.rb' },
  swift: { ext: 'swift', defaultName: 'main.swift' },
  kotlin: { ext: 'kt', defaultName: 'Main.kt' },
  csv: { ext: 'csv', defaultName: 'data.csv' },
  txt: { ext: 'txt', defaultName: 'notes.txt' },
  text: { ext: 'txt', defaultName: 'notes.txt' },
};

const VALID_FILENAME_REGEX =
  /([a-zA-Z0-9_./-]+\.(?:py|js|mjs|cjs|ts|tsx|jsx|html|css|scss|json|sql|sh|yml|yaml|xml|md|txt|java|cpp|c|go|rs|php|rb|swift|kt|csv|env))\b/i;

function sanitizeFilename(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^['"`(]+|['"`):]+$/g, '')
    .replace(/^\/+/, '');
  // Keep relative paths safe (no ../)
  const safeParts = cleaned
    .split('/')
    .filter((part) => part && part !== '.' && part !== '..');
  return safeParts.join('/') || 'file.txt';
}

function detectFilenameFromPrecedingText(precedingText: string): string | null {
  const lines = precedingText.split('\n').slice(-3).reverse();
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const backtickMatch = trimmed.match(/`([^`]+)`/);
    if (backtickMatch?.[1]) {
      const m = backtickMatch[1].match(VALID_FILENAME_REGEX);
      if (m?.[1]) return sanitizeFilename(m[1]);
    }
    const directMatch = trimmed.match(VALID_FILENAME_REGEX);
    if (directMatch?.[1]) {
      return sanitizeFilename(directMatch[1]);
    }
  }
  return null;
}

function detectFilenameFromCodeHeader(code: string): string | null {
  const firstLine = code.split('\n')[0]?.trim() || '';
  if (!firstLine) return null;

  const commentHeader = firstLine.match(
    /^(?:#|\/\/|\/\*|<!--|--)\s*(?:file(?:name)?\s*:\s*)?([^\s*<>]+)/i
  );
  if (commentHeader?.[1]) {
    const m = commentHeader[1].match(VALID_FILENAME_REGEX);
    if (m?.[1]) return sanitizeFilename(m[1]);
  }
  return null;
}

function detectFilenameFromUserPrompt(userPrompt: string): string | null {
  if (!userPrompt) return null;
  const m = userPrompt.match(VALID_FILENAME_REGEX);
  return m?.[1] ? sanitizeFilename(m[1]) : null;
}

export function extractCodeArtifacts(
  markdown: string,
  userPrompt = ''
): ExtractedArtifacts {
  const fenceRegex = /```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g;
  const rawMatches: { lang: string; code: string; startIndex: number }[] = [];

  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(markdown)) !== null) {
    const lang = (match[1] || 'text').toLowerCase();
    const code = match[2].replace(/\n$/, '');
    if (code.trim()) {
      rawMatches.push({ lang, code, startIndex: match.index });
    }
  }

  const usedNames = new Set<string>();
  const promptFilename = detectFilenameFromUserPrompt(userPrompt);
  const files: ExtractedCodeFile[] = [];

  rawMatches.forEach((item, index) => {
    const preceding = markdown.slice(Math.max(0, item.startIndex - 220), item.startIndex);
    let candidateName =
      detectFilenameFromCodeHeader(item.code) ||
      detectFilenameFromPrecedingText(preceding);

    if (!candidateName && rawMatches.length === 1 && promptFilename) {
      candidateName = promptFilename;
    }

    if (!candidateName) {
      const mapping = LANG_EXTENSION_MAP[item.lang];
      candidateName = mapping ? mapping.defaultName : `snippet_${index + 1}.txt`;
    }

    // Deduplicate filenames cleanly
    let finalName = candidateName;
    if (usedNames.has(finalName.toLowerCase())) {
      const dotIdx = candidateName.lastIndexOf('.');
      const stem = dotIdx > 0 ? candidateName.slice(0, dotIdx) : candidateName;
      const ext = dotIdx > 0 ? candidateName.slice(dotIdx) : '';
      let counter = 2;
      while (usedNames.has(`${stem}_${counter}${ext}`.toLowerCase())) {
        counter += 1;
      }
      finalName = `${stem}_${counter}${ext}`;
    }
    usedNames.add(finalName.toLowerCase());

    const lines = item.code.split('\n').length;
    const bytes = new Blob([item.code]).size;

    files.push({
      id: `file-${index}-${finalName}`,
      filename: finalName,
      language: item.lang,
      content: item.code,
      lines,
      bytes,
    });
  });

  const promptLower = userPrompt.toLowerCase();
  const promptAskedForFile =
    /\b(?:file|script|download|zip|project|py\b|\.py\b|\.js\b|\.ts\b|\.html\b|\.css\b|\.json\b|python|javascript|typescript|code)\b/i.test(
      promptLower
    );

  const hasMultipleFiles = files.length >= 2;
  const hasLargeSingleFile =
    files.length === 1 &&
    (files[0].lines >= 8 || files[0].bytes >= 240 || promptAskedForFile);

  const wantsDoc = /\b(?:\.md|\.txt|markdown|document|report|article|notes|essay)\b/i.test(
    promptLower
  );
  const hasLargeDocument =
    files.length === 0 && (markdown.length >= 1400 || (wantsDoc && markdown.length >= 300));

  const suggestedDocFilename = promptLower.includes('.txt')
    ? 'heartai-response.txt'
    : 'heartai-response.md';

  return {
    files,
    hasMultipleFiles,
    hasLargeSingleFile,
    hasLargeDocument,
    suggestedDocFilename,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function triggerDownloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.split('/').pop() || filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerDownloadBlob(blob, filename);
}

export async function downloadFilesAsZip(
  files: ExtractedCodeFile[],
  zipFilename = 'heartai-files.zip'
): Promise<void> {
  const zip = new JSZip();
  for (const file of files) {
    zip.file(file.filename, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownloadBlob(blob, zipFilename);
}

const PREVIEWABLE_LANGUAGES = new Set([
  'html',
  'htm',
  'svg',
  'css',
  'javascript',
  'js',
  'jsx',
  'markdown',
  'md',
]);

export function isPreviewSupported(files: ExtractedCodeFile[]): boolean {
  return files.some((f) => PREVIEWABLE_LANGUAGES.has(f.language.toLowerCase()));
}

/**
 * Stitches multi-file web code (HTML + CSS + JS) or standalone SVG/HTML/JS
 * into a self-contained HTML document for safe sandboxed iframe preview.
 */
export function buildLivePreviewHtml(
  files: ExtractedCodeFile[],
  isDarkTheme = false
): string | null {
  if (files.length === 0) return null;

  const htmlFile = files.find((f) =>
    ['html', 'htm'].includes(f.language.toLowerCase())
  );
  const svgFile = files.find((f) => f.language.toLowerCase() === 'svg');
  const cssFiles = files.filter((f) => f.language.toLowerCase() === 'css');
  const jsFiles = files.filter((f) =>
    ['javascript', 'js'].includes(f.language.toLowerCase())
  );

  const combinedCss = cssFiles.map((f) => f.content).join('\n\n');
  const combinedJs = jsFiles.map((f) => f.content).join('\n\n');

  if (htmlFile) {
    let doc = htmlFile.content;
    const styleBlock = combinedCss ? `<style>\n${combinedCss}\n</style>` : '';
    const scriptBlock = combinedJs ? `<script>\n${combinedJs}\n</script>` : '';

    if (styleBlock) {
      if (/<\/head>/i.test(doc)) {
        doc = doc.replace(/<\/head>/i, `${styleBlock}\n</head>`);
      } else {
        doc = `${styleBlock}\n${doc}`;
      }
    }

    if (scriptBlock) {
      if (/<\/body>/i.test(doc)) {
        doc = doc.replace(/<\/body>/i, `${scriptBlock}\n</body>`);
      } else {
        doc = `${doc}\n${scriptBlock}`;
      }
    }

    return doc;
  }

  if (svgFile) {
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body { margin: 0; height: 100%; display: flex; align-items: center; justify-content: center; background: ${isDarkTheme ? '#1e1d1b' : '#faf9f6'}; }
  svg { max-width: 92vw; max-height: 92vh; }
</style>
</head>
<body>${svgFile.content}</body>
</html>`;
  }

  if (jsFiles.length > 0) {
    const safeJs = combinedJs.replace(/<\/script>/gi, '<\\/script>');
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { font-family: ui-monospace, Menlo, monospace; padding: 18px; margin: 0; background: ${isDarkTheme ? '#1e1d1b' : '#faf9f6'}; color: ${isDarkTheme ? '#eceae4' : '#1f1e1b'}; font-size: 13px; line-height: 1.6; }
  .log { padding: 6px 10px; border-bottom: 1px solid ${isDarkTheme ? '#35332f' : '#e5e2d9'}; white-space: pre-wrap; }
  .err { color: #ef4444; }
  .hdr { font-family: system-ui, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.6; margin-bottom: 10px; }
</style>
</head>
<body>
<div class="hdr">JavaScript Console Output</div>
<div id="out"></div>
<script>
  const out = document.getElementById('out');
  const append = (args, cls = 'log') => {
    const div = document.createElement('div');
    div.className = cls;
    div.textContent = args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ');
    out.appendChild(div);
  };
  console.log = (...a) => append(a);
  console.info = (...a) => append(a);
  console.warn = (...a) => append(a);
  console.error = (...a) => append(a, 'log err');
  window.onerror = (msg) => append(['Error: ' + msg], 'log err');
  try {
    ${safeJs}
    if (!out.children.length) append(['Script executed with no console output.']);
  } catch (e) {
    append(['Error: ' + (e && e.message ? e.message : e)], 'log err');
  }
</script>
</body>
</html>`;
  }

  if (cssFiles.length > 0) {
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>${combinedCss}</style>
</head>
<body style="padding: 24px; font-family: system-ui, sans-serif;">
  <div class="card container box">
    <h1>CSS Preview Heading</h1>
    <p>Sample paragraph styled with your generated CSS rules.</p>
    <button type="button">Sample Button</button>
  </div>
</body>
</html>`;
  }

  return null;
}

