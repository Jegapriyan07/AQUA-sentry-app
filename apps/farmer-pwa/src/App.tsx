import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { PhoneShell } from './components/PhoneShell';
import { CheckShrimpScreen } from './pages/CheckShrimpScreen';
import { FarmViewScreen } from './pages/FarmViewScreen';
import { FarmInsightsScreen } from './pages/FarmInsightsScreen';
import { WeatherScreen } from './pages/WeatherScreen';
import { HealthResultScreen } from './pages/HealthResultScreen';
import { HomeScreen } from './pages/HomeScreen';
import { LoginScreen } from './pages/LoginScreen';
import { AdminDashboardScreen } from './pages/AdminDashboardScreen';
import { NearbyAlertsScreen } from './pages/NearbyAlertsScreen';
import { OfficerConsoleScreen } from './pages/OfficerConsoleScreen';
import { PondStatusScreen } from './pages/PondStatusScreen';
import { RemedyGuideScreen } from './pages/RemedyGuideScreen';
import { ReportScreen } from './pages/ReportScreen';
import { getRepositories } from './repositories';
import type { AppRole } from './repositories/types';
import { useAppStore } from './store/useAppStore';
import { setSafeRanges } from './config/constants';

const RequireRole: React.FC<{
  ready: boolean;
  role: AppRole | null;
  allowed: AppRole[];
}> = ({ ready, role, allowed }) => {
  if (!ready) {
    return (
      <div role="status" className="flex-1 grid place-items-center text-sm font-semibold text-ink-muted">
        Checking sign-in…
      </div>
    );
  }
  if (!role) return <Navigate to="/login" replace />;
  if (!allowed.includes(role)) return <Navigate to="/" replace />;
  return <Outlet />;
};

const AppRoutes: React.FC = () => {
  const repositories = getRepositories();
  const [role, setRole] = useState<AppRole | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const initListeners = useAppStore((s) => s.initListeners);
  const showToast = useAppStore((s) => s.showToast);

  useEffect(() => {
    return repositories.auth.subscribe((nextRole) => {
      setRole(nextRole);
      setAuthReady(true);
    });
  }, [repositories]);

  useEffect(() => {
    if (role !== 'farmer') return;
    return initListeners();
  }, [initListeners, role]);

  useEffect(() => {
    if (!role) return;
    let active = true;
    void repositories.adminSettings.getSettings().then(
      (settings) => {
        if (active) setSafeRanges(settings.waterQualityRanges);
      },
      (error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        console.error('Could not load admin settings.', message);
        if (active) showToast(`Could not load admin settings: ${message}`);
      }
    );
    return () => {
      active = false;
    };
  }, [repositories, role, showToast]);

  const signOut = async () => {
    try {
      await repositories.auth.signOut();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Sign out failed.', message);
      showToast(`Sign out failed: ${message}`);
    }
  };

  const homeRoute = !authReady
    ? <RequireRole ready={false} role={null} allowed={[]} />
    : role === 'farmer'
      ? <HomeScreen />
      : role === 'admin'
        ? <Navigate to="/admin" replace />
        : role === 'officer'
          ? <Navigate to="/officer" replace />
          : <Navigate to="/login" replace />;

  return (
    <PhoneShell role={role} onSignOut={() => void signOut()}>
      <Routes>
        <Route
          path="/login"
          element={
            !authReady ? (
              <RequireRole ready={false} role={null} allowed={[]} />
            ) : role ? (
              <Navigate to={role === 'farmer' ? '/' : role === 'admin' ? '/admin' : '/officer'} replace />
            ) : (
              <LoginScreen />
            )
          }
        />
        <Route path="/" element={homeRoute} />
        <Route element={<RequireRole ready={authReady} role={role} allowed={['farmer']} />}>
          <Route path="/pond" element={<PondStatusScreen />} />
          <Route path="/check" element={<CheckShrimpScreen />} />
          <Route path="/result" element={<HealthResultScreen />} />
          <Route path="/alerts" element={<NearbyAlertsScreen />} />
          <Route path="/remedies" element={<RemedyGuideScreen />} />
          <Route path="/report" element={<ReportScreen />} />
          <Route path="/farm" element={<FarmViewScreen />} />
          <Route path="/insights" element={<FarmInsightsScreen />} />
          <Route path="/weather" element={<WeatherScreen />} />
        </Route>
        <Route element={<RequireRole ready={authReady} role={role} allowed={['officer', 'admin']} />}>
          <Route
            path="/officer"
            element={<OfficerConsoleScreen role={role === 'admin' ? 'admin' : 'officer'} />}
          />
        </Route>
        <Route element={<RequireRole ready={authReady} role={role} allowed={['admin']} />}>
          <Route path="/admin" element={<AdminDashboardScreen />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PhoneShell>
  );
};

export const App: React.FC = () => (
  <BrowserRouter>
    <AppRoutes />
  </BrowserRouter>
);

export default App;
