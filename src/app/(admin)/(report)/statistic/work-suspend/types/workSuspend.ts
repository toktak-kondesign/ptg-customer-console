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
  serviceReq_id: string;
  type_name?: string;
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
  year: number;
  yearTh: number;
  month: number;
  monthTh: string;
  month_name: string;
  total_jobs: number;
  AllTypes1: number;
  AllTypes2: number;
  Witting: number;
  WittingTypes1: number;
  WittingTypes2: number;
  TotalDowntime: string;
  AvgDowntime: string;
  workOrderSuspendRate: string;
  SuspendedOrders: number;
  [key: string]: string | number | boolean | null | undefined;
}
export interface YearDataApiProps {
  total: number;
  perPage: string;
  page: string;
  data: YearDataProps[];
}
export interface YearDataProps {
  id: string;
  year: number;
  yearTh: number;
  total_jobs: number;
  AllTypes1: number;
  AllTypes2: number;
  Witting: number;
  WittingTypes1: number;
  WittingTypes2: number;
  TotalDowntime: string;
  AvgDowntime: string;
  workOrderSuspendRate: string;
  SuspendedOrders: number;
  [key: string]: string | number | boolean | null | undefined;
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

// ===== Search Monthly =====
export interface SearchMonthParams {
    year: number;
    repair_type: string;
    equipment_id: string;
}
export interface SearchYearParams {
    startYear: number;
    endYear: number;
    repair_type: string;
    equipment_id: string;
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