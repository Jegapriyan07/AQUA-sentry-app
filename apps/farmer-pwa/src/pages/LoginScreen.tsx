import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, UserRound, UsersRound } from 'lucide-react';
import { LanguagePicker } from '../components/LanguagePicker';
import { loc } from '../i18n/localize';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import type { AppRole } from '../repositories/types';
import { useAppStore } from '../store/useAppStore';

const ROLES: Array<{ value: AppRole; icon: React.ReactNode }> = [
  { value: 'farmer', icon: <UserRound className="h-5 w-5" /> },
  { value: 'officer', icon: <UsersRound className="h-5 w-5" /> },
  { value: 'admin', icon: <ShieldCheck className="h-5 w-5" /> },
];

const ROLE_LABELS: Record<AppRole, [string, string, string]> = {
  farmer: ['Farmer', 'రైతు', 'किसान'],
  officer: ['Fisheries officer', 'మత్స్యశాఖ అధికారి', 'मत्स्य अधिकारी'],
  admin: ['Administrator', 'నిర్వాహకుడు', 'प्रशासक'],
};

const DEMO_EMAILS: Record<AppRole, string> = {
  farmer: 'farmer@aquasentry.demo',
  officer: 'officer@aquasentry.demo',
  admin: 'admin@aquasentry.demo',
};
const DEMO_PASSWORD = 'demo-password';

export const LoginScreen: React.FC = () => {
  const navigate = useNavigate();
  const { language } = useAppStore();
  const translations = TRANSLATIONS[language];
  const repositories = getRepositories();
  const [selectedRole, setSelectedRole] = useState<AppRole | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const demoLoginAvailable =
    repositories.mode === 'mock' || import.meta.env.VITE_USE_EMULATOR === 'true';

  const authenticate = async (roleToUse: AppRole, loginEmail: string, loginPassword: string) => {
    setError('');
    setBusy(true);
    try {
      const role = await repositories.auth.signIn(loginEmail, loginPassword, roleToUse);
      setPassword('');
      navigate(role === 'farmer' ? '/' : role === 'admin' ? '/admin' : '/officer', { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  };

  const signIn = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedRole) void authenticate(selectedRole, email.trim(), password);
  };

  return (
    <div className="flex-1 bg-paper px-5 py-6 flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <div>
          <div className="text-xl font-extrabold text-teal-deep">{translations.appName}</div>
          <p className="mt-1 text-sm text-ink-muted">
            {loc(language, 'Sign in to continue', 'కొనసాగించడానికి సైన్ ఇన్ చేయండి', 'जारी रखने के लिए साइन इन करें')}
          </p>
        </div>
        <LanguagePicker compact />
      </header>

      <section className="my-auto space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">
            {loc(language, 'Choose your account', 'మీ ఖాతాను ఎంచుకోండి', 'अपना खाता चुनें')}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {loc(language, 'Sign in with the account assigned to your role.', 'మీ పాత్రకు కేటాయించిన ఖాతాతో సైన్ ఇన్ చేయండి.', 'अपनी भूमिका को दिए गए खाते से साइन इन करें।')}
          </p>
        </div>

        {!selectedRole ? (
          <div className="space-y-3">
            {ROLES.map(({ value, icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setSelectedRole(value)}
                className="w-full min-h-16 rounded-2xl bg-white border border-teal-deep/10 px-4 py-3 shadow-card flex items-center gap-3 text-left text-ink font-bold"
              >
                <span className="w-10 h-10 rounded-xl bg-aqua-tint text-teal-deep flex items-center justify-center">
                  {icon}
                </span>
                <span>{loc(language, ...ROLE_LABELS[value])}</span>
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={signIn} className="rounded-2xl bg-white p-4 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-teal-deep">{loc(language, ...ROLE_LABELS[selectedRole])}</div>
              <button
                type="button"
                onClick={() => {
                  setSelectedRole(null);
                  setError('');
                }}
                className="text-sm font-bold text-ink-muted underline"
              >
                {loc(language, 'Change role', 'పాత్ర మార్చండి', 'भूमिका बदलें')}
              </button>
            </div>
            <label className="grid gap-1 text-xs font-bold text-ink-muted">
              {loc(language, 'Email', 'ఇమెయిల్', 'ईमेल')}
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-11 rounded-xl border border-teal-deep/15 px-3 text-sm text-ink"
              />
            </label>
            <label className="grid gap-1 text-xs font-bold text-ink-muted">
              {translations.officer.workflowPassword}
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-11 rounded-xl border border-teal-deep/15 px-3 text-sm text-ink"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-11 rounded-full bg-teal-deep px-4 text-sm font-bold text-white disabled:opacity-60"
            >
              {busy ? translations.common.loading : loc(language, 'Sign in', 'సైన్ ఇన్', 'साइन इन करें')}
            </button>
            {demoLoginAvailable && (
              <div className="rounded-xl bg-aqua-mist p-3 space-y-2">
                <div className="text-xs font-bold text-ink-muted">
                  {loc(language, 'Quick access', 'త్వరిత ప్రవేశం', 'त्वरित प्रवेश')}
                </div>
                <div className="text-xs text-ink">
                  <div>{DEMO_EMAILS[selectedRole]}</div>
                  <div>{translations.officer.workflowPassword}: {DEMO_PASSWORD}</div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void authenticate(selectedRole, DEMO_EMAILS[selectedRole], DEMO_PASSWORD)
                  }
                  className="w-full min-h-10 rounded-full border border-teal-deep/20 px-4 text-sm font-bold text-teal-deep disabled:opacity-60"
                >
                  {busy
                    ? translations.common.loading
                    : loc(language, 'Quick sign in', 'త్వరిత సైన్ ఇన్', 'त्वरित साइन इन')}
                </button>
              </div>
            )}
            {repositories.mode !== 'firebase' && (
              <p role="status" className="text-xs text-watch-text">
                {loc(language, 'Local sample accounts are active. Connect Firebase to protect real account and farm data.', 'స్థానిక నమూనా ఖాతాలు పనిచేస్తున్నాయి. నిజమైన ఖాతా, ఫామ్ డేటాను రక్షించడానికి Firebase కనెక్ట్ చేయండి.', 'स्थानीय नमूना खाते सक्रिय हैं। वास्तविक खाते और फार्म डेटा सुरक्षित करने के लिए Firebase कनेक्ट करें।')}
              </p>
            )}
            {error && <p role="alert" className="text-sm font-semibold text-risk-text">{error}</p>}
          </form>
        )}
      </section>
    </div>
  );
};
