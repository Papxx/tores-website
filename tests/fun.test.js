import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Die Spielereien hängen an der Shell, die wird hier ersetzt
const { out, registered, events, heard } = vi.hoisted(() => {
  globalThis.matchMedia = () => ({ matches: false });
  return { out: [], registered: {}, events: [], heard: {} };
});
vi.mock('../src/modules/shell.js', () => ({
  print: (html, cls = '') => out.push({ html, cls }),
  registerCommand: (name, fn) => { registered[name] = fn; },
  shellInput: { focus() {} },
}));
vi.mock('../src/modules/drawer.js', () => ({ isDrawerOpen: () => true, openDrawer() {} }));
vi.mock('../src/events.js', () => ({ emit: (name) => events.push(name), on: (name, fn) => { heard[name] = fn; } }));
vi.mock('../src/fun/panic.js', () => ({ startPanic: () => events.push('PANIC') }));

const { isWipe, initFun } = await import('../src/fun/index.js');
const { buildTrain, clip } = await import('../src/fun/train.js');
const { donutFrame } = await import('../src/fun/donut.js');
const { createVim } = await import('../src/fun/vim.js');
const { slide, move, isStuck } = await import('../src/fun/game2048.js');
const { clockLamps, lampField, COLS, ROWS, LAMP } = await import('../src/fun/lamps.js');
const { openStage } = await import('../src/fun/stage.js');

initFun();
beforeEach(() => { out.length = 0; events.length = 0; });

describe('rm und sudo', () => {
  it('erkennt nur das große Löschen', () => {
    for (const line of ['-rf /', '-fr ~', '-r -f *', '-rf /*', '-Rf ~/', '-rf --no-preserve-root /', '-rf .']) expect(isWipe(line.split(' ')), line).toBe(true);
    for (const line of ['/', '-r /', '-rf datei.txt', '-rf /home/x', '']) expect(isWipe(line.split(' ')), line).toBe(false);
  });
  it('startet die Kernel-Panic auch über sudo, sonst wird abgelehnt', async () => {
    registered.rm('datei.txt');
    expect(out[0].cls).toBe('err');
    expect(events).toEqual(['cmd:rm']);
    registered.sudo('rm', '-rf', '/');
    await vi.waitFor(() => expect(events).toContain('PANIC'));
    expect(events).toEqual(['cmd:rm', 'cmd:sudo', 'cmd:rm', 'PANIC']);
  });
  it('macht Sandwiches nur mit sudo', () => {
    registered.make('me', 'a', 'sandwich');
    registered.sudo('make', 'me', 'a', 'sandwich');
    expect(out.map((l) => l.html)).toEqual([expect.stringContaining('selber'), 'Okay.']);
  });
});

describe('Lampenfeld', () => {
  const draw = (...time) => {
    const at = clockLamps(new Date(2026, 0, 1, ...time));
    return Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLS }, (_, x) => (at(x, y) ? '#' : '.')).join(''));
  };
  it('zeigt die Uhrzeit in vier Ziffern mit Doppelpunkt', () => {
    expect(draw(12, 47, 0)).toEqual([
      '........................',
      '........................',
      '...#...##........#.####.',
      '..##..#..#.##...##....#.',
      '...#.....#.##..#.#...#..',
      '...#....#.....#..#...#..',
      '...#...#...##.####..#...',
      '...#..#....##....#..#...',
      '..###.####.......#..#...',
      ...Array(5).fill('........................'),
    ]);
  });
  it('füllt die Sekundenreihe und hat für jede Ziffer ein eigenes Bild', () => {
    expect(draw(0, 0, 30)[11]).toBe('#'.repeat(12) + '.'.repeat(12));
    const last = Array.from({ length: 10 }, (_, m) => draw(0, m, 0).slice(2, 9).map((row) => row.slice(19, 23)).join('\n'));
    expect(new Set(last).size).toBe(10);
  });
  it('zeichnet jede Lampe, die leuchtenden größer', () => {
    const arcs = [];
    const ctx = { clearRect() {}, beginPath() {}, fill() { arcs.push([this.fillStyle, this.r]); }, arc(x, y, r) { this.r = r; } };
    const canvas = { getContext: () => ctx };
    lampField(canvas)((x, y) => (x === 0 && y === 0 ? LAMP.red : ''));
    expect([canvas.width, canvas.height]).toEqual([816, 476]);
    expect(arcs).toHaveLength(COLS * ROWS);
    expect(arcs[0][0]).toBe(LAMP.red);
    expect(arcs[1][0]).toBe(LAMP.off);
    expect(arcs[0][1]).toBeGreaterThan(arcs[1][1]);
  });
});

