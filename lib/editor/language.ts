const LANGUAGES: Record<string, string[]> = {
  javascript: ['js', 'mjs', 'cjs', 'jsx'],
  typescript: ['ts', 'mts', 'cts', 'tsx'],
  html: ['html', 'htm', 'vue', 'svelte'],
  css: ['css'],
  scss: ['scss'],
  less: ['less'],
  json: ['json', 'jsonc'],
  markdown: ['md', 'markdown'],
  mdx: ['mdx'],
  python: ['py', 'pyw'],
  ruby: ['rb'],
  java: ['java'],
  c: ['c', 'h'],
  cpp: ['cpp', 'cc', 'hpp'],
  csharp: ['cs'],
  php: ['php'],
  go: ['go'],
  rust: ['rs'],
  sql: ['sql'],
  xml: ['xml', 'svg', 'xaml', 'csproj'],
  yaml: ['yaml', 'yml'],
  ini: ['ini', 'toml', 'conf', 'cfg', 'properties'],
  shell: ['sh', 'bash', 'zsh'],
  powershell: ['ps1', 'psm1'],
  bat: ['bat', 'cmd'],
  kotlin: ['kt'],
  swift: ['swift'],
  lua: ['lua'],
  r: ['r'],
  dart: ['dart'],
  perl: ['pl'],
  vb: ['vb'],
  graphql: ['graphql'],
};

const LANGUAGE_BY_EXTENSION = new Map(
  Object.entries(LANGUAGES).flatMap(([language, extensions]) =>
    extensions.map((extension) => [extension, language] as const)
  )
);

export const getLanguage = (fileName: string | undefined): string =>
  LANGUAGE_BY_EXTENSION.get(fileName?.split('.').pop()?.toLowerCase() ?? '') ?? 'plaintext';
