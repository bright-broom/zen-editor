# Zen Editor - GitHub Copilot

See [docs/ai/README.md](../docs/ai/README.md) for full guide.

## Required Reading

- docs/developments/project-structure-guide.md
- docs/architecture/README.md
- docs/i18n/README.md

## Rules

- i18n for all UI text
- Translations in both ja.ts and en.ts
- Zustand selectors only
- Absolute imports (@/)
- Arrow functions
- No unnecessary comments

## Validation

npm run build && npm run lint