describe('Bühne', () => {
  // Gerade genug DOM: #stage hat nach dem Öffnen eine Kopfzeile (Status, Taste) und die Fläche
  const element = () => Object.assign(new EventTarget(), { textContent: '', focus() {}, remove() {}, removeAttribute() {}, scrollIntoView() {} });
  let stageEl;
  beforeEach(() => {
    vi.useFakeTimers();
    stageEl = { set innerHTML(html) { this.html = html; this.children = [Object.assign(element(), { children: [element(), element()] }), element()]; }, contains: () => false, scrollIntoView() {} };
    vi.stubGlobal('document', { getElementById: () => stageEl, activeElement: null });
    vi.stubGlobal('requestAnimationFrame', () => {});
  });
  afterEach(() => { heard['drawer:close'](); vi.useRealTimers(); vi.unstubAllGlobals(); });

  const press = (key) => {
    const e = Object.assign(new Event('keydown', { cancelable: true }), { key });
    stageEl.children[1].dispatchEvent(e);
    return e.defaultPrevented;
  };

  it('schließt genau einmal und lässt danach keine Tasten und Takte mehr durch', () => {
    const onClose = vi.fn(), onKey = vi.fn(() => true), tick = vi.fn();
    const stage = openStage({ label: 'x', button: 'Ende', onKey, onClose });
    stage.every(10, tick);
    expect(press('ArrowUp')).toBe(true);
    expect(onKey).toHaveBeenCalledWith('Up');
    expect(press('Tab')).toBe(false);
    vi.advanceTimersByTime(25);
    stageEl.children[0].children[1].dispatchEvent(new Event('click'));
    heard['drawer:close']();
    stage.close();
    vi.advanceTimersByTime(50);
    expect(press('a')).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(tick).toHaveBeenCalledTimes(2);
    expect(stage.isOpen()).toBe(false);
  });
  it('ein neues Spiel beendet das alte, die Schublade beendet das laufende', () => {
    const first = vi.fn(), second = vi.fn();
    openStage({ label: 'a', button: 'x', onKey: () => true, onClose: first });
    openStage({ label: 'b', button: 'x', onKey: () => true, onClose: second, kind: 'div' });
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 0]);
    expect(stageEl.html).toContain('<div class="stage-board"');
    heard['drawer:close']();
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe('sl', () => {
  it('hängt pro Name einen Waggon an, alle Zeilen sind gleich lang', () => {
    const train = buildTrain(['homelab', 'Ein sehr langer Name', 'X']);
    expect(new Set(train.map((row) => row.length)).size).toBe(1);
    expect(train[2]).toContain('Ein sehr langer Name');
    expect(buildTrain([])[0].length).toBeLessThan(train[0].length);
  });
  it('schneidet den Zug an beiden Rändern ab', () => {
    expect(clip(['abcdef'], 2, 5)).toBe('  abc');
    expect(clip(['abcdef'], -4, 5)).toBe('ef');
    expect(clip(['abcdef'], -9, 5)).toBe('');
  });
});

describe('donut', () => {
  it('füllt das Feld genau aus und hat ein Loch', () => {
    const rows = donutFrame(0, 0, 40, 20).split('\n');
    expect(rows).toHaveLength(20);
    expect(rows.every((row) => row.length === 40)).toBe(true);
    const flat = donutFrame(Math.PI / 2, 0, 40, 20).split('\n'); // von vorne gesehen
    expect(flat[10][20]).toBe(' ');
    expect(flat[10].trim().length).toBeGreaterThan(10);
  });
  it('liefert bei jedem Winkel nur gültige Zeichen', () => {
    for (let a = 0; a < 7; a += 0.9) expect(donutFrame(a, a * 1.3)).toMatch(/^[ .,\-~:;=!*#$@\n]+$/);
  });
});

describe('vim', () => {
  const type = (keys) => { const vim = createVim(); keys.forEach((k) => vim.press(k)); return vim.state; };
  const cmd = (text) => [':', ...text, 'Enter'];

  it('lässt sich ohne Änderungen mit :q, sonst nur mit Gewalt oder Speichern beenden', () => {
    expect(type(cmd('q')).quit).toBe(true);
    const edited = ['i', 'h', 'i', 'Escape'];
    expect(type([...edited, ...cmd('q')])).toMatchObject({ quit: false, text: 'hi', message: expect.stringContaining('E37') });
    for (const way of [cmd('q!'), cmd('wq'), cmd('x'), ['Z', 'Z'], [...cmd('w'), ...cmd('q')]]) expect(type([...edited, ...way]).quit).toBe(true);
  });
  it('schreibt im Einfügemodus auch Doppelpunkte und löscht mit Backspace', () => {
    expect(type(['i', ':', 'q', 'Enter', 'x', 'Backspace'])).toMatchObject({ mode: 'insert', text: ':q\n', quit: false });
  });
  it('verlässt die Befehlszeile mit Escape oder Backspace', () => {
    expect(type([':', 'q', 'Escape', 'Enter']).quit).toBe(false);
    expect(type([':', 'Backspace']).mode).toBe('normal');
    expect(type(cmd('quatsch')).message).toContain('E492');
  });
  it('lässt andere Tasten durch', () => {
    expect(createVim().press('F5')).toBe(false);
  });
});

describe('2048', () => {
  it('schiebt und verschmilzt jede Zahl höchstens einmal', () => {
    expect(slide([0, 2, 0, 2])).toEqual({ line: [4, 0, 0, 0], gain: 4 });
    expect(slide([2, 2, 2, 2])).toEqual({ line: [4, 4, 0, 0], gain: 8 });
    expect(slide([4, 2, 2, 0])).toEqual({ line: [4, 4, 0, 0], gain: 4 });
    expect(slide([2, 4, 8, 16])).toEqual({ line: [2, 4, 8, 16], gain: 0 });
  });
  it('bewegt in alle vier Richtungen', () => {
    const grid = [2, 0, 0, 0, 2, 0, 0, 0, ...Array(8).fill(0)];
    expect(move(grid, 'Up').grid[0]).toBe(4);
    expect(move(grid, 'Down').grid[12]).toBe(4);
    expect(move(grid, 'Right').grid.slice(0, 8)).toEqual([0, 0, 0, 2, 0, 0, 0, 2]);
    expect(move(grid, 'Left')).toMatchObject({ grid, moved: false });
  });
  it('erkennt, wann nichts mehr geht', () => {
    const full = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
    expect(isStuck(full)).toBe(true);
    expect(isStuck([2, 2, ...full.slice(2)])).toBe(false);
  });
});
