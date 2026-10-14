import { Route, Routes } from 'react-router';
import { Layout } from './components/layout/Layout';
import { CreatePage } from './pages/create/CreatePage';
import { HomePage } from './pages/home/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TournamentPage } from './pages/tournament/TournamentPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="new" element={<CreatePage />} />
        <Route path="t/:id" element={<TournamentPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
