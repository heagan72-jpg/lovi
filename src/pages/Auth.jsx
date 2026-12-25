import React, { useState } from 'react';
import { backendSignIn, backendSignUp, backendSignInWithGoogle, backendSendPasswordReset, loginErrorMessage } from '../services/supabase';
import { playCelebrateSound } from '../utils/soundEffects';
import { guessHomeCity } from '../utils/worldCities';
import CityTimezonePicker from '../components/CityTimezonePicker';
import EntryLayout from '../components/EntryLayout';

const TEXT = {
  signin: { title: 'Welcome back', submit: 'Sign in', busy: 'Signing in' },
  signup: { title: 'Make your account', intro: 'You each make one, then connect them with a code.', submit: 'Create account', busy: 'Creating your account' },
  reset: { title: 'Set a new password', intro: "We'll email you a link. This also works if you joined with Google and want a password too.", submit: 'Email me a link', busy: 'Sending' }
};

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function Auth({ onAuthSuccess }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [place, setPlace] = useState(guessHomeCity);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const text = TEXT[mode];

  const go = (next) => { setMode(next); setError(''); setSentTo(''); };

  const run = async (label, action) => {
    setError('');
    setSentTo('');
    setBusy(label);
    try {
      await action();
    } catch (err) {
      console.warn('[Sign in]', err?.code || err?.message);
      setError(loginErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const enter = (res, isSignUp) => {
    playCelebrateSound();
    return onAuthSuccess(res.user, res.profile, { isSignUp: !!isSignUp });
  };

  const submit = (e) => {
    e.preventDefault();
    run('form', async () => {
      if (mode === 'reset') {
        await backendSendPasswordReset(email);
        setSentTo(email.trim());
      } else if (mode === 'signup') {
        enter(await backendSignUp({ email: email.trim(), password, name: name.trim(), ...place }), true);
      } else {
        const res = await backendSignIn({ email, password });
        enter(res, res.isNewUser);
      }
    });
  };

  const google = () => run('google', async () => {
    const res = await backendSignInWithGoogle();
    enter(res, res.isNewUser);
  });

  return (
    <EntryLayout title={text.title} intro={text.intro}>
      <form className="entry-form" onSubmit={submit}>
        {mode !== 'reset' && (
          <>
            <button type="button" className="home-btn entry-submit" onClick={google} disabled={!!busy}>
              <GoogleMark /> {busy === 'google' ? 'Waiting for Google' : 'Continue with Google'}
            </button>
            <p className="entry-or">or use your email</p>
          </>
        )}

        {mode === 'signup' && (
          <label className="field">
            <span className="field-label">Your name</span>
            <input className="field-input" value={name} onChange={(e) => setName(e.target.value)} required pattern=".*\S.*" title="Enter your name" maxLength={40} autoComplete="given-name" />
          </label>
        )}

        <label className="field">
          <span className="field-label">Email</span>
          <input className="field-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" autoCapitalize="none" spellCheck="false" />
        </label>

        {mode !== 'reset' && (
          <div className="field">
            <label className="field-label" htmlFor="auth-password">Password</label>
            <div className="field-with-btn">
              <input
                id="auth-password" className="field-input" type={showPassword ? 'text' : 'password'}
                value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === 'signup' ? 6 : undefined}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} aria-describedby={mode === 'signup' ? 'auth-password-hint' : undefined}
              />
              <button type="button" className="entry-link field-inline-btn" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {mode === 'signup' && <p className="field-hint" id="auth-password-hint">At least 6 characters.</p>}
          </div>
        )}

        {mode === 'signup' && (
          <div className="field">
            <CityTimezonePicker label="Your city" value={place.city} onChange={setPlace} />
            <p className="field-hint">So your partner can see your local time.</p>
          </div>
        )}

        {error && <p className="entry-note is-error" role="alert">{error}</p>}
        {sentTo && <p className="entry-note" role="status">If {sentTo} has an account, the link is on its way. Check your spam folder too.</p>}

        <button type="submit" className="home-btn home-btn-primary entry-submit" disabled={!!busy}>
          {busy === 'form' ? text.busy : text.submit}
        </button>
        {mode === 'signin' && <button type="button" className="entry-link" onClick={() => go('reset')}>Forgot your password?</button>}
      </form>

      <p className="entry-foot">
        {mode === 'signin' ? 'New here? ' : mode === 'signup' ? 'Have an account? ' : ''}
        <button type="button" className="entry-link" onClick={() => go(mode === 'signin' ? 'signup' : 'signin')}>
          {mode === 'signin' ? 'Create an account' : mode === 'signup' ? 'Sign in' : 'Back to sign in'}
        </button>
      </p>
    </EntryLayout>
  );
}
