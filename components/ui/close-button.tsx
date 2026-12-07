'use client';

import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface CloseButtonProps {
  onClick: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'subtle' | 'ghost';
  'aria-label'?: string;
}

export function CloseButton({
  onClick,
  className,
  size = 'md',
  variant = 'default',
  'aria-label': ariaLabel,
}: CloseButtonProps) {
  const { t } = useTranslation();
  const sizeClasses = {
    sm: 'h-6 w-6',
    md: 'h-7 w-7',
    lg: 'h-8 w-8',
  };

  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-3.5 w-3.5',
    lg: 'h-4 w-4',
  };

  const variantClasses = {
    default: 'hover:bg-accent hover:text-foreground',
    subtle: 'hover:bg-accent hover:text-foreground',
    ghost: 'opacity-65 hover:opacity-100 hover:bg-accent',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? t('common.close')}
      className={cn(
        'inline-flex items-center justify-center rounded',
        'text-muted-foreground transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
        sizeClasses[size],
        variantClasses[variant],
        className
      )}
    >
      <X className={cn(iconSizes[size], 'stroke-[1.75]')} />
    </button>
  );
}
