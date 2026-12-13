import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cx } from './cn';

export interface FormFieldProps {
  label?: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({ label, hint, error, htmlFor, className, children }: FormFieldProps) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className='mb-1.5 block text-caption font-semibold uppercase tracking-wide text-ink-muted'>
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className='mt-1.5 text-caption font-medium text-danger-ink'>{error}</p>
      ) : hint ? (
        <p className='mt-1.5 text-caption text-ink-muted'>{hint}</p>
      ) : null}
    </div>
  );
}

const controlClasses =
  'w-full rounded-md border border-line-strong bg-surface px-3 text-body-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-focus disabled:bg-surface-muted disabled:text-ink-muted';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
}

export function Input({ label, hint, error, leftIcon, id, className, ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const input = (
    <input
      id={inputId}
      className={cx(controlClasses, 'h-11', leftIcon ? 'pl-11' : undefined, error && 'border-danger', className)}
      {...props}
    />
  );
  const field = leftIcon ? (
    <div className='relative'>
      <span className='pointer-events-none absolute left-3.5 top-1/2 flex -translate-y-1/2 text-ink-muted'>{leftIcon}</span>
      {input}
    </div>
  ) : (
    input
  );
  if (!label && !hint && !error) return field;
  return (
    <FormField label={label} hint={hint} error={error} htmlFor={inputId}>
      {field}
    </FormField>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Textarea({ label, hint, error, id, className, rows = 3, ...props }: TextareaProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const field = (
    <textarea
      id={inputId}
      rows={rows}
      className={cx(controlClasses, 'py-2.5', error && 'border-danger', className)}
      {...props}
    />
  );
  if (!label && !hint && !error) return field;
  return (
    <FormField label={label} hint={hint} error={error} htmlFor={inputId}>
      {field}
    </FormField>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Select({ label, hint, error, id, className, children, ...props }: SelectProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const field = (
    <div className='relative'>
      <select
        id={inputId}
        className={cx(controlClasses, 'h-11 appearance-none pr-10', error && 'border-danger', className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown size={18} className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted' />
    </div>
  );
  if (!label && !hint && !error) return field;
  return (
    <FormField label={label} hint={hint} error={error} htmlFor={inputId}>
      {field}
    </FormField>
  );
}
