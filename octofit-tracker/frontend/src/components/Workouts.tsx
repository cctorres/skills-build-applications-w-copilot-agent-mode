import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = { _id?: string; title: string; reason: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ suggestions: Suggestion[] }>(`/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`)
      .then((data) => setSuggestions(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions'))
      .finally(() => setLoading(false));
  }, []);
  return <section className="card h-100"><div className="card-body"><h2 className="h4">Workout suggestions</h2><p>Recommend workouts from activity patterns.</p>
    {loading && <p role="status">Loading workout suggestions...</p>}
    {!loading && error && <p role="alert">{error}</p>}
    {!loading && !error && suggestions.length === 0 && <p>No workout suggestions available.</p>}
    {!loading && !error && suggestions.length > 0 && <ul className="list-group">{suggestions.map((suggestion, index) =>
      <li className="list-group-item" key={suggestion._id ?? `${suggestion.title}-${index}`}><strong>{suggestion.title}</strong><br />{suggestion.reason}</li>
    )}</ul>}
  </div></section>;
}
