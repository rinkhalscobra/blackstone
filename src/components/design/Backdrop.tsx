import { ReactNode } from 'react';

interface BackdropProps {
  /** Retained for compatibility; video backgrounds are no longer rendered. */
  video?: boolean;
  /** Extra classes on the wrapper. */
  className?: string;
  children?: ReactNode;
}

/**
 * Shared white page backdrop.
 * Sits behind app content with pointer-events disabled.
 */
export const Backdrop = ({ className = "", children }: BackdropProps) => {
  return (
    <>
      <div className={`pointer-events-none fixed inset-0 -z-10 ${className}`} aria-hidden="true">
        <div className="absolute inset-0 bg-background" />
      </div>
      {children}
    </>
  );
};

export default Backdrop;
