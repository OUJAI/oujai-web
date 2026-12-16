import { FormEvent, useCallback, useEffect, useState } from 'react';
import { APPROVED_API_ENDPOINTS } from './services/apiClient';
import { BedDTO } from './types/oujai';
import { FloorMap2DFallback } from './features/map3d/FloorMapView';

interface LoginResponse {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
  user_id: number;
  role: string;
  department_scope: string | null;
}

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [beds, setBeds] = useState<BedDTO[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadBeds = useCallback(async (accessToken: string) => {
    const response = await fetch(APPROVED_API_ENDPOINTS.beds, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) {
      throw new Error(response.status === 401 ? 'Session expired. Please sign in again.' : 'Unable to load bed inventory.');
    }
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) throw new Error('The bed inventory response is invalid.');
    setBeds(payload as BedDTO[]);
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch(APPROVED_API_ENDPOINTS.beds, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('Unable to refresh the approved bed inventory.');
        const payload: unknown = await response.json();
        if (!Array.isArray(payload)) throw new Error('The bed inventory response is invalid.');
        if (active) {
          setBeds(payload as BedDTO[]);
          setError(null);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Inventory refresh failed.');
      }
    };
    void refresh();
    const intervalId = window.setInterval(() => void refresh(), 15000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [token]);

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(APPROVED_API_ENDPOINTS.login, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) throw new Error('Invalid email or password.');
      const payload = (await response.json()) as LoginResponse;
      setToken(payload.access_token);
      setRole(payload.role);
      setPassword('');
      await loadBeds(payload.access_token);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const signOut = () => {
    setToken(null);
    setRole(null);
    setBeds([]);
    setPassword('');
  };

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Integrated Hospital Operations Digital Twin</p>
          <h1>OUJAI Operations</h1>
          <p className="subheading">Synthetic operational environment · MVP-1</p>
        </div>
        {token && (
          <div className="session">
            <span>{role}</span>
            <button type="button" className="secondary-button" onClick={signOut}>Sign out</button>
          </div>
        )}
      </header>

      {!token ? (
        <section className="login-card" aria-labelledby="login-title">
          <h2 id="login-title">Sign in</h2>
          <p>Use your approved OUJAI application account.</p>
          <form onSubmit={signIn}>
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            <button type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
          </form>
          {error && <p className="error" role="alert">{error}</p>}
        </section>
      ) : (
        <section className="inventory-section" aria-labelledby="inventory-title">
          <div className="section-heading">
            <div>
              <h2 id="inventory-title">Bed inventory</h2>
              <p>REST polling every 15 seconds · read-only approved API</p>
            </div>
            <span className="count-pill">{beds.length} beds visible</span>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <FloorMap2DFallback beds={beds} mode="2D" />
          <p className="footnote">Bed status is read from the approved database schema. Spatial coordinates and sensor telemetry are not part of this API.</p>
        </section>
      )}

      <footer className="app-footer">
        Synthetic Hospital Digital Twin — Academic Evaluation Only (No Real Patient Data)
      </footer>
    </main>
  );
}
