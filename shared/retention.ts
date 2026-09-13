const DAY_MS = 24 * 60 * 60 * 1000;

export function isSignedInWithinDays(lastSignedIn: Date, days: number, now = new Date()) {
  return lastSignedIn.getTime() >= now.getTime() - days * DAY_MS;
}

export function isUniversityWeeklyActive(input: {
  lastSignedIn: Date;
  hasAcademicProfile: boolean;
  now?: Date;
}) {
  return input.hasAcademicProfile && isSignedInWithinDays(input.lastSignedIn, 7, input.now);
}

export function isUniversityWeeklyReturner(input: {
  lastSignedIn: Date;
  createdAt: Date;
  hasAcademicProfile: boolean;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  if (!isUniversityWeeklyActive({ ...input, now })) return false;
  return input.createdAt.getTime() < now.getTime() - 7 * DAY_MS;
}
