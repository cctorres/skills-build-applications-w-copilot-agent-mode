import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid activity');
  const data = input as Record<string, unknown>;
  if (!isObjectId(data.userId) || !isObjectId(data.teamId)) throw httpError(400, 'Invalid user or team id');
  if (typeof data.type !== 'string' || !data.type.trim()) throw httpError(400, 'Activity type is required');
  if (typeof data.minutes !== 'number' || !Number.isFinite(data.minutes) || data.minutes <= 0) {
    throw httpError(400, 'Minutes must be a positive number');
  }
  const [user, team] = await Promise.all([
    User.findById(data.userId),
    Team.findById(data.teamId),
  ]);
  if (!user || !team) throw httpError(404, 'User or team not found');
  return Activity.create({
    user: user._id,
    team: team._id,
    type: data.type.trim(),
    minutes: data.minutes,
    points: data.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid team');
  const data = input as Record<string, unknown>;
  if (typeof data.name !== 'string' || !data.name.trim()) throw httpError(400, 'Team name is required');
  if (typeof data.mascot !== 'string' || !data.mascot.trim()) throw httpError(400, 'Team mascot is required');
  const rawMembers = data.members ?? [];
  if (!Array.isArray(rawMembers)) throw httpError(400, 'Team members must be an array');
  if (!rawMembers.every(isObjectId)) throw httpError(400, 'Invalid member id');
  const members = await User.find({ _id: { $in: rawMembers } }).select('_id');
  if (members.length !== new Set(rawMembers).size) throw httpError(404, 'One or more members were not found');
  const team = await Team.create({ name: data.name.trim(), mascot: data.mascot.trim(), members: members.map((member) => member._id) });
  await User.updateMany({ _id: { $in: members.map((member) => member._id) } }, { $set: { team: team._id } });
  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map((entry) => entry._id) } }).lean();
  const byId = new Map(teams.map((team) => [team._id.toString(), team.name]));
  return totals
    .map((entry) => ({
      teamName: byId.get(entry._id.toString()) ?? 'Unknown team',
      totalPoints: entry.totalPoints,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.toLowerCase() });
  if (!user) throw httpError(404, 'User not found');
  let focus = user.fitnessGoal;
  if (!['endurance', 'strength', 'mobility'].includes(focus)) {
    const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
    if (recentActivity?.type === 'strength') focus = 'strength';
    else if (recentActivity?.type === 'run' || recentActivity?.type === 'cycle') focus = 'endurance';
  }
  const workout = await Workout.findOne({ focus }).lean();
  if (!workout) return [];
  const reason = focus === 'strength'
    ? 'Matches your strength activity pattern.'
    : focus === 'endurance'
      ? 'Matches your endurance and running activity pattern.'
      : 'Matches your fitness goal and activity pattern.';
  return [{ ...workout, reason }];
}

export { User };
