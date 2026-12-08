// Demo users for the "Switch user" menu.
// They are inserted into the database by supabase/sql/002_demo_users.sql,
// and the seed data (004_seed_data.sql) uses the same ids.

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