/** Une clases de Tailwind ignorando valores falsos: cn('a', cond && 'b', undefined) -> 'a b'. */
export function cn(...parts) {
  return parts.filter(Boolean).join(' ');
}
