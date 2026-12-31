import { useEffect } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BackupPage } from './features/backup/BackupPage';
import { CalendarPage } from './features/calendar/CalendarPage';
import { ExamsPage } from './features/exams/ExamsPage';
import { ModulePage } from './features/modules/ModulePage';
import { ModulesPage } from './features/modules/ModulesPage';
import { PlanPage } from './features/plan/PlanPage';
import { TodayPage } from './features/today/TodayPage';

export function App() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="/modules" element={<ModulesPage />} />
          <Route path="/modules/:moduleId" element={<ModulePage />} />
          <Route path="/exams" element={<ExamsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/backup" element={<BackupPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
      <nav aria-label="Main">
        <NavLink to="/">Today</NavLink>
        <NavLink to="/plan">Plan</NavLink>
        <NavLink to="/modules">Modules</NavLink>
        <NavLink to="/exams">Exams</NavLink>
      </nav>
    </>
  );
}
