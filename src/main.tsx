import {StrictMode, lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Analytics } from '@vercel/analytics/react';
import './index.css';

// Each screen is its own download, so a visitor to a profile never fetches the dashboard.
const App = lazy(() => import('./App.tsx'));
const AuthPage = lazy(() => import('./pages/auth.tsx'));
const Dashboard = lazy(() => import('./pages/dashboard.tsx'));
const Welcome = lazy(() => import('./pages/welcome.tsx'));
const Biolink = lazy(() => import('./pages/biolink.tsx'));
const LeaderboardPage = lazy(() => import('./pages/leaderboard.tsx'));
const PrivacyPage = lazy(() => import('./pages/privacy.tsx'));
const TermsPage = lazy(() => import('./pages/terms.tsx'));
const Portfolio = lazy(() => import('./pages/portfolio.tsx'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/obc/portfolio" element={<Portfolio />} />
            <Route path="/:username" element={<Biolink />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </MotionConfig>
    <Analytics />
  </StrictMode>,
);
