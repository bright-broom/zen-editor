import { forwardRef, type ButtonHTMLAttributes, type ElementType } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn, formatShortcut } from '@/lib/utils';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ElementType;
  label: string;
  shortcut?: string;
  size?: 'xs' | 'sm' | 'md' | 'touch';
  isActive?: boolean;
}

const SIZES = {
  xs: 'h-6 w-6 [&>svg]:h-3.5 [&>svg]:w-3.5',
  sm: 'h-7 w-7 [&>svg]:h-4 [&>svg]:w-4',
  md: 'h-8 w-8 [&>svg]:h-4 [&>svg]:w-4',
  touch: 'h-11 w-11 [&>svg]:h-5 [&>svg]:w-5',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon: Icon, label, shortcut, size = 'md', isActive, className, ...props }, ref) => {
    const button = (
      <button
        ref={ref}
        type="button"
        aria-label={label}
        aria-pressed={isActive}
        className={cn(
          'hover-tint inline-flex shrink-0 items-center justify-center rounded-md text-foreground/75 hover:text-foreground disabled:pointer-events-none disabled:opacity-35',
          SIZES[size],
          isActive && 'bg-accent text-primary hover:text-primary',
          className
        )}
        {...props}
      >
        <Icon strokeWidth={1.75} aria-hidden="true" />
      </button>
    );
    if (size === 'touch') return button;
    return (
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent>
          {label}
          {shortcut && (
            <kbd className="font-sans text-muted-foreground">{formatShortcut(shortcut)}</kbd>
          )}
        </TooltipContent>
      </Tooltip>
    );
  }
);
IconButton.displayName = 'IconButton';
