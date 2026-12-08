import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => setRankings(data.leaderboard))
      .catch(() => setError('Unable to load leaderboard'))
      .finally(() => setLoading(false));
  }, []);
  return <section className="card h-100"><div className="card-body"><h2 className="h4">Leaderboard</h2><p>Compare team point totals.</p>
    {loading && <p role="status">Loading leaderboard...</p>}
    {!loading && error && <p role="alert">{error}</p>}
    {!loading && !error && rankings.length === 0 && <p>No leaderboard rankings yet.</p>}
    {!loading && !error && rankings.length > 0 && <ol className="list-group list-group-numbered">{rankings.map((ranking, index) =>
      <li className="list-group-item" key={`${ranking.teamName}-${index}`}><strong>{ranking.teamName}</strong> - {ranking.totalPoints} points</li>
    )}</ol>}
  </div></section>;
}
