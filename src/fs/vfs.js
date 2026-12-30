// Virtueller Dateibaum (rein, ohne DOM). Pfade sind Arrays von Segmenten, [] = "~".
// Eine Datei ist ein Objekt mit String-Feldern `de` und `en`; alles andere ist ein Ordner.

export function isFile(node) {
  return !!node && typeof node === 'object' && typeof node.de === 'string' && typeof node.en === 'string';
}

function isDir(node) {
  return !!node && typeof node === 'object' && !isFile(node);
}

// Passender Eintrag im Ordner, Groß- und Kleinschreibung ist egal
function findKey(dir, seg) {
  if (!isDir(dir)) return undefined;
  if (Object.hasOwn(dir, seg)) return seg;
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
  let out = [...cwd];
  if (s === '~' || s.startsWith('~/')) { out = []; s = s.slice(1); }
  else if (s.startsWith('/')) out = [];
  for (const part of s.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(findKey(getNode(tree, out), part) ?? part.toLowerCase());
  }
  return out;
}

// Ordner zuerst, danach alphabetisch
export function listDir(tree, segs) {
  const node = getNode(tree, segs);
  if (!isDir(node)) return [];
  return Object.keys(node)
    .map((name) => ({ name, dir: !isFile(node[name]) }))
    .sort((a, b) => b.dir - a.dir || a.name.localeCompare(b.name));
}

export function readFile(tree, segs, lang) {
  const node = getNode(tree, segs);
  return isFile(node) ? node[lang] : null;
}

export function formatPath(segs) {
  return ['~', ...segs].join('/');
}

export function complete(tree, cwd, partial) {
  const idx = partial.lastIndexOf('/');
  const prefix = partial.slice(0, idx + 1); // getippter Ordner-Teil, bleibt wie eingegeben
  const last = partial.slice(idx + 1).toLowerCase();
  return listDir(tree, resolve(tree, cwd, prefix))
    .filter((e) => e.name.toLowerCase().startsWith(last))
    .map((e) => prefix + e.name + (e.dir ? '/' : ''));
}

// Alle Dateien des Baums als { name, path, node }
export function listFiles(tree, segs = []) {
  return Object.entries(tree).flatMap(([name, node]) => {
    const path = [...segs, name];
    if (isFile(node)) return [{ name, path: formatPath(path), node }];
    return isDir(node) ? listFiles(node, path) : [];
  });
}

export const staticFilePaths = (tree) => listFiles(tree).map((f) => f.path);
