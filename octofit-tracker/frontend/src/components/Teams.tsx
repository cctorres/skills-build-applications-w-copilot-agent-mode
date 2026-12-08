import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = { _id?: string; name: string; mascot?: string; members: unknown[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch(() => setError('Unable to load teams'))
      .finally(() => setLoading(false));
  }, []);
  return <section className="card h-100"><div className="card-body"><h2 className="h4">Teams</h2><p>Manage teams and members.</p>
    {loading && <p role="status">Loading teams...</p>}
    {!loading && error && <p role="alert">{error}</p>}
    {!loading && !error && teams.length === 0 && <p>No teams available.</p>}
    {!loading && !error && teams.length > 0 && <ul className="list-group">{teams.map((team, index) =>
      <li className="list-group-item" key={team._id ?? `${team.name}-${index}`}><strong>{team.name}</strong>{team.mascot ? ` - ${team.mascot}` : ''}<br />Members: {team.members.map((member) => typeof member === 'object' && member && 'name' in member ? String((member as { name: string }).name) : String(member)).join(', ') || 'None'}</li>
    )}</ul>}
  </div></section>;
}
