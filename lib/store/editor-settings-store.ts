import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_EDITOR_SETTINGS, type EditorSettings } from '@/lib/types/editor';
import { createSafeStorage } from '@/lib/store/storage';

interface EditorSettingsState {
  settings: EditorSettings;
  updateSettings: (settings: Partial<EditorSettings>) => void;
  resetSettings: () => void;
}

export const useEditorStore = create<EditorSettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_EDITOR_SETTINGS,
      updateSettings: (settings) =>
        set((state) => ({ settings: { ...state.settings, ...settings } })),
      resetSettings: () =>
        set((state) => ({
          settings: { ...DEFAULT_EDITOR_SETTINGS, language: state.settings.language },
        })),
    }),
    {
      name: 'zen-editor-settings',
      storage: createSafeStorage(),
      merge: (persisted, current) => ({
        ...current,
        settings: {
          ...current.settings,
          ...(persisted as Partial<EditorSettingsState> | undefined)?.settings,
        },
      }),
    }
  )
);
