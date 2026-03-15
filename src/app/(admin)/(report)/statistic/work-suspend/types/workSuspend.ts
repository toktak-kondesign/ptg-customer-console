export interface TabNavigationProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

// ===== Day =====
export interface DayDataApiProps { 
  total: number;
  perPage: string;
  page: string;
  data: DayDataProps[];
  summary: {
    SuspendedOrders: number;
    TotalDowntime: string;
    TotalOrders: number;
  }
}
export interface DayDataProps {
  id: string;
  ticket_no_assign: string;
  serviceReq_date: string;
  EquipDetail: string;
  problem_detail: string;
  suspend_StartDate: string;
  suspend_EndDate: string;
  total_time: string;
  suspend_remark: string;
  approve_status: string;
  approve_reason: string;
  suspend_remark_id: string;
  staff_name: string;
  create_by_name: string;
  serviceStatus_id: string;
  serviceStatus_name: string;
}

export interface FetchDayParams {
  page: number;
  perPage: number;
  order: string;
  sort: string;
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  repair_type?: string;
  equipment_id?: string;
  suspend_remark_id?: string;
  staff_id?: string;
  is_suspend_EndDate?: boolean;
}

// ===== Monthly =====
export interface MonthlyDataApiProps {
  total: number;
  perPage: string;
  page: string;
  data: MonthlyDataProps[];
}
export interface MonthlyDataProps {
  id: string;
  rowNum: number;
  year: number;
  month: number;
  month_name: string;
  total_jobs: number;
  pending_jobs: number;
  total_minutes: number;
  avg_minutes: number;
  total_time: string;
  avg_time: string;
  [key: string]: string | number | boolean | null | undefined;
}

// ===== Yearly =====
export interface YearlyDataApiProps {
  total: number;
  perPage: string;
  page: string;
  data: YearlyDataProps[];
}
export interface YearlyDataProps {
  id: string;
  year: string;
  total_tickets: number;
  total_suspend_days: string;
  avg_suspend_days_per_month: string;
  most_suspended_equip: string;
  approve_rate: string;
  still_suspending: number;
}
export interface SearchDayParams {
    startDate: string;
    endDate: string;
    repair_type: string;
    equipment_id: string;
  suspend_remark_id: string;
  staff_id: string;
  is_suspend_EndDate: boolean;
}

export interface RepairType {
    id: string;
    text: string;
    is_flagtype: number;
}
export interface select2Option {
    id: string;
  text: string;
  option?: {
    Description?: string;
    xVehicleID_c?: string;
  };
}