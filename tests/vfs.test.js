import { describe, it, expect } from 'vitest';
import { isFile, resolve, getNode, listDir, readFile, formatPath, complete, listFiles, staticFilePaths } from '../src/fs/vfs.js';

const tree = {
  docs: { 'log.txt': { de: 'L-de', en: 'L-en' } },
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
    expect(resolve(tree, [], 'docs')).toEqual(['docs']);
    expect(resolve(tree, ['docs'], '..')).toEqual([]);
    expect(resolve(tree, [], '../../..')).toEqual([]);
    expect(resolve(tree, [], '~/docs/')).toEqual(['docs']);
    expect(resolve(tree, [], 'DOCS/LOG.TXT')).toEqual(['docs', 'log.txt']);
    expect(resolve(tree, ['docs'], '/funfacts.txt')).toEqual(['funfacts.txt']);
    expect(resolve(tree, ['docs'], '~')).toEqual([]);
    expect(resolve(tree, ['docs'], '.')).toEqual(['docs']);
  });
  it('getNode', () => {
    expect(getNode(tree, ['nope'])).toBeUndefined();
    expect(getNode(tree, [])).toBe(tree);
    expect(getNode(tree, ['docs', 'log.txt'])).toEqual({ de: 'L-de', en: 'L-en' });
  });
  it('listDir', () => {
    expect(listDir(tree, [])).toEqual([
      { name: 'docs', dir: true },
      { name: 'projects', dir: true },
      { name: 'funfacts.txt', dir: false },
    ]);
  });
  it('readFile', () => {
    expect(readFile(tree, ['docs', 'log.txt'], 'en')).toBe('L-en');
    expect(readFile(tree, ['docs'], 'en')).toBeNull();
  });
  it('formatPath', () => {
    expect(formatPath([])).toBe('~');
    expect(formatPath(['a', 'b'])).toBe('~/a/b');
  });
  it('complete', () => {
    expect(complete(tree, [], 'do')).toEqual(['docs/']);
    expect(complete(tree, [], 'docs/l')).toEqual(['docs/log.txt']);
    expect(complete(tree, [], '~/do')).toEqual(['~/docs/']);
    expect(complete(tree, [], 'zzz')).toEqual([]);
  });
  it('listFiles', () => {
    expect(listFiles(tree)).toContainEqual({ name: 'log.txt', path: '~/docs/log.txt', node: { de: 'L-de', en: 'L-en' } });
    expect(listFiles({ a: { b: {} } })).toEqual([]);
  });
  it('staticFilePaths', () => {
    expect(staticFilePaths(tree).sort()).toEqual(['~/docs/log.txt', '~/funfacts.txt']);
  });
});
