export type Role = "admin" | "editor" | "viewer";
export const ROLES: Role[] = ["admin", "editor", "viewer"];
export const ROLE_NAME: Record<Role, string> = { admin: "מנהל", editor: "עורך", viewer: "צופה" };
export type Me = { email: string; name: string; role: Role };
export type Member = Me & { fixed: boolean; lastSeen: number | null };

export const canEdit = (r: Role) => r !== "viewer";
/** Managers remove anything; editors only what they created themselves. */
export const canDelete = (me: Me, createdBy: string) => me.role === "admin" || (me.role === "editor" && me.email === createdBy);
