import { useTranslation } from 'react-i18next';
import { AppSection } from '@/components/settings/app-section';
import { RangeField, Section, SelectField, SwitchField } from '@/components/settings/fields';
import { ThemeSection } from '@/components/settings/theme-section';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { toast } from '@/components/ui/use-toast';
import { useDevice } from '@/hooks/platform/use-device';
import {
  FONT_FAMILIES,
  NATIVE_MIN_FONT_SIZE,
  SYSTEM_FONT,
  resolveFontFamily,
} from '@/lib/editor/fonts';
import { useEditorStore } from '@/lib/store/editor-settings-store';
import { useViewStore } from '@/lib/store/view-store';
import type { EditorSettings, WhitespaceMode } from '@/lib/types/editor';
import { canSaveWithPicker } from '@/lib/utils/editor/file-handles';
import {
  ENCODING_LABELS,
  FILE_ENCODINGS,
  LINE_ENDINGS,
  LINE_ENDING_LABELS,
} from '@/lib/utils/editor/encoding';

const WHITESPACE_MODES: WhitespaceMode[] = ['none', 'boundary', 'selection', 'trailing', 'all'];
const LANGUAGES = [
  { value: 'ja', label: '日本語' },
  { value: 'en', label: 'English' },
] as const;

const toOptions = <T extends string>(values: readonly T[], getLabel: (value: T) => string) =>
  values.map((value) => ({ value, label: getLabel(value) }));

export const SettingsPanel = () => {
  const { t } = useTranslation();
  const { usesNativeEditor } = useDevice();
  const settings = useEditorStore((state) => state.settings);
  const updateSettings = useEditorStore((state) => state.updateSettings);
  const resetSettings = useEditorStore((state) => state.resetSettings);
  const closePanel = useViewStore((state) => state.closePanel);

  const minFontSize = usesNativeEditor ? NATIVE_MIN_FONT_SIZE : 8;

  const update =
    <K extends keyof EditorSettings>(key: K) =>
    (value: EditorSettings[K]) =>
      updateSettings({ [key]: value });

  const handleReset = () => {
    resetSettings();
    toast({ title: t('settings.resetDone'), duration: 2000 });
  };

  return (
    <Sheet
      title={t('settings.title')}
      onClose={closePanel}
      headerAction={
        <Button variant="ghost" size="sm" onClick={handleReset}>
          {t('settings.reset')}
        </Button>
      }
    >
      <Section title={t('settings.text.title')}>
        <SelectField
          label={t('settings.text.font')}
          value={settings.fontFamily}
          options={[
            { value: SYSTEM_FONT, label: t('settings.text.systemFont') },
            ...FONT_FAMILIES.map((value) => ({ value, label: value })),
          ]}
          onChange={update('fontFamily')}
        />
        <RangeField
          label={t('settings.text.fontSize')}
          value={Math.max(settings.fontSize, minFontSize)}
          min={minFontSize}
          max={32}
          onChange={update('fontSize')}
        />
        <RangeField
          label={t('settings.text.lineHeight')}
          value={settings.lineHeight}
          min={1.2}
          max={2.4}
          step={0.1}
          format={(value) => value.toFixed(1)}
          onChange={update('lineHeight')}
        />
        <RangeField
          label={t('settings.text.tabSize')}
          value={settings.tabSize}
          min={1}
          max={8}
          onChange={update('tabSize')}
        />
        <p
          className="rounded-md bg-muted px-3 py-2"
          style={{
            fontFamily: resolveFontFamily(settings.fontFamily),
            fontSize: settings.fontSize,
            lineHeight: settings.lineHeight,
          }}
        >
          {t('settings.text.sample')}
        </p>
      </Section>

      <Section title={t('settings.view.title')}>
        <SwitchField
          label={t('settings.view.wordWrap')}
          checked={settings.wordWrap}
          onChange={update('wordWrap')}
        />
        {!usesNativeEditor && (
          <>
            <SwitchField
              label={t('settings.view.lineNumbers')}
              checked={settings.showLineNumbers}
              onChange={update('showLineNumbers')}
            />
            <SwitchField
              label={t('settings.view.ruler')}
              checked={settings.showRuler}
              onChange={update('showRuler')}
            />
            <SelectField
              label={t('settings.view.whitespace')}
              value={settings.showWhitespace}
              options={toOptions(WHITESPACE_MODES, (mode) => t(`settings.view.modes.${mode}`))}
              onChange={update('showWhitespace')}
            />
            <SelectField
              label={t('settings.view.fullWidthSpace')}
              value={
                settings.showFullWidthSpace === 'boundary' ? 'all' : settings.showFullWidthSpace
              }
              options={toOptions(
                WHITESPACE_MODES.filter((mode) => mode !== 'boundary'),
                (mode) => t(`settings.view.modes.${mode}`)
              )}
              onChange={update('showFullWidthSpace')}
            />
          </>
        )}
      </Section>

      <ThemeSection />

      <Section title={t('settings.file.title')}>
        {canSaveWithPicker() && (
          <>
            <SwitchField
              label={t('settings.file.autoSave')}
              description={t('settings.file.autoSaveDescription')}
              checked={settings.autoSaveToDisk}
              onChange={update('autoSaveToDisk')}
            />
            <RangeField
              label={t('settings.file.autoSaveInterval')}
              value={settings.autoSaveInterval}
              min={5}
              max={300}
              step={5}
              format={(value) => t('settings.file.seconds', { value })}
              disabled={!settings.autoSaveToDisk}
              onChange={update('autoSaveInterval')}
            />
          </>
        )}
        <SelectField
          label={t('settings.file.encoding')}
          value={settings.defaultEncoding}
          options={toOptions(FILE_ENCODINGS, (value) => ENCODING_LABELS[value])}
          onChange={update('defaultEncoding')}
        />
        <SelectField
          label={t('settings.file.lineEnding')}
          value={settings.defaultLineEnding}
          options={toOptions(LINE_ENDINGS, (value) => LINE_ENDING_LABELS[value])}
          onChange={update('defaultLineEnding')}
        />
      </Section>

      <Section title={t('settings.language.title')}>
        <SelectField
          label={t('settings.language.label')}
          value={settings.language}
          options={LANGUAGES}
          onChange={update('language')}
        />
      </Section>

      <AppSection />
    </Sheet>
  );
};
