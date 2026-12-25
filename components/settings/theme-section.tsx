import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Section, SelectField } from '@/components/settings/fields';
import { useTheme } from '@/components/providers/theme-provider';
import { DARK_THEMES, LIGHT_THEMES, getThemeById, type EditorTheme } from '@/lib/themes';
import { cn } from '@/lib/utils';

const BASE_THEMES = ['system', 'light', 'dark'] as const;

interface ThemeCardProps {
  theme: EditorTheme;
  isActive: boolean;
  onSelect: () => void;
}

const ThemeCard = ({ theme, isActive, onSelect }: ThemeCardProps) => {
  const { i18n } = useTranslation();
  const name = i18n.language === 'ja' ? theme.nameJa : theme.name;
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onSelect}
      style={{ backgroundColor: theme.preview.bg, color: theme.preview.text }}
      className={cn(
        'flex h-14 items-end justify-between gap-1 rounded-md border px-2.5 py-1.5 text-left text-xs',
        isActive && 'ring-2 ring-ring ring-offset-2 ring-offset-popover'
      )}
    >
      <span className="line-clamp-2">{name}</span>
      {isActive ? (
        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <span
          aria-hidden="true"
          className="mb-0.5 h-3 w-1 shrink-0 rounded-full"
          style={{ backgroundColor: theme.preview.accent }}
        />
      )}
    </button>
  );
};

export const ThemeSection = () => {
  const { t } = useTranslation();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const groups = [
    { key: 'lightThemes', themes: LIGHT_THEMES },
    { key: 'darkThemes', themes: DARK_THEMES },
  ];

  return (
    <Section title={t('settings.theme.title')}>
      <SelectField
        label={t('settings.theme.base')}
        value={getThemeById(theme) ? resolvedTheme : theme}
        options={BASE_THEMES.map((value) => ({ value, label: t(`settings.theme.${value}`) }))}
        onChange={setTheme}
      />
      {groups.map(({ key, themes }) => (
        <div key={key} className="pt-2">
          <p className="mb-2 text-xs text-muted-foreground">{t(`settings.theme.${key}`)}</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {themes.map((item) => (
              <ThemeCard
                key={item.id}
                theme={item}
                isActive={item.id === theme}
                onSelect={() => setTheme(item.id === theme ? item.type : item.id)}
              />
            ))}
          </div>
        </div>
      ))}
    </Section>
  );
};
