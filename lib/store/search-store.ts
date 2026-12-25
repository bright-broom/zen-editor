import { create } from 'zustand';
import type { SearchErrorKey, SearchMatch, SearchOptions } from '@/lib/editor/search';

interface SearchStore extends SearchOptions {
  isOpen: boolean;
  isReplaceOpen: boolean;
  focusRequest: number;
  query: string;
  replacement: string;
  matches: SearchMatch[];
  currentIndex: number;
  errorKey: SearchErrorKey | null;
  open: (options?: { query?: string; replace?: boolean }) => void;
  close: () => void;
  update: (
    state: Partial<Pick<SearchStore, 'query' | 'replacement' | 'isReplaceOpen'> & SearchOptions>
  ) => void;
  setResults: (
    results: Pick<SearchStore, 'matches' | 'currentIndex'> & { errorKey?: SearchErrorKey | null }
  ) => void;
}

export const useSearchStore = create<SearchStore>((set) => ({
  isOpen: false,
  isReplaceOpen: false,
  focusRequest: 0,
  query: '',
  replacement: '',
  isRegex: false,
  isCaseSensitive: false,
  isWholeWord: false,
  matches: [],
  currentIndex: -1,
  errorKey: null,

  open: ({ query, replace } = {}) =>
    set((state) => ({
      isOpen: true,
      isReplaceOpen: replace ?? state.isReplaceOpen,
      focusRequest: state.focusRequest + 1,
      query: query || state.query,
    })),

  close: () => set({ isOpen: false, matches: [], currentIndex: -1, errorKey: null }),

  update: (state) => set(state),

  setResults: ({ matches, currentIndex, errorKey = null }) =>
    set({ matches, currentIndex, errorKey }),
}));
