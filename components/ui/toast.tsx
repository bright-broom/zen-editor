import type { ComponentPropsWithoutRef, ReactElement } from 'react';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { cn } from '@/lib/utils';

export type ToastActionElement = ReactElement<typeof ToastAction>;

export const ToastAction = ({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof ToastPrimitive.Action>) => (
  <ToastPrimitive.Action
    className={cn(
      'hover-tint h-9 shrink-0 rounded-md border border-current/20 px-3 text-sm font-bold',
      className
    )}
    {...props}
  />
);
