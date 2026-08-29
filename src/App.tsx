import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MapPage } from './pages/MapPage';
import { TopicPage } from './pages/TopicPage';
import { ProblemPage } from './pages/ProblemPage';
import { ProjectPage } from './pages/ProjectPage';
import { PhasesPage } from './pages/PhasesPage';
import { LibraryPage } from './pages/LibraryPage';
import { ScrollToTop } from './components/ScrollToTop';

/* pdf.js is ~1.5MB and only the reader needs it. Splitting it out keeps it off
   the critical path for the map, which is the page you actually open. */
const ReaderPage = lazy(() =>
  import('./pages/ReaderPage').then((m) => ({ default: m.ReaderPage })),
);

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<MapPage />} />
        <Route path="/topic/:id" element={<TopicPage />} />
        <Route path="/problem/:id" element={<ProblemPage />} />
        <Route path="/project/:id" element={<ProjectPage />} />
        <Route path="/phases" element={<PhasesPage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route
          path="/read/:workId"
          element={
            <Suspense fallback={<div style={{ padding: 'var(--sp-6)' }}>Loading reader…</div>}>
              <ReaderPage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
