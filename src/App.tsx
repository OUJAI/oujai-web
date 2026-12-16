import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { APPROVED_API_ENDPOINTS } from './services/apiClient';
import { BedDTO } from './types/oujai';
import { FloorMapView } from './features/map3d/FloorMapView';
import { SYNTHETIC_SAMPLE_BEDS } from './features/map3d/syntheticSampleBeds';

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
  const [previewMode, setPreviewMode] = useState(false);
  const [mapMode, setMapMode] = useState<'3D' | '2D'>('3D');
  const [selectedBedId, setSelectedBedId] = useState<number | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const visibleBeds = previewMode ? SYNTHETIC_SAMPLE_BEDS : beds;
  const selectedBed = useMemo(
    () => visibleBeds.find((bed) => bed.bed_id === selectedBedId) ?? null,
    [visibleBeds, selectedBedId],
  );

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
    setLastRefreshedAt(new Date().toLocaleTimeString());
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
          setLastRefreshedAt(new Date().toLocaleTimeString());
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
    setPreviewMode(false);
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
    setSelectedBedId(null);
    setLastRefreshedAt(null);
    setPreviewMode(false);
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
        {(token || previewMode) && (
          <div className="session">
            <span>{previewMode ? 'Local Preview (Synthetic)' : role}</span>
            <button type="button" className="secondary-button" onClick={signOut}>
              {previewMode ? 'Exit preview' : 'Sign out'}
            </button>
          </div>
        )}
      </header>

      {!token && !previewMode ? (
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
          <div className="preview-divider">
            <button
              type="button"
              className="secondary-button preview-button"
              onClick={() => {
                setError(null);
                setSelectedBedId(null);
                setPreviewMode(true);
              }}
            >
              Preview 3D / 2D Map (Synthetic Sample)
            </button>
          </div>
        </section>
      ) : (
        <section className="inventory-section" aria-labelledby="inventory-title">
          <div className="section-heading">
            <div>
              <h2 id="inventory-title">Hospital Floor Digital Twin</h2>
              <p>
                {previewMode
                  ? 'Synthetic local preview (30-bed MVP-1 baseline) · not connected to live backend API'
                  : `REST polling every 15 seconds · Last refreshed: ${lastRefreshedAt ?? '—'}`}
              </p>
            </div>
            <div className="toolbar-actions">
              <div className="view-toggle" role="group" aria-label="Map view mode">
                <button
                  type="button"
                  className={mapMode === '3D' ? 'toggle-active' : 'secondary-button'}
                  onClick={() => setMapMode('3D')}
                >
                  3D Map
                </button>
                <button
                  type="button"
                  className={mapMode === '2D' ? 'toggle-active' : 'secondary-button'}
                  onClick={() => setMapMode('2D')}
                >
                  2D Board
                </button>
              </div>
              <span className="count-pill">{visibleBeds.length} beds visible</span>
            </div>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <FloorMapView
            beds={visibleBeds}
            mode={mapMode}
            selectedBedId={selectedBedId}
            onSelectBed={setSelectedBedId}
          />
          {selectedBed && (
            <aside className="selected-bed-card" aria-label="Selected bed summary">
              <strong>{selectedBed.bed_code}</strong>
              <span>Department: {selectedBed.department_code}</span>
              <span>Room: {selectedBed.room_number}</span>
              <span>Floor: {selectedBed.floor}</span>
              <span>Status: {selectedBed.status}</span>
            </aside>
          )}
          <p className="footnote">Bed status is read from the approved operational schema. Non-clinical operational state only.</p>
        </section>
      )}

      <footer className="app-footer">
        Synthetic Hospital Digital Twin — Academic Evaluation Only (No Real Patient Data)
      </footer>
    </main>
  );
}
