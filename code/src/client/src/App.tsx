/**
 * Team Outing Planner — React Client
 * DocumentDB edition: identical UX to dlms-sample-pg client.
 */
import React, { useEffect, useState } from 'react';

const API = '/api/docs/teamOutings';
const SEARCH_API = '/api/docs/teamOutings/search';

interface Outing {
  id: string;
  state: string;
  owner?: { name: string; email: string };
  dateCreated?: number;
  title?: string;
  description?: string;
  location?: string;
  proposedDate?: string;
  estimatedCost?: number;
}

interface ApiResponse {
  count: number;
  items: Outing[];
}

function stateColor(state: string): string {
  const colors: Record<string, string> = {
    draft: '#6c757d', submitted: '#0d6efd', approved: '#198754',
    rejected: '#dc3545', completed: '#0dcaf0', cancelled: '#adb5bd',
  };
  return colors[state] ?? '#6c757d';
}

export default function App() {
  const [outings, setOutings] = useState<Outing[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState<Outing[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '', description: '', location: '', proposedDate: '', estimatedCost: '',
  });

  const headers = { 'Content-Type': 'application/json' };

  async function fetchOutings() {
    setLoading(true);
    try {
      const r = await fetch(API, { headers });
      const data: ApiResponse = await r.json();
      setOutings(data.items ?? []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQ.trim()) { setSearchResults(null); return; }
    setLoading(true);
    try {
      const r = await fetch(`${SEARCH_API}?q=${encodeURIComponent(searchQ)}`, { headers });
      if (r.status === 501) {
        setError('Full-text search requires OpenSearch. Set OPENSEARCH_ENDPOINT in your .env file.');
        setSearchResults(null);
        return;
      }
      const data = await r.json();
      setSearchResults((data.hits ?? []).map((h: any) => ({ id: h._id, ...h._source })));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch(API, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          location: form.location,
          proposedDate: form.proposedDate,
          estimatedCost: parseFloat(form.estimatedCost) || 0,
        }),
      });
      setForm({ title: '', description: '', location: '', proposedDate: '', estimatedCost: '' });
      setShowForm(false);
      await fetchOutings();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleTransition(id: string, toState: string) {
    setLoading(true);
    try {
      await fetch(`${API}/${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: toState }),
      });
      await fetchOutings();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchOutings(); }, []);

  const displayed = searchResults ?? outings;

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 900, margin: '0 auto', padding: 24 }}>
      <h1 style={{ color: '#1a1a2e' }}>🏖️ Team Outing Planner</h1>
      <p style={{ color: '#555' }}>
        <em>Powered by DLMS · DocumentDB Edition</em>
      </p>

      {error && (
        <div style={{ background: '#fff3cd', border: '1px solid #ffc107', borderRadius: 6, padding: '12px 16px', marginBottom: 16, color: '#664d03' }}>
          ⚠️ {error}
          <button onClick={() => setError('')} style={{ marginLeft: 12, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
        </div>
      )}

      {/* Search bar */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        <input
          value={searchQ}
          onChange={e => setSearchQ(e.target.value)}
          placeholder="Search outings (requires OpenSearch)…"
          style={{ flex: 1, padding: '8px 12px', borderRadius: 6, border: '1px solid #ccc', fontSize: 14 }}
        />
        <button type="submit" style={{ padding: '8px 16px', borderRadius: 6, background: '#0d6efd', color: '#fff', border: 'none', cursor: 'pointer' }}>
          Search
        </button>
        {searchResults && (
          <button type="button" onClick={() => { setSearchResults(null); setSearchQ(''); }}
            style={{ padding: '8px 16px', borderRadius: 6, background: '#6c757d', color: '#fff', border: 'none', cursor: 'pointer' }}>
            Clear
          </button>
        )}
      </form>

      {/* Action bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ color: '#555', fontSize: 14 }}>
          {searchResults ? `${searchResults.length} search result(s)` : `${outings.length} outing(s)`}
        </span>
        <button onClick={() => setShowForm(!showForm)}
          style={{ padding: '8px 18px', borderRadius: 6, background: '#198754', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
          + New Outing
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <form onSubmit={handleCreate} style={{ background: '#f8f9fa', border: '1px solid #dee2e6', borderRadius: 8, padding: 20, marginBottom: 24 }}>
          <h3 style={{ marginTop: 0 }}>New Team Outing</h3>
          {(['title', 'description', 'location', 'proposedDate', 'estimatedCost'] as const).map(field => (
            <div key={field} style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 13, textTransform: 'capitalize' }}>
                {field.replace(/([A-Z])/g, ' $1')}
              </label>
              <input
                type={field === 'proposedDate' ? 'date' : field === 'estimatedCost' ? 'number' : 'text'}
                value={form[field]}
                onChange={e => setForm({ ...form, [field]: e.target.value })}
                required={field === 'title'}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #ccc', fontSize: 14, boxSizing: 'border-box' }}
              />
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" style={{ padding: '8px 20px', borderRadius: 6, background: '#0d6efd', color: '#fff', border: 'none', cursor: 'pointer' }}>
              Create Draft
            </button>
            <button type="button" onClick={() => setShowForm(false)}
              style={{ padding: '8px 20px', borderRadius: 6, background: '#6c757d', color: '#fff', border: 'none', cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Outing cards */}
      {loading && <p style={{ color: '#555' }}>Loading…</p>}
      {displayed.map(o => (
        <div key={o.id} style={{ border: '1px solid #dee2e6', borderRadius: 8, padding: 20, marginBottom: 16, background: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ margin: '0 0 4px' }}>{o.title ?? o.id}</h3>
              <span style={{
                display: 'inline-block', padding: '2px 10px', borderRadius: 12,
                background: stateColor(o.state), color: '#fff', fontSize: 12, fontWeight: 600,
              }}>
                {o.state}
              </span>
            </div>
            <span style={{ color: '#aaa', fontSize: 12 }}>
              {o.owner?.name ?? 'Unknown'} · {o.proposedDate ?? ''}
            </span>
          </div>
          {o.description && <p style={{ color: '#555', margin: '12px 0 4px', fontSize: 14 }}>{o.description}</p>}
          {o.location && <p style={{ color: '#777', margin: '4px 0', fontSize: 13 }}>📍 {o.location}</p>}
          {o.estimatedCost !== undefined && (
            <p style={{ color: '#777', margin: '4px 0', fontSize: 13 }}>💰 ${o.estimatedCost.toLocaleString()}</p>
          )}

          {/* State action buttons */}
          <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
            {o.state === 'draft' && (
              <button onClick={() => handleTransition(o.id, 'submitted')}
                style={{ padding: '6px 14px', borderRadius: 6, background: '#0d6efd', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                Submit for Approval
              </button>
            )}
            {o.state === 'submitted' && (
              <>
                <button onClick={() => handleTransition(o.id, 'approved')}
                  style={{ padding: '6px 14px', borderRadius: 6, background: '#198754', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                  Approve
                </button>
                <button onClick={() => handleTransition(o.id, 'rejected')}
                  style={{ padding: '6px 14px', borderRadius: 6, background: '#dc3545', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                  Reject
                </button>
                <button onClick={() => handleTransition(o.id, 'draft')}
                  style={{ padding: '6px 14px', borderRadius: 6, background: '#6c757d', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                  Return to Draft
                </button>
              </>
            )}
            {o.state === 'approved' && (
              <>
                <button onClick={() => handleTransition(o.id, 'completed')}
                  style={{ padding: '6px 14px', borderRadius: 6, background: '#0dcaf0', color: '#000', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                  Mark Complete
                </button>
                <button onClick={() => handleTransition(o.id, 'cancelled')}
                  style={{ padding: '6px 14px', borderRadius: 6, background: '#6c757d', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                  Cancel
                </button>
              </>
            )}
            {o.state === 'rejected' && (
              <button onClick={() => handleTransition(o.id, 'draft')}
                style={{ padding: '6px 14px', borderRadius: 6, background: '#6c757d', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                Return to Draft
              </button>
            )}
          </div>
        </div>
      ))}

      {displayed.length === 0 && !loading && (
        <div style={{ textAlign: 'center', color: '#aaa', padding: 48 }}>
          No outings found. Click <strong>+ New Outing</strong> to get started.
        </div>
      )}
    </div>
  );
}
