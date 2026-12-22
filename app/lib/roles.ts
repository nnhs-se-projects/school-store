// Role names and ranks. This file has no server code, so client components
// (like the dashboard's nav links) can import it too. Looking up the signed-in
// user's role happens in app/lib/session.ts.

// Roles from least to most access. The numbers are the legacy app's
// "clearance" levels. See "Roles and authorization" in
// docs/next-port/architecture.md.
export const ROLE_RANK = {
  guest: 0, // not signed in
  visitor: 1, // signed in with any other Google account
  student: 2, // signed in with a district account (ORDERING_EMAIL_DOMAINS): students and teachers
  volunteer: 3, // on the staff list as a volunteer
  admin: 4, // on the staff list as an admin
} as const;

export type Role = keyof typeof ROLE_RANK;

// Accounts whose email domain is exactly one of these get the "student" role,
// which can order. As in the legacy app, that includes teachers. A suffix match
// would also accept look-alike domains such as "notstu.naperville203.org".
export const ORDERING_EMAIL_DOMAINS = [
  'stu.naperville203.org', // students
  'naperville203.org', // teachers and staff
];

// Whether `role` has at least `minRole`. Roles are ranked, so an admin passes a
// 'volunteer' check.
export function hasRole(role: Role, minRole: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[minRole];
}
