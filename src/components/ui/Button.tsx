import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { cx } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'pos';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-ink-inverse shadow-card hover:bg-brand-hover active:bg-brand-active',
  secondary: 'bg-surface border border-line-strong text-ink hover:bg-surface-hover',
  ghost: 'bg-transparent text-ink-secondary hover:bg-surface-hover hover:text-ink',
  danger: 'bg-danger text-ink-inverse hover:bg-danger-ink',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-caption',
  md: 'h-11 px-4 text-body-sm',
  lg: 'h-12 px-6 text-body',
  // POS: แตะง่ายขั้นต่ำ 48px ตาม design.md
  pos: 'h-12 min-h-12 px-5 text-body',
};

function buttonClasses(variant: ButtonVariant, size: ButtonSize, className?: string): string {
  return cx(
    'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-60',
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  children,
  className,
  type = 'button',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={buttonClasses(variant, size, className)}
      {...props}
    >
      {loading ? <Loader2 size={20} className='animate-spin' /> : leftIcon}
      {children}
    </button>
  );
}

export interface ButtonLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** ลิงก์ที่หน้าตาเดียวกับ Button — ใช้แทนการวาดปุ่มเองด้วย <Link> */
export function ButtonLink({
  href,
  variant = 'primary',
  size = 'md',
  leftIcon,
  children,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link href={href} className={buttonClasses(variant, size, className)} {...props}>
      {leftIcon}
      {children}
    </Link>
  );
}
