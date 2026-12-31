import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Page } from '../../components/Page';
import { toneClass } from '../../lib/colours';
import { keepStorage } from '../../lib/keepStorage';
import { ModuleForm } from './ModuleForm';
import {
  addModule,
  listModules,
  type ModuleDetails,
  type ModuleSummary,
} from './moduleStore';

function topicSummary({ topicCount, topicsLeft }: ModuleSummary): string {
  if (topicCount === 0) return 'no topics yet';
  if (topicsLeft === 0) return 'all topics done';
  return `${topicsLeft} of ${topicCount} topics left`;
}

async function saveModule(details: ModuleDetails) {
  await addModule(details);
  keepStorage();
}

function ModuleCard({ module }: { module: ModuleSummary }) {
  const done = module.topicCount - module.topicsLeft;
  return (
    <Link to={`/modules/${module.id}`} className={`tinted ${toneClass(module.colour)}`}>
      <span>
        <strong>{module.name}</strong>
        <small>
          Confidence {module.confidence} of 5, {topicSummary(module)}
        </small>
        {module.topicCount > 0 && (
          <span className="meter" aria-hidden>
            <span style={{ width: `${(100 * done) / module.topicCount}%` }} />
          </span>
        )}
      </span>
      <ChevronRight aria-hidden />
    </Link>
  );
}

export function ModulesPage() {
  const modules = useLiveQuery(listModules);
  // Showing the form first would make it jump down when the list arrives.
  if (!modules) return <Page title="Modules" />;

  return (
    <Page title="Modules">
      {modules.length > 0 && (
        <section>
          <h2>Least confident first</h2>
          <ul className="stack module-cards">
            {modules.map((module) => (
              <li key={module.id}>
                <ModuleCard module={module} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="card">
        <h2>Add a module</h2>
        <ModuleForm submitLabel="Add module" onSave={saveModule} />
      </section>
    </Page>
  );
}
