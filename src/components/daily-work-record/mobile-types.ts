export type RepairRequest = {
  serviceReq_id: string;
  ticket_no: string;
  engineerName?: string;
  foremanName?: string;
  problem_detail?: string;
  project_id?: string | number | null;
  fullAddress?: string;
};

export type DailyWorkRow = {
  work_id: string;
  ticket_no?: string;
  Pj_ticket_no: string;
  PjserviceReq_id?: string;
  work_date?: string;
  create_date?: string;
  estimate_start_time?: string;
  estimate_end_time?: string;
  estimate_work_time?: string | number;
  work_time?: string;
  work_status?: number | string;
  work_statusName?: string;
  projectStatus_id?: number | string | null;
  project_name?: string;
  problem_detail?: string;
  fullAddress?: string;
  work_type?: string | number;
};

export type Technician = {
  running_no: number;
  laborWork_id?: string | number;
  selected?: boolean;
  full_name: string;
  labor_costs?: string;
  start_time?: string;
  end_time?: string;
  start_ot_time?: string;
  end_ot_time?: string;
  working_hours?: string;
  labor_costs_day?: string;
  salary?: string;
  start_card_time?: string;
  end_card_time?: string;
  moneyLevel?: string;
  minInLate?: string;
  minOutBefor?: string;
  shiftTimeIn?: string;
  shiftTimeOut?: string;
};

export type WorkItem = {
  running_no?: number;
  workList_id?: string;
  cate_id: number | string;
  progress: number | string;
  description?: string;
  units?: string;
  work_qty?: number | string;
  afterWork_image_array?: string[];
};

export type WorkDetail = {
  work_date?: string;
  create_date?: string;
  estimate_start_time?: string;
  estimate_end_time?: string;
  estimate_work_time?: string | number;
  work_time?: string;
  work_type?: string | number;
  weather?: number | string;
  preOperation_image_array?: string[];
  technicians?: Technician[];
  workRecordsList?: WorkItem[];
};

export type SelectOption = {
  id: string;
  text: string;
  option?: {
    quantity?: number | string;
    unit?: string;
  };
};

export type DailyWorkSearchOption = {
  id: string;
  label: string;
};

export type MobileRepairOption = {
  serviceReq_id: string;
  ticket_no: string;
  project_id?: string | number | null;
  projectStatus_id?: string | number | null;
  problem_detail?: string;
  fullAddress?: string;
  project_name?: string;
  projectName?: string;
};

export type MobileData = {
  context: {
    repairId: string;
    repairCode: string;
    scope?: "all";
    workId?: string;
    projectName?: string;
    workTitle?: string;
    fullAddress?: string;
  };
  repair: RepairRequest;
  record: DailyWorkRow | null;
  records?: DailyWorkRow[];
  recordDetail: WorkDetail | null;
  technicians?: Technician[];
  repairOptions?: MobileRepairOption[];
  dailyWorkOptions?: DailyWorkSearchOption[];
  suppliers?: SelectOption[];
  categories?: SelectOption[];
};
