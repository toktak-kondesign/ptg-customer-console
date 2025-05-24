// types/permissions.d.ts (or interfaces/permissions.ts)

export interface PermissionItem {
  module_id: number;
  title: string;
  icon: string;
  link: string;
  parent_id: number;
  is_dropdown: 0 | 1; // Use union type for boolean-like numbers
  user_p_id: number;
  read_p: 0 | 1;
  add_p: 0 | 1;
  update_p: 0 | 1;
  delete_p: 0 | 1;
  items?: PermissionItem[]; // Nested items for dropdowns
}

export interface PermissionCategory {
  system_id: number;
  id: string;
  title: string;
  items: PermissionItem[];
}

// Type for the full API response containing categories
export interface ApiResponse {
  categories: PermissionCategory[];
}

export interface Permissions {
  read_p: 0 | 1;
  add_p: 0 | 1;
  update_p: 0 | 1;
  delete_p: 0 | 1;
}

// Type for the context value
export interface PermissionContextValue extends Permissions {
  loading: boolean;
  error: string | null;
}
