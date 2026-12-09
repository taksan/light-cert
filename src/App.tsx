import { Route, Routes } from 'react-router-dom';
import { CatalogProvider } from './components/catalog';
import { AppShell } from './layout/AppShell';
import { Home } from './pages/Home';
import { ExamPage } from './pages/ExamPage';
import { QuizOverview } from './pages/QuizOverview';
import { StartQuiz } from './pages/StartQuiz';
import { Session } from './pages/Session';
import { Results } from './pages/Results';
import { Review } from './pages/Review';
import { History } from './pages/History';
import { MyData } from './pages/MyData';
import { NotFound } from './pages/NotFound';

export function App() {
  return (
    <CatalogProvider>
    <Routes>
      {/* Focus mode: no shell while answering */}
      <Route path="/attempt/:id" element={<Session />} />
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="history" element={<History />} />
        <Route path="data" element={<MyData />} />
        <Route path="exam/:examId" element={<ExamPage />} />
        <Route path="quiz/:id" element={<QuizOverview />} />
        <Route path="quiz/:id/start" element={<StartQuiz />} />
        <Route path="attempt/:id/results" element={<Results />} />
        <Route path="attempt/:id/review" element={<Review />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </CatalogProvider>
  );
}
