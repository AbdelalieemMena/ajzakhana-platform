// College-scoped discovery: which rooms a student is allowed to *see exist*.
//
// Seeing is not joining. Ajzakhana's growth model is your own cohort, not
// strangers, and open join-requests were rejected deliberately — so a
// suggestion carries no invite code and changes nothing about who may enter a
// room. Entry stays exactly where it was: the invite code.
//
// Scope is strictly the same college. Department and academic year only narrow
// what is already inside it, and only while narrowing leaves something to show.

export type DiscoveryScope = {
  college: string;
  department: string;
  academicYear: string;
};

export type DiscoveryNarrowing = "college" | "department" | "year";

export function normalizeScopeValue(value: string | null | undefined) {
  return (value ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

export function sameScopeValue(left: string | null | undefined, right: string | null | undefined) {
  const a = normalizeScopeValue(left);
  const b = normalizeScopeValue(right);
  return a.length > 0 && a === b;
}

export function isSameCollege(viewer: DiscoveryScope, candidate: DiscoveryScope) {
  return sameScopeValue(viewer.college, candidate.college);
}

// Narrows as far as it can without emptying the list: department first, then
// year. A narrower scope that returns nothing is worse than a broader one that
// returns classmates, so each step is taken only if it leaves rooms behind.
export function narrowSuggestions<T extends { scope: DiscoveryScope }>(
  viewer: DiscoveryScope,
  candidates: readonly T[]
): { rooms: T[]; narrowedBy: DiscoveryNarrowing } {
  const college = candidates.filter((candidate) => isSameCollege(viewer, candidate.scope));
  const byDepartment = college.filter((candidate) => sameScopeValue(viewer.department, candidate.scope.department));
  if (!byDepartment.length) return { rooms: college, narrowedBy: "college" };
  const byYear = byDepartment.filter((candidate) => sameScopeValue(viewer.academicYear, candidate.scope.academicYear));
  if (!byYear.length) return { rooms: byDepartment, narrowedBy: "department" };
  return { rooms: byYear, narrowedBy: "year" };
}

export function describeNarrowing(narrowedBy: DiscoveryNarrowing, scope: DiscoveryScope) {
  if (normalizeScopeValue(scope.college) === "خريج") {
    if (narrowedBy === "college") return "مجتمع الخريجين";
    return `مجال ${scope.department}`;
  }
  if (narrowedBy === "year") return `${scope.department} · ${scope.academicYear}`;
  if (narrowedBy === "department") return scope.department;
  return scope.college;
}
