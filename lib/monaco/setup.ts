import * as monaco from 'monaco-editor/editor.js';
import 'monaco-editor/languages/definitions/register.all.js';
import 'monaco-editor/languages/features/json/register.js';
// oxlint-disable-next-line import/default
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';
// oxlint-disable-next-line import/default
import JsonWorker from 'monaco-editor/languages/features/json/json.worker.js?worker';
import { defineThemes } from '@/lib/monaco/themes';
import { disposeClosedModels } from '@/lib/monaco/models';
import { useFileStore } from '@/lib/store/file-store';

const MODEL_DISPOSE_DELAY_MS = 1000;

self.MonacoEnvironment = {
  getWorker: (_workerId: string, label: string) =>
    label === 'json' ? new JsonWorker() : new EditorWorker(),
};

defineThemes(monaco);

const { CtrlCmd, Shift, Alt } = monaco.KeyMod;
const { KeyF, KeyG, KeyH, KeyP, KeyD, F1, F3 } = monaco.KeyCode;

monaco.editor.addKeybindingRules(
  [
    CtrlCmd | KeyF,
    CtrlCmd | Alt | KeyF,
    CtrlCmd | KeyH,
    CtrlCmd | KeyG,
    Shift | F3,
    Alt | KeyP,
    Alt | KeyD,
    F1,
    F3,
  ].map((keybinding) => ({ keybinding, command: null }))
);

useFileStore.subscribe((state, previous) => {
  if (state.files.length >= previous.files.length) return;
  setTimeout(() => disposeClosedModels(monaco), MODEL_DISPOSE_DELAY_MS);
});

export { monaco };
