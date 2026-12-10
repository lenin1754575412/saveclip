import { Text as RNText } from 'react-native';
import type { TextProps as RNTextProps } from 'react-native';

import { cn } from '@/shared/utils/cn';

const VARIANTS = {
  display: 'font-headline text-5xl',
  title: 'font-headline text-2xl',
  heading: 'font-headline-medium text-lg',
  body: 'font-body text-base',
  bodyStrong: 'font-body-semibold text-base',
  caption: 'font-body text-xs',
  label: 'font-label text-sm',
};

const TONES = {
  default: 'text-content dark:text-content-dark',
  muted: 'text-content-muted dark:text-content-muted-dark',
  primary: 'text-primary-600 dark:text-primary-200',
  onPrimary: 'text-white dark:text-primary-900',
  error: 'text-error',
};

type TextProps = RNTextProps & {
  variant?: keyof typeof VARIANTS;
  tone?: keyof typeof TONES;
  className?: string;
};

/** Texto con tipografía del sistema: headline/label = Space Grotesk, body = Inter. */
export function Text({ variant = 'body', tone = 'default', className, ...props }: TextProps) {
  return <RNText className={cn(VARIANTS[variant], TONES[tone], className)} {...props} />;
}
