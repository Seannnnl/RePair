// Seeded demo users for the "Switch user" menu (SPEC §8).
// They are inserted into the database by supabase/sql/002_demo_users.sql.
// Person B: use these same ids in the seed data (task B2), e.g. Aisha's laptop request.

export interface DemoUser {
  id: string;
  name: string;
  role: string;
}

export const DEMO_USERS: readonly DemoUser[] = [
  { id: "00000000-0000-4000-8000-000000000001", name: "Ben", role: "Giver" },
  { id: "00000000-0000-4000-8000-000000000002", name: "Aisha", role: "Requester" },
];

export const isDemoUser = (id: string): boolean => DEMO_USERS.some((u) => u.id === id);