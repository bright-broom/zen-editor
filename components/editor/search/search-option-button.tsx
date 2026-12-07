'use client';

import { memo } from 'react';
import { cn } from '@/lib/utils';

interface SearchOptionButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
  shortcut?: string;
}

export const SearchOptionButton = memo(
  ({ active, onClick, icon: Icon, label, shortcut }: SearchOptionButtonProps) => (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}${shortcut ? ` (${shortcut})` : ''}`}
      aria-pressed={active}
      className={cn(
        'h-6 w-6 rounded-sm flex items-center justify-center transition-colors',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
        active
          ? 'bg-accent text-foreground'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
    </button>
  )
);
SearchOptionButton.displayName = 'SearchOptionButton';
