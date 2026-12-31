import { InstallHelp } from './components/InstallHelp';
import { UpcomingDays } from './components/UpcomingDays';
import { useToday } from './lib/useToday';

export function App() {
  const today = useToday();

  return (
    <>
      <header>
        <div className="wrap">
          <p className="brand">Gapwise</p>
          <h1>
            {today.toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </h1>
        </div>
      </header>
      <main className="wrap">
        <UpcomingDays today={today} />
        <section>
          <h2>No study plan yet</h2>
          <p>
            Your plan will appear here once you can add modules and exams. Modules are the
            next feature to be built.
          </p>
        </section>
        <InstallHelp />
      </main>
    </>
  );
}
