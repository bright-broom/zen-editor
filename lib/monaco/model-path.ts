export const MODEL_AUTHORITY = 'zen-files';

export const getModelPath = (fileId: string): string => `inmemory://${MODEL_AUTHORITY}/${fileId}`;
