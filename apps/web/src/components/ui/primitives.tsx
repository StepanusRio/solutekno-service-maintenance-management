import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle, Inbox, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}

const BUTTON_VARIANTS: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#0F4C81] text-white hover:bg-[#0B3A63] border border-transparent shadow-xs',
  secondary:
    'bg-slate-100 text-slate-900 hover:bg-slate-200 border border-slate-200',
  outline:
    'bg-white text-slate-800 hover:bg-slate-50 border border-slate-300',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 border border-transparent',
  danger: 'bg-red-700 text-white hover:bg-red-800 border border-transparent',
};

const BUTTON_SIZES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-9 px-3 text-xs font-medium rounded-md',
  md: 'h-10 px-4 text-sm font-medium rounded-md',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...props}
    />
  ),
);
Button.displayName = 'Button';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 transition-colors focus:border-[#0F4C81] disabled:cursor-not-allowed disabled:bg-slate-100',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-[#0F4C81] disabled:cursor-not-allowed disabled:bg-slate-100',
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'min-h-24 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 transition-colors focus:border-[#0F4C81] disabled:cursor-not-allowed disabled:bg-slate-100',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-lg border border-slate-200 bg-white shadow-xs',
        className,
      )}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-slate-200/80', className)}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <p className="max-w-md text-sm text-slate-600">{description}</p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </Card>
  );
}

const STATUS_ERROR_TITLES: Record<number, string> = {
  401: 'Session Expired (401)',
  403: 'Access Denied (403)',
  404: 'Resource Not Found (404)',
  429: 'Too Many Requests (429)',
  500: 'Server Error (500)',
  502: 'Service Unavailable (502)',
};

export function ErrorState({
  title,
  message,
  statusCode,
  onRetry,
}: {
  title?: string;
  message: string;
  statusCode?: number;
  onRetry?: () => void;
}) {
  const resolvedTitle =
    title ?? (statusCode ? STATUS_ERROR_TITLES[statusCode] : undefined) ?? 'Failed to load data';

  return (
    <Card
      role="alert"
      className="flex flex-col items-start justify-between gap-4 border-red-200 bg-red-50/70 p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-red-950">{resolvedTitle}</h3>
          <p className="text-sm text-red-800">{message}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {statusCode === 401 ? (
          <Link href="/login">
            <Button variant="primary" size="sm">
              Sign In
            </Button>
          </Link>
        ) : null}
        {statusCode === 403 || statusCode === 404 ? (
          <Link href="/dashboard">
            <Button variant="outline" size="sm">
              Back to Dashboard
            </Button>
          </Link>
        ) : null}
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

export function ForbiddenState({
  message = 'You do not have permission to view or perform this action.',
}: {
  message?: string;
}) {
  return (
    <Card className="flex flex-col items-center justify-center gap-3 border-amber-200 bg-amber-50/60 px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-800">
        <ShieldAlert className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-slate-900">Access Restricted</h3>
        <p className="max-w-md text-sm text-slate-700">{message}</p>
      </div>
      <Link href="/dashboard" className="pt-1">
        <Button variant="outline" size="sm">
          Back to Dashboard
        </Button>
      </Link>
    </Card>
  );
}
