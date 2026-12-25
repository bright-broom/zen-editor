import { useId, type ReactNode } from 'react';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-b px-4 py-5 last:border-b-0">
    <h3 className="mb-3 text-sm font-bold">{title}</h3>
    <div className="space-y-1">{children}</div>
  </section>
);

interface SwitchFieldProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const SwitchField = ({ label, description, checked, onChange }: SwitchFieldProps) => {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center gap-4">
      <label htmlFor={id} className="flex-1 cursor-pointer py-1.5 text-sm">
        {label}
        {description && (
          <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
        )}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
};

interface SelectFieldProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}

export const SelectField = <T extends string>({
  label,
  value,
  options,
  onChange,
}: SelectFieldProps<T>) => {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center gap-4">
      <label htmlFor={id} className="flex-1 text-sm">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-9 w-48 rounded-md border border-input bg-background px-2 text-sm"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export const RangeField = ({
  label,
  value,
  min,
  max,
  step = 1,
  format = String,
  disabled = false,
  onChange,
}: RangeFieldProps) => {
  const id = useId();
  return (
    <div className={cn('flex min-h-11 items-center gap-4', disabled && 'opacity-45')}>
      <label htmlFor={id} className="flex-1 text-sm">
        {label}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-32 accent-primary"
      />
      <output htmlFor={id} className="w-12 text-right text-sm tabular-nums">
        {format(value)}
      </output>
    </div>
  );
};
