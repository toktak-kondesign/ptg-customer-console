// Types for CS_lineSetting feature

export interface LineSettings {
  company_id: string;
  ChannelAccessToken: string;
  LIFFID: string;
  LIFFURL: string;
  created_at: string;
  updated_at: string;
}
export interface LineSettingsUpdatePayload {
  ChannelAccessToken: string;
  LIFFID: string;
  LIFFURL: string;
}
export interface LineStats {
  total_customers: number;
  linked: number;
  not_linked: number;
  last_sync: string;
}
export interface Customer {
  running_no: number;
  firstname: string;
  lastname: string;
  phonenumber: string;
  LineStatus: string | null;
  Verified_At: string | null;
  Verified_At_thai: string | null;
}

export type LineStatusFilter = '' | 0 | 1; // '' = all, 0 = linked, 1 = not linked

export interface PageState {
  settings: LineSettings | null;
  stats: LineStats | null;
  customers: Customer[];
  search: string;
  statusFilter: LineStatusFilter;
  page: number;
  perPage: number;
  totalCount: number;
  loading: boolean;
  settingsLoading: boolean;
}

export interface UIState {
  isQRModalOpen: boolean;
  qrUrl: string;
  selectedCustomer: Customer | null;
  isResendModalOpen: boolean;
}
