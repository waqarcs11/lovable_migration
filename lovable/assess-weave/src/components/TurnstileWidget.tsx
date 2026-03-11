import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
}

export interface TurnstileWidgetRef {
  reset: () => void;
}

declare global {
  interface Window {
    turnstile: {
      render: (element: HTMLElement, options: {
        sitekey: string;
        callback: (token: string) => void;
        'error-callback'?: () => void;
        'expired-callback'?: () => void;
      }) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export const TurnstileWidget = forwardRef<TurnstileWidgetRef, TurnstileWidgetProps>(
  ({ onVerify, onError, onExpire }, ref) => {
    const widgetRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);

    // Expose reset function to parent components
    useImperativeHandle(ref, () => ({
      reset: () => {
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.reset(widgetIdRef.current);
          } catch (e) {
            // Ignore errors if widget doesn't exist
          }
        }
      }
    }));

    useEffect(() => {
      // Wait for Turnstile script to load
      const checkTurnstile = () => {
        if (!window.turnstile) {
          setTimeout(checkTurnstile, 100);
          return;
        }

        // Only render if we have a ref and no existing widget
        if (widgetRef.current && !widgetIdRef.current) {
          widgetIdRef.current = window.turnstile.render(widgetRef.current, {
            sitekey: '0x4AAAAAABsLUxr9y3-V7_bB',
            callback: onVerify,
            'error-callback': onError,
            'expired-callback': onExpire,
          });
        }
      };

      checkTurnstile();

      // Cleanup function
      return () => {
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
            widgetIdRef.current = null;
          } catch (e) {
            // Ignore errors if widget doesn't exist
          }
        }
      };
    }, []); // Removed callback dependencies to prevent re-renders

    return <div ref={widgetRef} className="mb-4" />;
  }
);

TurnstileWidget.displayName = 'TurnstileWidget';
