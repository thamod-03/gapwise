import { isInstalled } from '../lib/platform';

export function InstallHelp() {
  if (isInstalled()) return null;

  return (
    <section className="card">
      <h2>Put Gapwise on your phone</h2>
      <dl>
        <dt>iPhone</dt>
        <dd>Open this page in Safari, tap Share, then Add to Home Screen.</dd>
        <dt>Android</dt>
        <dd>
          Open this page in Chrome, tap the menu, then Add to Home screen or Install app.
        </dd>
      </dl>
    </section>
  );
}
