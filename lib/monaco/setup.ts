import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/editor.js';
import 'monaco-editor/languages/definitions/register.all.js';
import 'monaco-editor/languages/features/json/register.js';
// oxlint-disable-next-line import/default
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';
// oxlint-disable-next-line import/default
import JsonWorker from 'monaco-editor/languages/features/json/json.worker.js?worker';
import { useFileStore } from '@/lib/store/file-store';
import { MODEL_AUTHORITY } from './model-path';

self.MonacoEnvironment = {
  getWorker: (_workerId: string, label: string) =>
    label === 'json' ? new JsonWorker() : new EditorWorker(),
};

loader.config({ monaco: monaco as unknown as typeof import('monaco-editor') });

useFileStore.subscribe((state, previous) => {
  if (state.files.length >= previous.files.length) return;
  const openIds = new Set(state.files.map((file) => file.id));
  setTimeout(() => {
    for (const model of monaco.editor.getModels()) {
      if (model.uri.authority !== MODEL_AUTHORITY || model.isAttachedToEditor()) continue;
      const fileId = model.uri.path.slice(1);
      if (fileId !== 'empty' && !openIds.has(fileId)) model.dispose();
    }
  }, 0);
});
