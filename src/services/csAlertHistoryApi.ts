import callApi, { API_BASE_URL } from "@/services/api";

export type SortDirection = "asc" | "desc";

export interface VehicleReceiptHistoryRow {
  csServiceReq_date?: string;
  csServiceReq_date_th?: string;
  csServiceReq_id?: string;
  csTicket_no?: string;
  action_name?: string;
  serviceStatus_name?: string;
  quotation?: string;
  quotation_id?: string;
  user_prefix_name?: string;
  user_firstName_th?: string;
  user_lastName_th?: string;
  total_amount?: number;
  xVehicleID_c?: string;
  EquipDescription?: string;
  Brand?: string;
  xBrand_c?: string;
  csServiceReqStatus_id?: number;
  nextservicedate_th?: string;
  ticket_no?: string;
  current_mileage?: number;
}

export interface VehicleReceiptHistoryListResponse {
  data: VehicleReceiptHistoryRow[];
  total: number;
  page: number;
  pageSize: number;
}

export async function fetchVehicleReceiptHistoryList(params: {
  running_no: number;
  page: number;
  perPage: number;
  order?: string;
  sort?: SortDirection;
}): Promise<VehicleReceiptHistoryListResponse> {
  const query = new URLSearchParams({
    running_no: String(params.running_no),
    page: String(params.page),
    perPage: String(params.perPage),
    order: params.order ?? "running_no",
    sort: params.sort ?? "desc",
  });

  return callApi<VehicleReceiptHistoryListResponse>(
    `${API_BASE_URL}/v1/CustomerService/vehicle-receipt/csAlert-Detail-History?${query.toString()}`,
  );
}
