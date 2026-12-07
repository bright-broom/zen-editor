type EnvConfig = {
  NODE_ENV: 'development' | 'production' | 'test';
  SITE_URL?: string;
  GA_ID?: string;
};

const readMetaEnv = (key: string): string | undefined => {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return metaEnv?.[key];
};

const readProcessEnv = (key: string): string | undefined => {
  if (typeof process === 'undefined' || !process.env) return undefined;
  return process.env[key];
};

const getEnvVar = (viteKey: string, legacyKey?: string): string | undefined => {
  return (
    readMetaEnv(viteKey) ??
    readProcessEnv(viteKey) ??
    (legacyKey ? readProcessEnv(legacyKey) : undefined)
  );
};

const validateNodeEnv = (value: string | undefined): EnvConfig['NODE_ENV'] => {
  const validEnvs = ['development', 'production', 'test'] as const;
  if (!value || !validEnvs.includes(value as EnvConfig['NODE_ENV'])) {
    return 'development';
  }
  return value as EnvConfig['NODE_ENV'];
};

const validateUrl = (value: string | undefined, envName?: string): string | undefined => {
  if (!value) return undefined;
  try {
    new URL(value);
    return value;
  } catch {
    console.warn(`Invalid URL format for environment variable: ${envName ?? 'unknown'}`);
    return undefined;
  }
};

export const env: EnvConfig = {
  NODE_ENV: validateNodeEnv(readMetaEnv('MODE') ?? readProcessEnv('NODE_ENV')),
  SITE_URL: validateUrl(getEnvVar('VITE_SITE_URL', 'NEXT_PUBLIC_SITE_URL'), 'VITE_SITE_URL'),
  GA_ID: getEnvVar('VITE_GA_ID', 'NEXT_PUBLIC_GA_ID'),
};

export const isDevelopment = env.NODE_ENV === 'development';
export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
