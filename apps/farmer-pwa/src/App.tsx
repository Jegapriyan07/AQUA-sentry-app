import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PhoneShell } from './components/PhoneShell';
import { CheckShrimpScreen } from './pages/CheckShrimpScreen';
import { FarmViewScreen } from './pages/FarmViewScreen';
import { FarmInsightsScreen } from './pages/FarmInsightsScreen';
import { WeatherScreen } from './pages/WeatherScreen';
import { HealthResultScreen } from './pages/HealthResultScreen';
import { HomeScreen } from './pages/HomeScreen';
import { NearbyAlertsScreen } from './pages/NearbyAlertsScreen';
import { OfficerConsoleScreen } from './pages/OfficerConsoleScreen';
import { PondStatusScreen } from './pages/PondStatusScreen';
import { RemedyGuideScreen } from './pages/RemedyGuideScreen';
import { ReportScreen } from './pages/ReportScreen';
import { useAppStore } from './store/useAppStore';

export const App: React.FC = () => {
  const initListeners = useAppStore((s) => s.initListeners);

  useEffect(() => {
    return initListeners();
  }, [initListeners]);

  return (
    <BrowserRouter>
      <PhoneShell>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/pond" element={<PondStatusScreen />} />
          <Route path="/check" element={<CheckShrimpScreen />} />
          <Route path="/result" element={<HealthResultScreen />} />
          <Route path="/alerts" element={<NearbyAlertsScreen />} />
          <Route path="/remedies" element={<RemedyGuideScreen />} />
          <Route path="/report" element={<ReportScreen />} />
          <Route path="/farm" element={<FarmViewScreen />} />
          <Route path="/insights" element={<FarmInsightsScreen />} />
          <Route path="/weather" element={<WeatherScreen />} />
          <Route path="/officer" element={<OfficerConsoleScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PhoneShell>
    </BrowserRouter>
  );
};

export default App;
