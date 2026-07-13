// Workspace roles + the permission matrix (the "Standard preset").
//
// Owner       — full control of the workspace, including team + (future) billing.
// Admin       — everything except deleting the workspace / billing.
// Manager     — create/edit/publish posts and manage site settings; no team/billing.
// Developer   — posts + integration/API/embed setup; read-only on the team.
//
// Platform-level `superadmin` (User.role) is separate from these workspace roles.

export const ROLES = ["owner", "admin", "manager", "developer"] as const;
export type Role = (typeof ROLES)[number];

// Roles an owner/admin is allowed to *assign* to a member (never "owner").
export const ASSIGNABLE_ROLES = ["admin", "manager", "developer"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export type Capability =
  | "manage_posts" // create / edit / publish / delete posts
  | "create_sites" // add a new site to the workspace
  | "edit_sites" // rename / recolor / general site settings
  | "delete_sites" // remove a site and all its posts
  | "manage_integration" // embed snippet, API keys, verify, webhooks
  | "view_insights" // see the Insights (analytics) dashboards
  | "manage_analytics" // connect / disconnect analytics + ad data sources
  | "view_team" // see the members list
  | "manage_team" // invite / remove / change roles / suspend members
  | "delete_workspace"
  | "manage_billing";

const MATRIX: Record<Role, Capability[]> = {
  owner: [
    "manage_posts",
    "create_sites",
    "edit_sites",
    "delete_sites",
    "manage_integration",
    "view_insights",
    "manage_analytics",
    "view_team",
    "manage_team",
    "delete_workspace",
    "manage_billing",
  ],
  admin: [
    "manage_posts",
    "create_sites",
    "edit_sites",
    "delete_sites",
    "manage_integration",
    "view_insights",
    "manage_analytics",
    "view_team",
    "manage_team",
  ],
  manager: [
    "manage_posts",
    "create_sites",
    "edit_sites",
    "manage_integration",
    "view_insights",
    "manage_analytics",
  ],
  developer: [
    "manage_posts",
    "manage_integration",
    "view_insights",
    "manage_analytics",
    "view_team",
  ],
};

export function can(role: Role, capability: Capability): boolean {
  return MATRIX[role]?.includes(capability) ?? false;
}

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function isAssignableRole(value: string): value is AssignableRole {
  return (ASSIGNABLE_ROLES as readonly string[]).includes(value);
}

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  manager: "Manager",
  developer: "Developer",
};

export const ROLE_BLURB: Record<Role, string> = {
  owner: "Full control, including team and billing.",
  admin: "Everything except deleting the workspace or billing.",
  manager: "Write and publish posts, manage site settings.",
  developer: "Write posts and handle integration setup.",
};

// Badge class per role (uses the app's existing badge-* tokens).
export const ROLE_BADGE: Record<Role, string> = {
  owner: "badge-green",
  admin: "badge-sky",
  manager: "badge-amber",
  developer: "badge-zinc",
};
