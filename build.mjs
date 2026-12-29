import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

process.chdir(dirname(fileURLToPath(import.meta.url)));
const read = file => readFileSync(file, 'utf8');
const { pages } = JSON.parse(read('pages.json'));
const entries = new Set(pages.map(page => page.url));
const hash = createHash('sha256').update(read('build.mjs'));
const sources = execFileSync('git', ['ls-files', '-z'], { maxBuffer: 4_000_000 })
  .toString().split('\0').filter(file =>
    /^(?:_assets|_runtime|data|files|plugins|resources)\//.test(file) ||
    /^(?:[^/]+\.html|shouldShow\w+Hint)$/.test(file));
for (const file of sources) hash.update(file).update(readFileSync(file));
const prefix = 'v/' + hash.digest('hex').slice(0, 16);
const base = '<base href="/' + prefix + '/">';

function write(file, data) {
  const destination = 'dist/' + file;
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, data);
}

function scripts(html) {
  return [...html.matchAll(/<script src="([^"]+)"><\/script>/g)];
}

function bundle(name, tags) {
  const code = tags.map(tag => read(tag[1])).join('\n;\n');
  new Script(code, { filename: name });
  write(prefix + '/' + name, code);
}

function replaceScripts(html, tags, name) {
  const block = html.slice(tags[0].index, tags.at(-1).index + tags.at(-1)[0].length);
  if (block.replace(/<script src="[^"]+"><\/script>/g, '').trim()) {
    throw new Error('Unexpected inline code between scripts in ' + name);
  }
  return html.replace(block, '<script src="' + name + '"></script>');
}

rmSync('dist', { recursive: true, force: true });
const shared = scripts(read(pages[0].url)).filter(tag =>
  (tag[1].startsWith('_runtime/') && !tag[1].endsWith('/ios.js')) || tag[1] === 'data/document.js');
bundle('page.js', shared);

function viewerStyles(file) {
  const css = read(file).trimStart().replace(/url\(['"]?(\.\.\/[^'")]+)['"]?\)/g, (_, relative) =>
    "url('" + posix.join(posix.dirname(file), relative) + "')");
  return '<style>' + css + '</style>';
}

function viewerScript(file) {
  let code = read(file);
  if (file.endsWith('/jquery-3.7.1.min.js')) {
    // Only the inner pages use the jQuery UI widgets appended to the core library.
    code = code.split('/*! jQuery UI -')[0];
  }
  return '<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>';
}

const plugins = [...read('data/document.js').matchAll(/"((?:plugins|_runtime)\/[^"]+\.(?:css|js))"/g)]
  .map(match => match[1]);
const shell = read('index.html')
  .replace('<head>', '<head>\n' + base)
  .replace(/<link type="text\/css" href="([^"]+)" rel="Stylesheet" \/>/g, (_, file) => viewerStyles(file))
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => viewerScript(file))
  .replace('origLoadDocument(doc);', 'doc.additionalJs = []; doc.additionalCss = []; origLoadDocument(doc);')
  .replace('</head>', () => plugins.filter(f => f.endsWith('.css')).map(viewerStyles).join('\n') + '</head>')
  .replace('</body>', () => plugins.filter(f => f.endsWith('.js')).map(viewerScript).join('\n') + '</body>');
write('index.html', shell);

const redirects = ['/ /index.html 200'];
const previous = process.argv[2];
if (previous && previous !== prefix) {
  if (!/^v\/[0-9a-f]{16}$/.test(previous)) throw new Error('Invalid previous version');
  redirects.push('/' + previous + '/* /' + prefix + '/:splat 302');
}
for (const dir of ['_runtime', '_assets', 'data', 'plugins', 'files', 'resources']) {
  redirects.push('/' + dir + '/* /' + prefix + '/' + dir + '/:splat 302');
}
for (const file of sources) {
  if (file === 'index.html') continue;
  if (file === 'start.html') {
    write(file, read(file));
  } else if (entries.has(file)) {
    const html = read(file);
    const tags = scripts(html).slice(0, shared.length);
    if (tags.length !== shared.length || tags.some((tag, i) => tag[1] !== shared[i][1])) {
      throw new Error('Unexpected script order in ' + file);
    }
    const packed = replaceScripts(html, tags, 'page.js');
    write(prefix + '/' + file, packed);
    write(file, packed.replace('<head>', '<head>\n' + base));
    entries.delete(file);
  } else if (file.startsWith('shouldShow')) {
    write(file, readFileSync(file));
    write(prefix + '/' + file, readFileSync(file));
  } else {
    write(prefix + '/' + file, readFileSync(file));
  }
}
if (entries.size) throw new Error('Missing pages: ' + [...entries].join(', '));
write('_redirects', redirects.join('\n') + '\n');
write('robots.txt', 'User-agent: *\nDisallow: /\n');
write('_headers', `/*
  X-Robots-Tag: noindex, nofollow, noarchive
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Content-Security-Policy: form-action 'none'; frame-ancestors 'self'; base-uri 'self'
/v/*
  Cache-Control: public, max-age=31536000, immutable
`);
console.log(prefix, pages.length, 'pages');
