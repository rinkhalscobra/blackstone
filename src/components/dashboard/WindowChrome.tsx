import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface WindowChromeProps {
  title?: string;
  children: ReactNode;
  className?: string;
  effects?: boolean;
}

/**
 * macOS-style window frame used by authenticated app shells.
 * Purely presentational: traffic-light dots on the left, centered title.
 */
export const WindowChrome = ({ title = 'Crest Financial', children, className, effects = true }: WindowChromeProps) => {
  return (
    <div
      className={cn(
        'relative rounded-2xl border border-border',
        effects
          ? 'bg-card shadow-card'
          : 'bg-background',
        'overflow-hidden',
        className,
      )}
    >
      {/* Title bar */}
      <div className="relative flex items-center h-9 px-4 border-b border-border bg-muted">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-border" />
          <span className="h-2.5 w-2.5 rounded-full bg-border" />
          <span className="h-2.5 w-2.5 rounded-full bg-border" />
        </div>
        <div className="absolute inset-x-0 flex justify-center pointer-events-none">
          <span className="max-w-[60%] truncate text-[12px] font-medium text-muted-foreground tracking-tight">{title}</span>
        </div>
      </div>
      {children}
    </div>
  );
};

export default WindowChrome;
