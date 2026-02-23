// Types for CS_lineSetting feature

export interface LineSettings {
  company_id: string;
  company_name: string;
  line_status: 'connected' | 'not_connected';
  channel_access_token: string;
  channel_access_token_masked: string;
  liff_id: string;
  liff_url: string;
  updated_at: string;
}

export interface LineSettingsUpdatePayload {
  channel_access_token: string;
  liff_id: string;
  liff_url: string;
}

export interface LineStats {
  total_customers: number;
  linked: number;
  not_linked: number;
  last_sync: string;
}

export interface Customer {
  id: string | number;
  name: string;
  phone: string;
  plate: string;
  line_user_id: string | null;
  verified_at: string | null;
}

export type LineStatusFilter = 'all' | 'linked' | 'not_linked';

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
