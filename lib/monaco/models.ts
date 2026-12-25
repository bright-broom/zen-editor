import type { editor } from 'monaco-editor';
import { getLanguage } from '@/lib/editor/language';
import { useFileStore, type FileData } from '@/lib/store/file-store';

type Monaco = typeof import('monaco-editor/editor.js');

const MODEL_AUTHORITY = 'zen-files';

export const getFileModel = (monaco: Monaco, file: FileData): editor.ITextModel => {
  const uri = monaco.Uri.from({
    scheme: 'inmemory',
    authority: MODEL_AUTHORITY,
    path: `/${file.id}`,
  });
  const existing = monaco.editor.getModel(uri);
  if (!existing) {
    const model = monaco.editor.createModel(file.content, getLanguage(file.name), uri);
    model.setEOL(monaco.editor.EndOfLineSequence.LF);
    return model;
  }
  if (existing.getValue() !== file.content) existing.setValue(file.content);
  return existing;
};

export const getModelFileId = (model: editor.ITextModel): string => model.uri.path.slice(1);

export const disposeClosedModels = (monaco: Monaco): void => {
  const openIds = new Set(useFileStore.getState().files.map((file) => file.id));
  for (const model of monaco.editor.getModels()) {
    if (model.uri.authority !== MODEL_AUTHORITY || model.isAttachedToEditor()) continue;
    if (!openIds.has(getModelFileId(model))) model.dispose();
  }
};
