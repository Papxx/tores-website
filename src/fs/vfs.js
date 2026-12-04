// Virtueller Dateibaum (rein, ohne DOM). Pfade sind Arrays von Segmenten, [] = "~".
// Eine Datei ist ein Objekt mit String-Feldern `de` und `en`; alles andere ist ein Ordner.

export function isFile(node) {
  return !!node && typeof node === 'object' && typeof node.de === 'string' && typeof node.en === 'string';
}

function isDir(node) {
  return !!node && typeof node === 'object' && !isFile(node);
}

function findKey(dir, seg) {
  if (!isDir(dir)) return undefined;
  if (Object.prototype.hasOwnProperty.call(dir, seg)) return seg;
  const low = seg.toLowerCase();
  return Object.keys(dir).find((k) => k.toLowerCase() === low);
}

export function getNode(tree, segs) {
  let node = tree;
  for (const seg of segs) {
    const key = findKey(node, seg);
    if (key === undefined) return undefined;
    node = node[key];
  }
  return node;
}

export function resolve(tree, cwd, input) {
  let s = String(input ?? '').trim();
  let out;
  if (s === '~' || s.startsWith('~/')) { out = []; s = s.slice(1); }
  else if (s.startsWith('/')) out = [];
  else out = [...cwd];
  for (const part of s.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') { out.pop(); continue; }
    const parent = getNode(tree, out);
    const key = findKey(parent, part);
    out.push(key !== undefined ? key : part.toLowerCase());
  }
  return out;
}

export function listDir(tree, segs) {
  const node = getNode(tree, segs);
  if (!isDir(node)) return [];
  const items = Object.keys(node).map((name) => ({ name, dir: !isFile(node[name]) }));
  items.sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name) : a.dir ? -1 : 1));
  return items;
}

export function readFile(tree, segs, lang) {
  const node = getNode(tree, segs);
  return isFile(node) ? node[lang] : null;
}

export function formatPath(segs) {
  return segs.length ? '~/' + segs.join('/') : '~';
}

export function complete(tree, cwd, partial) {
  const idx = partial.lastIndexOf('/');
  const prefix = partial.slice(0, idx + 1); // typed directory part, kept verbatim
  const last = partial.slice(idx + 1).toLowerCase();
  const dirSegs = resolve(tree, cwd, prefix === '' ? '.' : prefix);
  return listDir(tree, dirSegs)
    .filter((e) => e.name.toLowerCase().startsWith(last))
    .map((e) => prefix + e.name + (e.dir ? '/' : ''));
}

export function staticFilePaths(tree) {
  const out = [];
  const walk = (node, segs) => {
    for (const name of Object.keys(node)) {
      const child = node[name];
      if (isFile(child)) out.push(formatPath([...segs, name]));
      else if (isDir(child)) walk(child, [...segs, name]);
    }
  };
  walk(tree, []);
  return out;
}
