import type { ReactNode } from 'react';

export type BadgeVariant =
  | 'ativo'
  | 'suspenso'
  | 'aberto'
  | 'em_atendimento'
  | 'resolvido'
  | 'atrasado';

interface BadgeProps {
  variant: BadgeVariant;
  children: ReactNode;
}

export default function Badge({ variant, children }: BadgeProps) {
  return <span className={`badge badge--${variant}`}>{children}</span>;
}
