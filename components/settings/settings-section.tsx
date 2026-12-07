'use client';

interface SettingsSectionProps {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
}

export const SettingsSection = ({ icon: Icon, title, children }: SettingsSectionProps) => {
  return (
    <section className="space-y-3 pb-5 border-b border-border/70 last:border-b-0 last:pb-0">
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.6} />
        <h3 className="text-xs font-semibold text-foreground">{title}</h3>
      </div>
      <div>{children}</div>
    </section>
  );
};
