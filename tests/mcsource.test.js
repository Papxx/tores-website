import { describe, it, expect, vi } from 'vitest';
import { parseProxyResponse, loadServerList } from '../src/modules/mcsource.js';

const FALLBACK = [
  { name: 'A', host: 'a.x', port: 1 },
  { name: 'B', host: 'b.x', port: 2 },
];
const FALLBACK_OUT = FALLBACK.map(s => ({ ...s, stats: null }));

describe('parseProxyResponse', () => {
  it('parses a full entry', () => {
    const r = parseProxyResponse({ servers: [{ name: 'SMP', address: 'smp.x:25571', running: true, players: 3, maxPlayers: 20, cpu: 12, ramMB: 2150, ramMaxMB: 6144, tps: 19.8 }] });
    expect(r).toEqual([{ name: 'SMP', host: 'smp.x', port: 25571, stats: { players: 3, maxPlayers: 20, cpu: 12, ramMB: 2150, ramMaxMB: 6144, tps: 19.8 } }]);
  });
  it('defaults the port and keeps null stats', () => {
    const r = parseProxyResponse({ servers: [{ name: 'S', address: 'h.x', players: null, maxPlayers: null, cpu: null, ramMB: null, ramMaxMB: null, tps: null }] });
    expect(r[0].port).toBe(25565);
    expect(r[0].stats).toEqual({ players: null, maxPlayers: null, cpu: null, ramMB: null, ramMaxMB: null, tps: null });
  });
  it('treats a missing or non-numeric tps as null', () => {
    expect(parseProxyResponse({ servers: [{ name: 'S', address: 'h.x' }] })[0].stats.tps).toBeNull();
    expect(parseProxyResponse({ servers: [{ name: 'S', address: 'h.x', tps: '20' }] })[0].stats.tps).toBeNull();
  });
  it('drops entries without name or address', () => {
    expect(parseProxyResponse({ servers: [{ address: 'a:1' }, { name: 'x' }, { name: 'ok', address: 'a:1' }] }).map(s => s.name)).toEqual(['ok']);
  });
  it('returns null for invalid input', () => {
    expect(parseProxyResponse('x')).toBeNull();
    expect(parseProxyResponse({})).toBeNull();
    expect(parseProxyResponse(null)).toBeNull();
  });
});

describe('loadServerList', () => {
  it('falls back on network error', async () => {
    const r = await loadServerList({ url: 'u', fallback: FALLBACK, fetchImpl: () => Promise.reject(new Error('x')) });
    expect(r).toEqual({ source: 'config', servers: FALLBACK_OUT });
  });
  it('falls back on non-ok', async () => {
    const r = await loadServerList({ url: 'u', fallback: FALLBACK, fetchImpl: async () => ({ ok: false }) });
    expect(r.source).toBe('config');
  });
  it('falls back on unparsable body', async () => {
    const r = await loadServerList({ url: 'u', fallback: FALLBACK, fetchImpl: async () => ({ ok: true, json: async () => ({}) }) });
    expect(r.source).toBe('config');
  });
  it('does not fetch with empty url', async () => {
    const f = vi.fn();
    const r = await loadServerList({ url: '', fallback: FALLBACK, fetchImpl: f });
    expect(r).toEqual({ source: 'config', servers: FALLBACK_OUT });
    expect(f).not.toHaveBeenCalled();
  });
  it('treats an empty list as amp', async () => {
    const r = await loadServerList({ url: 'u', fallback: FALLBACK, fetchImpl: async () => ({ ok: true, json: async () => ({ servers: [] }) }) });
    expect(r).toEqual({ source: 'amp', servers: [] });
  });
  it('falls back on timeout', async () => {
    const r = await loadServerList({ url: 'u', fallback: FALLBACK, timeoutMs: 20, fetchImpl: () => new Promise(() => {}) });
    expect(r.source).toBe('config');
  });
});
