// Types for CS_lineSetting feature

export interface LineSettings {
  company_id: string;
  lineOaId: string;
  ChannelAccessToken: string;
  LIFFID: string;
  LIFFURL: string;
  created_at: string;
  updated_at: string;
}
export interface LineSettingsUpdatePayload {
  lineOaId: string;
  ChannelAccessToken: string;
  LIFFID: string;
  LIFFURL: string;
}
export interface statusCount {
  LineStatus: number | null;
  count: number;
}
export interface Customer {
  running_no: number;
  firstname: string;
  lastname: string;
  phonenumber: string;
  LineStatus: number | null;
  Verified_At: string | null;
  Verified_At_thai: string | null;
}

export type LineStatusFilter = '' | 0 | 1; // '' = all, 0 = linked, 1 = not linked

export interface PageState {
  settings: LineSettings | null;
  stats: statusCount[] | null;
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
