import { describe, it, expect } from 'vitest';
import CONFIG from '../src/config.js';
import { buildLiveDirs } from '../src/fs/live.js';

const base = (over = {}) => ({
  ghState: { status: 'ok', repos: [] },
  shownRepos: [],
  svcState: [],
  services: [],
  minecraftServers: [],
  mcState: [],
  hardware: CONFIG.hardware,
  socials: CONFIG.socials,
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
    const repo = { name: 'foo', description: 'Bar', language: 'Go', stargazers_count: 2, pushed_at: '2026-01-02T00:00:00Z', html_url: 'https://github.com/x/foo' };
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
  it('Hardware-Dateien aus der Config', () => {
    const d = buildLiveDirs(base());
    expect(Object.keys(d.hardware).sort()).toEqual(['cloud.txt', 'pc.txt', 'zuhause.txt']);
  });
  it('about, socials und services', () => {
    const d = buildLiveDirs(base({ services: [{ name: 'Jelly fin', descDe: 'd', descEn: 'e', url: 'u' }], svcState: [{ status: 'online', ms: 12 }] }));
    expect(d.about['whoami.txt'].de).toContain('Bastler');
    expect(Object.keys(d.socials).length).toBe(CONFIG.socials.length);
    expect(d.services['Jelly-fin.txt'].de).toContain('12 ms');
  });
});
