import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../landing/', import.meta.url));
const target = fileURLToPath(new URL('../dist/', import.meta.url));
const { languages, copy } = JSON.parse(await readFile(new URL('./site-languages.json', import.meta.url), 'utf8'));
const origin = 'https://andyhorn.me';
const routes = ['/', '/collaboration/', '/services/custom-web-apps/', '/products/', '/products/parfos/', '/products/parfos/assistant/', '/products/actogram/'];
const extensions = new Set(routes);
const brandNames = new Set(['Andy Horn', 'ParfOS', 'Actogram', 'Essence Parf', 'Upwork']);
const collaborationCopy = JSON.parse(await readFile(new URL("./collaboration-copy.json", import.meta.url), "utf8"));
const translations = new Map(Object.entries({...copy, ...collaborationCopy}));
const parfosScreenAssets = new Set(await readdir(join(source, 'products/parfos/screens')));
const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const localizedPath = (locale, route) => (locale.prefix ? '/' + locale.prefix : '') + route;
const htmlFile = (route) => route.endsWith('.html') ? route.slice(1) : route.slice(1) + 'index.html';

function translate(locale, text, context = 'text') {
  if (locale.tag === 'en' || brandNames.has(text) || !/[A-Za-z]/.test(text)) return text;
  const localized = translations.get(text)?.[locale.tag];
  if (!localized) {
    if (context === 'meta' && /^(?:width=|website$|noindex$|https?:)/.test(text)) return text;
    throw new Error('Missing ' + locale.tag + ' translation: ' + text);
  }
  return localized;
}

function selector(locale, route, notFound) {
  const entries = languages.map((lang) => '<li><a lang="' + lang.tag + '" hreflang="' + lang.tag + '" href="' +
    localizedPath(lang, notFound ? '/' : route) + '"' + (lang.tag === locale.tag ? ' aria-current="true"' : '') + '>' +
    escapeHtml(lang.name) + '</a></li>').join('');
  return '<details class="site-language' + (notFound ? ' site-language-404' : '') + '"><summary aria-label="' + escapeHtml(locale.menu + ': ' + locale.name) + '">' +
    escapeHtml(locale.name) + '</summary><ul>' + entries + '</ul></details>';
}

function render(raw, route, locale) {
  const notFound = route === '/404.html';
  const absolute = origin + localizedPath(locale, route);
  const fragments = [];
  let page = raw.replace(/<!--[^]*?-->|<script\b[^>]*>[^]*?<\/script>/g, (fragment) => {
    if (fragment.startsWith('<script')) {
      const value = JSON.parse(fragment.slice(fragment.indexOf('>') + 1, fragment.lastIndexOf('<')));
      value.url = absolute;
      value.name = translate(locale, value.name);
      value.inLanguage = locale.tag;
      value.mainEntity.serviceType = locale.service;
      value.mainEntity.provider.jobTitle = translate(locale, value.mainEntity.provider.jobTitle);
      fragment = '<script type="application/ld+json">' + JSON.stringify(value).replaceAll('<', '\\u003c') + '</script>';
    }
    return '<!--#preserved:' + (fragments.push(fragment) - 1) + '-->';
  });
  page = page.replace('<html lang="en">', '<html lang="' + locale.tag + '">');
  page = page.replace(/>([^<>]+)</g, (whole, value) => {
    const key = value.trim();
    if (!/[A-Za-z]/.test(key) || brandNames.has(key)) return whole;
    return '>' + value.replace(key, escapeHtml(translate(locale, key))) + '<';
  });
  page = page.replace(/\b(content|aria-label|alt|title)="([^"]*)"/g, (whole, attr, value) =>
    attr + '="' + escapeHtml(translate(locale, value, 'meta')) + '"');
  page = page.replace(/\b(href|src)="([^"]*)"/g, (whole, attr, link) => {
    if (attr === 'href' && link === 'https://parfos.app/' && ['ru', 'uk'].includes(locale.tag)) {
      return attr + '="https://parfos.app/' + locale.tag + '/"';
    }
    if (link.startsWith('mailto:')) {
      const email = new URL(link);
      email.searchParams.set('subject', route === '/collaboration/' ? translate(locale, 'Collaboration inquiry') : locale.subject);
      return attr + '="' + escapeHtml(email.href.replaceAll('+', '%20')) + '"';
    }
    if (link.startsWith('#') || /^[a-z]+:/i.test(link) || link.startsWith('//')) return whole;
    const resolved = new URL(link, origin + route);
    let pathname = extensions.has(resolved.pathname) ? localizedPath(locale, resolved.pathname) : resolved.pathname;
    if (route === '/products/parfos/' && pathname.startsWith('/products/parfos/screens/') && pathname.endsWith('.webp')) {
      const filename = pathname.split('/').at(-1);
      const imageLocale = ['ru', 'uk'].includes(locale.tag) ? locale.tag : 'en';
      const translatedFilename = filename.replace(/\.webp$/, '-' + imageLocale + '.webp');
      if (parfosScreenAssets.has(translatedFilename)) pathname = pathname.replace(filename, translatedFilename);
    }
    return attr + '="' + escapeHtml(pathname + resolved.search + resolved.hash) + '"';
  });
  if (!notFound) {
    page = page.replace(/<link rel="canonical" href="[^"]+">/, '<link rel="canonical" href="' + absolute + '">');
    page = page.replace(/(<meta property="og:url" content=")[^"]+(">)/, '$1' + absolute + '$2');
  }
  const alternatives = notFound ? '' : languages.map((lang) =>
    '<link rel="alternate" hreflang="' + lang.tag + '" href="' + origin + localizedPath(lang, route) + '">').join('\n') +
    '\n<link rel="alternate" hreflang="x-default" href="' + origin + route + '">\n';
  page = page.replace('</head>', '\n<link rel="stylesheet" href="/language.css">\n' + alternatives + '</head>');
  if (notFound) page = page.replace('</main>', selector(locale, route, true) + '</main>');
  else {
    if (!page.includes('</nav></div></header>')) throw new Error('Missing language selector position: ' + route);
    page = page.replace('</nav></div></header>', '</nav>' + selector(locale, route, false) + '</div></header>');
  }
  return page.replace(/<!--#preserved:(\d+)-->/g, (_, i) => fragments[Number(i)]);
}

await rm(target, { recursive: true, force: true });
await cp(source, target, { recursive: true });
const sitemap = [];
for (const route of [...routes, '/404.html']) {
  const original = await readFile(join(source, htmlFile(route)), 'utf8');
  for (const locale of languages) {
    const path = localizedPath(locale, route);
    const file = join(target, htmlFile(path));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, render(original, route, locale));
    if (routes.includes(route)) sitemap.push(origin + path);
  }
}
await writeFile(join(target, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemap.map((url) => '  <url><loc>' + url + '</loc></url>').join('\n') + '\n</urlset>\n');

// Catch broken navigation and media references in every generated language.
for (const url of sitemap) {
  const route = new URL(url).pathname;
  const output = await readFile(join(target, htmlFile(route)), 'utf8');
  for (const match of output.matchAll(/\b(?:href|src)="(\/[^"#?]*)(?:[^"]*)"/g)) {
    const path = match[1];
    await stat(join(target, path.endsWith('/') ? htmlFile(path) : path.slice(1)));
  }
}
console.log('Built and checked ' + sitemap.length + ' indexable pages in five languages.');
