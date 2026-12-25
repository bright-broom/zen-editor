import type { TextRange } from '@/lib/editor/text-editor';

export interface SearchOptions {
  isRegex: boolean;
  isCaseSensitive: boolean;
  isWholeWord: boolean;
}

export interface SearchMatch extends TextRange {
  groups: string[];
}

export type SearchErrorKey =
  | 'search.errors.tooLong'
  | 'search.errors.invalid'
  | 'search.errors.complex';

type SearchPattern = { regex: RegExp } | { errorKey: SearchErrorKey };

export const MAX_MATCHES = 20000;
const MAX_QUERY_LENGTH = 1000;

const isRepeated = (source: string, index: number): boolean =>
  source[index] === '+' || source[index] === '*' || /^\{\d+,/.test(source.slice(index, index + 8));

const hasNestedQuantifier = (source: string): boolean => {
  const groups: boolean[] = [];
  let isInClass = false;
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (char === '\\') index++;
    else if (isInClass) isInClass = char !== ']';
    else if (char === '[') isInClass = true;
    else if (char === '(') groups.push(false);
    else if (char === ')') {
      const containsQuantifier = groups.pop() ?? false;
      if (containsQuantifier && isRepeated(source, index + 1)) return true;
      if (containsQuantifier && groups.length > 0) groups[groups.length - 1] = true;
    } else if (groups.length > 0 && isRepeated(source, index)) {
      groups[groups.length - 1] = true;
    }
  }
  return false;
};

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createRegExp = (source: string, flags: string): RegExp | null => {
  try {
    return new RegExp(source, flags);
  } catch {
    return null;
  }
};

const addWordBoundaries = (source: string, query: string, isRegex: boolean): string => {
  if (isRegex) return `\\b(?:${source})\\b`;
  const before = /^\w/.test(query) ? '\\b' : '';
  const after = /\w$/.test(query) ? '\\b' : '';
  return `${before}${source}${after}`;
};

export const createSearchPattern = (query: string, options: SearchOptions): SearchPattern => {
  if (query.length > MAX_QUERY_LENGTH) return { errorKey: 'search.errors.tooLong' };
  if (options.isRegex && hasNestedQuantifier(query)) {
    return { errorKey: 'search.errors.complex' };
  }

  const base = options.isRegex ? query : escapeRegExp(query);
  const source = options.isWholeWord ? addWordBoundaries(base, query, options.isRegex) : base;
  const flags = options.isCaseSensitive ? 'gm' : 'gim';
  const regex = createRegExp(source, `${flags}u`) ?? createRegExp(source, flags);
  return regex ? { regex } : { errorKey: 'search.errors.invalid' };
};

export const findMatches = (text: string, regex: RegExp, limit = MAX_MATCHES): SearchMatch[] => {
  const matches: SearchMatch[] = [];
  for (const match of text.matchAll(regex)) {
    matches.push({
      start: match.index,
      end: match.index + match[0].length,
      groups: Array.from(match, (group) => group ?? ''),
    });
    if (matches.length >= limit) break;
  }
  return matches;
};

const ESCAPES: Record<string, string> = { n: '\n', t: '\t', '\\': '\\' };

export const expandReplacement = (template: string, groups: string[], isRegex: boolean): string => {
  if (!isRegex) return template;
  return template.replace(
    /\\([nt\\])|\$(\$|&|\d{1,2})/g,
    (token, escape: string | undefined, reference: string | undefined) => {
      if (escape) return ESCAPES[escape];
      if (reference === '$') return '$';
      if (reference === '&') return groups[0];
      return groups[Number(reference)] ?? token;
    }
  );
};

export const findNearestMatch = (matches: TextRange[], offset: number): number => {
  if (matches.length === 0) return -1;
  const index = matches.findIndex((match) => match.start >= offset);
  return index === -1 ? 0 : index;
};
