import { describe, it, expect } from 'vitest';
import { isFile, resolve, getNode, listDir, readFile, formatPath, complete, staticFilePaths } from '../src/fs/vfs.js';

const tree = {
  unterlagen: { 'log.txt': { de: 'L-de', en: 'L-en' } },
  'funfacts.txt': { de: 'F', en: 'F-en' },
  projects: {},
};

describe('vfs', () => {
  it('isFile', () => {
    expect(isFile({ de: 'a', en: 'b' })).toBe(true);
    expect(isFile({})).toBe(false);
    expect(isFile(undefined)).toBe(false);
  });
  it('resolve', () => {
    expect(resolve(tree, [], 'unterlagen')).toEqual(['unterlagen']);
    expect(resolve(tree, ['unterlagen'], '..')).toEqual([]);
    expect(resolve(tree, [], '../../..')).toEqual([]);
    expect(resolve(tree, [], '~/unterlagen/')).toEqual(['unterlagen']);
    expect(resolve(tree, [], 'UNTERLAGEN/LOG.TXT')).toEqual(['unterlagen', 'log.txt']);
    expect(resolve(tree, ['unterlagen'], '/funfacts.txt')).toEqual(['funfacts.txt']);
    expect(resolve(tree, ['unterlagen'], '~')).toEqual([]);
    expect(resolve(tree, ['unterlagen'], '.')).toEqual(['unterlagen']);
  });
  it('getNode', () => {
    expect(getNode(tree, ['nope'])).toBeUndefined();
    expect(getNode(tree, [])).toBe(tree);
    expect(getNode(tree, ['unterlagen', 'log.txt'])).toEqual({ de: 'L-de', en: 'L-en' });
  });
  it('listDir', () => {
    expect(listDir(tree, [])).toEqual([
      { name: 'projects', dir: true },
      { name: 'unterlagen', dir: true },
      { name: 'funfacts.txt', dir: false },
    ]);
  });
  it('readFile', () => {
    expect(readFile(tree, ['unterlagen', 'log.txt'], 'en')).toBe('L-en');
    expect(readFile(tree, ['unterlagen'], 'en')).toBeNull();
  });
  it('formatPath', () => {
    expect(formatPath([])).toBe('~');
    expect(formatPath(['a', 'b'])).toBe('~/a/b');
  });
  it('complete', () => {
    expect(complete(tree, [], 'unt')).toEqual(['unterlagen/']);
    expect(complete(tree, [], 'unterlagen/l')).toEqual(['unterlagen/log.txt']);
    expect(complete(tree, [], '~/unt')).toEqual(['~/unterlagen/']);
    expect(complete(tree, [], 'zzz')).toEqual([]);
  });
  it('staticFilePaths', () => {
    expect(staticFilePaths(tree).sort()).toEqual(['~/funfacts.txt', '~/unterlagen/log.txt']);
  });
});
