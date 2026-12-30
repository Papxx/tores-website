import { describe, it, expect } from 'vitest';
import { buildLiveDirs } from '../src/fs/live.js';

const hardware = [
  { title: 'pc', specs: [{ label: 'CPU', value: '8 Kerne' }, { label: 'RAM', value: '32GB' }] },
  { title: 'server', specs: [{ label: 'OS', value: 'Debian' }] },
];
const socials = [{ platform: 'Github', handle: '@max', url: 'https://github.com/max' }];

const base = (over = {}) => ({
  user: 'max',
  ghState: { status: 'ok', repos: [] },
  shownRepos: [],
  svcState: [],
  services: [],
  minecraftServers: [],
  mcState: [],
  hardware,
  socials,
  tagline: { de: 'Bastler', en: 'Tinkerer' },
  ...over,
});

describe('buildLiveDirs', () => {
  it('zeigt beim Laden eine README', () => {
    const d = buildLiveDirs(base({ ghState: { status: 'loading', repos: [] } }));
    expect(Object.keys(d.projects)).toEqual(['README.txt']);
    expect(d.projects['README.txt'].de).toContain('lade');
  });
  it('zeigt bei Fehler eine README', () => {
    const d = buildLiveDirs(base({ ghState: { status: 'error', repos: [] } }));
    expect(Object.keys(d.projects)).toEqual(['README.txt']);
    expect(d.projects['README.txt'].de).toContain('nicht erreichbar');
  });
  it('Repos werden zu Dateien', () => {
    const repo = { name: 'foo', description: 'Bar', language: 'Go', stargazers_count: 2, pushed_at: '2026-01-02T12:00:00Z', html_url: 'https://github.com/x/foo' };
    const d = buildLiveDirs(base({ shownRepos: [repo] }));
    expect(Object.keys(d.projects)).toEqual(['foo.txt']);
    expect(d.projects['foo.txt'].en).toContain('2026-01-02');
  });
  it('Minecraft-Datei mit Status und Spielern', () => {
    const d = buildLiveDirs(base({
      minecraftServers: [{ name: 'SMP', host: 'h', port: 1, stats: null }],
      mcState: [{ status: 'online', data: { players: { online: 3, max: 20 } } }],
    }));
    expect(d.minecraft['SMP.txt'].de).toContain('online');
    expect(d.minecraft['SMP.txt'].de).toContain('3/20');
    expect(d.minecraft['SMP.txt'].en).toContain('h:1');
  });
  it('CPU und RAM nur, wenn der Proxy sie liefert', () => {
    const server = { name: 'SMP', host: 'h', port: 1 };
    const text = (stats) => buildLiveDirs(base({ minecraftServers: [{ ...server, stats }] })).minecraft['SMP.txt'].de;
    expect(text({ cpu: 12.4, ramMB: 2048, ramMaxMB: 4096 })).toMatch(/CPU: +12 %\nRAM: +2048 \/ 4096 MB/);
    expect(text({ ramMB: 2048 })).toMatch(/RAM: +2048 MB/);
    expect(text(null)).not.toMatch(/CPU|RAM/);
  });
  it('Hardware-Dateien mit Kopfzeile', () => {
    const d = buildLiveDirs(base());
    expect(Object.keys(d.hardware)).toEqual(['pc.txt', 'server.txt']);
    expect(d.hardware['pc.txt'].de).toBe('max@pc\nCPU: 8 Kerne\nRAM: 32GB');
  });
  it('about, socials und services', () => {
    const d = buildLiveDirs(base({ services: [{ name: 'Jelly fin', descDe: 'd', descEn: 'e', url: 'u' }], svcState: [{ status: 'online', ms: 12 }] }));
    expect(d.about['whoami.txt']).toEqual({ de: 'max\nBastler', en: 'max\nTinkerer' });
    expect(Object.keys(d.socials)).toEqual(['Github.txt']);
    expect(d.services['Jelly-fin.txt'].de).toContain('12 ms');
  });
});
