import { ArrowLeft } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';

interface PageProps {
  title: string;
  /** A small line above the title. */
  above?: string;
  /** Where the link above the title goes, for screens inside another. */
  back?: { to: string; label: string };
  /** Colours the header to match a module. */
  tone?: string;
  children?: ReactNode;
}

export function Page({ title, above, back, tone, children }: PageProps) {
  useEffect(() => {
    document.title = `${title} - Gapwise`;
  }, [title]);

  return (
    <>
      <header className={tone && `tinted ${tone}`}>
        <div className="wrap">
          {back && (
            <Link to={back.to} className="back">
              <ArrowLeft aria-hidden />
              {back.label}
            </Link>
          )}
          {above && <p>{above}</p>}
          <h1>{title}</h1>
        </div>
      </header>
      <main className="wrap">{children}</main>
    </>
  );
}
