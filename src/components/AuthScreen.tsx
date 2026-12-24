import React, { useState } from 'react';
import { daysInMonth } from '../engine/astroCalc';
import { sendPasswordReset, signIn, signInWithGoogle, signUp, type UserProfile } from '../engine/auth';
import type { BirthInput } from '../engine/types';
import { IridescentBackdrop } from './IridescentBackdrop';
import { OracleLogo } from './OracleLogo';
import { YearInput } from './YearInput';
import { PlaceSelect } from './PlaceSelect';

interface AuthScreenProps {
  initialMode: 'signin' | 'signup';
  defaultBirth: BirthInput;
  reducedMotion: boolean;
  onSuccess: (user: UserProfile) => void;
  onGuestContinue: () => void;
  onBackToLanding: () => void;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const AuthScreen: React.FC<AuthScreenProps> = ({
  initialMode,
  defaultBirth,
  reducedMotion,
  onSuccess,
  onGuestContinue,
  onBackToLanding,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [birth, setBirth] = useState<BirthInput>(defaultBirth);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const maxDays = daysInMonth(birth.year, birth.month);
  const days = Array.from({ length: maxDays }, (_, i) => i + 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === 'signup') {
        const res = await signUp({ name, email, password, birthInput: birth });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onSuccess(res.user);
      } else {
        const res = await signIn({ email, password });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onSuccess(res.user);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await signInWithGoogle(birth);
      if (res.ok) onSuccess(res.user);
      else setError(res.error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <IridescentBackdrop reducedMotion={reducedMotion} />

      <header className="top-nav auth-nav">
        <button
          type="button"
          className="brand-mark brand-btn"
          onClick={onBackToLanding}
          aria-label="Back to landing page"
        >
          <OracleLogo size={22} showWordmark />
        </button>
        <button
          type="button"
          className="nav-mode-link is-active"
          onClick={onBackToLanding}
        >
          ← Back to landing
        </button>
      </header>

      <main className="auth-stage">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Account mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`ghost-pill ghost-pill-dark${mode === 'signup' ? ' is-active' : ''}`}
              onClick={() => { setMode('signup'); setError(null); }}
            >
              Sign Up
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              className={`ghost-pill ghost-pill-dark${mode === 'signin' ? ' is-active' : ''}`}
              onClick={() => { setMode('signin'); setError(null); }}
            >
              Sign In
            </button>
          </div>

          <h1 className="auth-heading">
            {mode === 'signup' ? 'Begin your daily ritual.' : 'Welcome back.'}
          </h1>
          <p className="auth-sub">
            {mode === 'signup'
              ? 'Save your birth date, kindness checklist, constellation progress, and positive reframing journal.'
              : 'Open your personal positivity dashboard, daily guidance, and saved journal.'}
          </p>

          <button
            type="button"
            className="ghost-pill ghost-pill-dark is-active auth-submit"
            onClick={handleGoogle}
            disabled={busy}
          >
            Continue with Google
          </button>
          {busy && (
            <p className="auth-privacy-note" role="status">
              Signing you in. This can take a few seconds.
            </p>
          )}
          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}
          <p className="auth-privacy-note">
            {mode === 'signup'
              ? 'Or use email below. To use your birth details with Google, fill them in first.'
              : 'Or sign in with email.'}
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {mode === 'signup' && (
              <label className="field">
                <span className="micro-label on-dark-label">Your Name</span>
                <input
                  className="hairline-input input-on-dark"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav, Maya, Prachi..."
                />
              </label>
            )}

            <label className="field">
              <span className="micro-label on-dark-label">Email</span>
              <input
                className="hairline-input input-on-dark"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>

            <label className="field">
              <span className="micro-label on-dark-label">Password</span>
              <div className="password-field-row">
                <input
                  className="hairline-input input-on-dark"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                  minLength={mode === 'signup' ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            {mode === 'signup' && (
              <div className="auth-birth-block">
                <span className="micro-label on-dark-label">Birth date, time (optional) and place</span>
                <div className="auth-birth-grid">
                  <select
                    className="hairline-input input-on-dark"
                    value={birth.month}
                    aria-label="Birth month"
                    onChange={(e) => {
                      const m = Number(e.target.value);
                      setBirth({ ...birth, month: m, day: Math.min(birth.day, daysInMonth(birth.year, m)) });
                    }}
                  >
                    {MONTHS.map((m, idx) => (
                      <option key={m} value={idx + 1}>{m.slice(0, 3)}</option>
                    ))}
                  </select>
                  <select
                    className="hairline-input input-on-dark"
                    value={Math.min(birth.day, maxDays)}
                    aria-label="Birth day"
                    onChange={(e) => setBirth({ ...birth, day: Number(e.target.value) })}
                  >
                    {days.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <YearInput
                    className="hairline-input input-on-dark"
                    aria-label="Birth year"
                    value={birth.year}
                    onCommit={(y) => {
                      setBirth({ ...birth, year: y, day: Math.min(birth.day, daysInMonth(y, birth.month)) });
                    }}
                  />
                  <input
                    className="hairline-input input-on-dark"
                    type="time"
                    aria-label="Optional birth time"
                    value={birth.time ?? ''}
                    onChange={(e) => setBirth({ ...birth, time: e.target.value || undefined })}
                  />
                  <PlaceSelect
                    className="hairline-input input-on-dark"
                    aria-label="Birth place"
                    value={birth.place}
                    onSelect={(place) => setBirth({ ...birth, place })}
                  />
                </div>
              </div>
            )}

            {mode === 'signin' && (
              <button
                type="button"
                className="text-link-on-dark"
                onClick={async () => setNotice(await sendPasswordReset(email))}
              >
                Forgot password?
              </button>
            )}
            {notice && (
              <p className="auth-privacy-note" role="status">
                {notice}
              </p>
            )}


            <button
              type="submit"
              className="ghost-pill ghost-pill-dark is-active auth-submit"
              disabled={busy}
            >
              {busy ? 'Please wait…' : mode === 'signup' ? 'Create Account & Enter Dashboard' : 'Sign In & Open Dashboard'}
            </button>
          </form>

          <div className="auth-footer-actions">
            <button type="button" className="text-link-on-dark" onClick={onGuestContinue}>
              Explore Dashboard as Guest →
            </button>
            <p className="auth-privacy-note">
              Your birth details, progress and journal are saved online with Google Firebase. Other users
              cannot see them; the people who run this app can. Guest mode keeps everything on this device.
            </p>
            <p className="auth-privacy-note">
              Accounts are for ages 18 and over. By creating one you agree to the{' '}
              <a href="/terms.html" target="_blank" rel="noreferrer">terms</a> and{' '}
              <a href="/privacy.html" target="_blank" rel="noreferrer">privacy policy</a>.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
