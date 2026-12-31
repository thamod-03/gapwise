import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

interface RowLinkProps {
  to: string;
  icon: LucideIcon;
  title: string;
  detail: string;
}

/** A full-width link to another screen. */
export function RowLink({ to, icon: Icon, title, detail }: RowLinkProps) {
  return (
    <Link to={to} className="row-link">
      <Icon aria-hidden />
      <span>
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <ChevronRight aria-hidden />
    </Link>
  );
}
