import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './lib/store';
import Layout from './components/Layout';
import Auth from './pages/Auth';
import Home from './pages/Home';
import Learn from './pages/Learn';
import ContinentPage from './pages/ContinentPage';
import Continents from './pages/Continents';
import CountryPage from './pages/CountryPage';
import Flashcards from './pages/Flashcards';
import Tests from './pages/Tests';
import Quiz from './pages/Quiz';
import Quests from './pages/Quests';
import Mistakes from './pages/Mistakes';
import Progress from './pages/Progress';
import Achievements from './pages/Achievements';
import Profile from './pages/Profile';
import Settings from './pages/Settings';

export default function App() {
  const active = useStore((s) => (s.activeId ? s.profiles[s.activeId] : null));
  if (!active) return <Auth />;
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="learn" element={<Learn />} />
          <Route path="learn/:cid" element={<ContinentPage />} />
          <Route path="continents" element={<Continents />} />
          <Route path="country/:id" element={<CountryPage />} />
          <Route path="flashcards" element={<Flashcards />} />
          <Route path="tests" element={<Tests />} />
          <Route path="quiz" element={<Quiz />} />
          <Route path="quests" element={<Quests />} />
          <Route path="mistakes" element={<Mistakes />} />
          <Route path="progress" element={<Progress />} />
          <Route path="achievements" element={<Achievements />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
