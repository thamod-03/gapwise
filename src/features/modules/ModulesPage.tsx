import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { Page } from '../../components/Page';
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
  // Asks the browser not to clear saved data when the device runs low on space.
  void navigator.storage?.persist?.().catch(() => false);
}

export function ModulesPage() {
  const modules = useLiveQuery(listModules);

  return (
    <Page title="Modules">
      {modules && modules.length > 0 && (
        <section>
          <h2>Least confident first</h2>
          <ul className="cards">
            {modules.map((module) => (
              <li key={module.id}>
                <Link to={`/modules/${module.id}`}>
                  <strong>{module.name}</strong>
                  <span>
                    Confidence {module.confidence} of 5, {topicSummary(module)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>Add a module</h2>
        <ModuleForm submitLabel="Add module" onSave={saveModule} />
      </section>
    </Page>
  );
}
