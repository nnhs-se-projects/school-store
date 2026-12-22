// Role names and ranks. This file has no server code, so client components
// (like the dashboard's nav links) can import it too. Looking up the signed-in
// user's role happens in app/lib/session.ts.

// Roles from least to most access. The numbers are the legacy app's
// "clearance" levels. See "Roles and authorization" in
// docs/next-port/architecture.md.
export const ROLE_RANK = {
  guest: 0, // not signed in
  visitor: 1, // signed in with any other Google account
  student: 2, // signed in with a STUDENT_EMAIL_DOMAIN account
  volunteer: 3, // on the staff list as a volunteer
  admin: 4, // on the staff list as an admin
} as const;

export type Role = keyof typeof ROLE_RANK;

// Only accounts whose email ends in exactly "@stu.naperville203.org" are students.
export const STUDENT_EMAIL_DOMAIN = 'stu.naperville203.org';

// Whether `role` has at least `minRole`. Roles are ranked, so an admin passes a
// 'volunteer' check.
export function hasRole(role: Role, minRole: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[minRole];
}
