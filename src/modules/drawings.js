// =================================================================
// SCHNITTZEICHNUNGEN — vereinfachte Geräte mit nummerierten Teilen (reine Texte, ohne DOM)
// Farben stehen in works.css: board = Platine, dark = Gehäuse/Module, metal = Blech, soft = heller Kunststoff
// =================================================================
const fan = (x, y, r) => `<circle class="soft" cx="${x}" cy="${y}" r="${r}"/>${[0, 72, 144, 216, 288]
  .map((a) => `<path class="line" d="M${x} ${y}q${r * 0.5} ${-r * 0.62} ${r * 0.1} ${-r * 0.88}" transform="rotate(${a} ${x} ${y})"/>`).join('')}<circle class="solid" cx="${x}" cy="${y}" r="${r * 0.26}"/>`;
const fins = (xs, y, h) => `<path class="line" d="${xs.map((x) => `M${x} ${y}v${h}`).join('')}"/>`;

// parts: Teil → [x, y] der Nummer und [x, y], wohin der Strich zeigt. inlet: hier kommt die Leitung an.
const DRAWINGS = {
  server: {
    width: 336, top: 0, height: 180, inlet: [48, 72],
    body: `<path d="M4 70H332V180H4Z"/><path class="metal" d="M4 70H332V84H4Z"/><path class="board" d="M16 94H190V170H16Z"/>
      <path d="M40 104H96V158H40Z"/>${fins([46, 54, 62, 70, 78, 86], 104, 54)}
      <path class="dark" d="M112 98h7v68h-7ZM124 98h7v68h-7ZM136 98h7v68h-7ZM148 98h7v68h-7Z"/>
      <path class="soft" d="M168 100h14v20h-14ZM168 128h14v32h-14Z"/><path d="M204 94h58v76h-58Z"/>
      <path class="soft" d="M270 94h52v34h-52ZM270 134h52v36h-52Z"/><circle cx="291" cy="111" r="11"/><circle cx="291" cy="152" r="11"/>${fan(233, 132, 24)}`,
    parts: { cpu: [68, 30, 68, 122], ram: [133, 30, 133, 110], storage: [291, 30, 291, 104] },
  },
  mini: {
    width: 144, top: 0, height: 150, inlet: [48, 56],
    body: `<path d="M4 54H140V150H4Z"/><path class="board" d="M14 64H130V142H14Z"/><path d="M22 72H60V108H22Z"/>${fins([29, 36, 43, 50], 72, 36)}
      <path class="dark" d="M72 72h7v50h-7ZM84 72h7v50h-7Z"/><path class="soft" d="M100 70h22v34h-22Z"/><path class="dark" d="M22 118h40v12H22Z"/>`,
    parts: { cpu: [14, 20, 36, 90], ram: [82, 20, 82, 84], storage: [119, 20, 112, 84] },
    // Platte am Kabel, wird nur bei Bedarf danebengestellt
    external: {
      width: 336,
      body: '<path class="line cable" d="M140 132H176q14 0 14-12v-4q0-12 14-12h12"/><path class="metal" d="M216 78h80v72h-80Z"/><path d="M224 86h64v56h-64Z"/>',
      part: [256, 44, 256, 110],
    },
  },
  tower: {
    width: 336, top: -16, height: 304, inlet: [240, 34],
    body: `<path d="M50 16H296V276H50Z"/><path class="solid" d="M58 276h28v12H58ZM260 276h28v12h-28Z"/><path class="soft" d="M58 24H288V222H58Z"/><path class="board" d="M66 32H222V216H66Z"/>
      <path class="metal" d="M50 226H296V276H50Z"/>${fan(120, 80, 33)}<path class="dark" d="M168 40h7v84h-7ZM182 40h7v84h-7Z"/>
      <path class="dark" d="M58 138H262V188H58Z"/>${fan(108, 163, 20)}${fan(160, 163, 20)}${fan(212, 163, 20)}
      ${fan(262, 62, 24)}${fan(262, 112, 24)}<path d="M74 238h76v26H74Z"/><path d="M200 196h14v14h-14Z"/>`,
    parts: { cpu: [20, 80, 98, 80], gpu: [20, 163, 66, 163], ram: [179, -3, 179, 48], board: [320, 204, 207, 204], storage: [20, 251, 82, 251] },
  },
};

const callout = (n, [x, y, toX, toY]) => `<g class="callout"><path d="M${x} ${y}L${toX} ${toY}"/><circle cx="${toX}" cy="${toY}" r="2.5"/><circle cx="${x}" cy="${y}" r="11"/><text x="${x}" y="${y + 5}">${n}</text></g>`;

const valueOf = (specs, label) => specs.find((s) => s.label.toLowerCase() === label)?.value ?? '';

// Welche Zeichnung passt: "kind" aus der Config, sonst nach dem Betriebssystem
export function kindOf({ kind, specs = [] }) {
  if (Object.hasOwn(DRAWINGS, kind ?? '')) return kind;
  const os = valueOf(specs, 'os');
  return /windows/i.test(os) ? 'tower' : /proxmox/i.test(os) ? 'mini' : 'server';
}

const ROLES = { cpu: 'cpu', gpu: 'gpu', ram: 'ram', storage: 'storage', speicher: 'storage', board: 'board', mainboard: 'board', extern: 'external', external: 'external' };
const ON_CPU = /\bigpu\b|intel (u?hd|iris)/i; // Grafik, die im Prozessor sitzt

// Nummern in der Reihenfolge der Angaben: { numbers: Nummer oder null pro Angabe, callouts: [[Nummer, Teil], ...] }
export function numberParts(specs, kind) {
  const { parts, external } = DRAWINGS[kind];
  const roles = specs.map(({ label, value }) => {
    const role = ROLES[label.toLowerCase()];
    return role === 'gpu' && (!parts.gpu || ON_CPU.test(value)) ? 'cpu' : role;
  });
  const ownExternal = roles.includes('external');
  const byRole = {};
  const callouts = [];
  for (const role of roles) {
    if (byRole[role] || !(parts[role] || (role === 'external' && external))) continue;
    byRole[role] = callouts.length + 1;
    callouts.push([byRole[role], role]);
  }
  // Eine USB-Platte, die nur beim Speicher steht, bekommt dessen Nummer
  if (external && !ownExternal && byRole.storage && /usb|extern/i.test(valueOf(specs, 'storage'))) callouts.push([byRole.storage, 'external']);
  return { numbers: roles.map((role) => byRole[role] ?? null), callouts };
}

export function drawing(kind, callouts) {
  const { width, top, height, inlet, body, parts, external } = DRAWINGS[kind];
  const wide = callouts.some(([, part]) => part === 'external');
  const w = wide ? external.width : width;
  const marks = callouts.map(([n, part]) => callout(n, part === 'external' ? external.part : parts[part])).join('');
  return `<svg width="${w}" height="${height}" viewBox="0 ${top} ${w} ${height}" data-inlet="${inlet}" aria-hidden="true">${body}${wide ? external.body : ''}${marks}</svg>`;
}
