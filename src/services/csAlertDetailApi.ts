import callApi, { API_BASE_URL } from "@/services/api";

export interface CSAlertDetailCustomer {
  posCustomer_code: string;
  posCustomer_name: string;
  posCustomer_phone: string;
  posCustomer_email: string;
}

export interface CSAlertDetailEquipment {
  EquipID: string;
  Description: string;
  Brand: string;
  Model: string;
  equipType_code: string;
  xBrand_c: string;
  xVehicleID_c: string;
  xColor_c: string;
  color_name: string;
  type_name: string;
  carType_name: string;
}

export interface CSAlertDetailResponse {
  Customer: CSAlertDetailCustomer;
  Equipment: CSAlertDetailEquipment;
}

export async function fetchCSAlertDetail(runningNo: number): Promise<CSAlertDetailResponse> {
    const running_no = String(runningNo);
  return callApi<CSAlertDetailResponse>(
    `${API_BASE_URL}/v1/CustomerService/csAlert-Detail/${running_no}`,
  );
}
