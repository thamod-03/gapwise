import { useEffect, type ReactNode } from 'react';

interface PageProps {
  title: string;
  /** Shown above the title, such as a link back. */
  above?: ReactNode;
  children?: ReactNode;
}

export function Page({ title, above, children }: PageProps) {
  useEffect(() => {
    document.title = `${title} - Gapwise`;
  }, [title]);

  return (
    <>
      <header>
        <div className="wrap">
          <p className="above">{above ?? 'Gapwise'}</p>
          <h1>{title}</h1>
        </div>
      </header>
      <main className="wrap">{children}</main>
    </>
  );
}
