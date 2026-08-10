import callApi, { API_BASE_URL } from '@/services/api';

export interface RepairServiceProblemInput {
  problemDetail: string;
  actualMileage: string | number | null | undefined;
  latestMileage: string | number | null | undefined;
  workingHours: string | number | null | undefined;
  equipmentId: string;
  repairTypeId: string;
  repairListIds: string[];
  files?: File[];
  existingServiceRequestListId?: string | null;
}

export interface RepairServiceReference {
  planId?: string | number | null;
  eventId?: string | number | null;
  settingId?: string | number | null;
  customerServiceId?: string | number | null;
}

export interface SubmitRepairServiceRecordInput {
  requestDate: string;
  reference: RepairServiceReference;
  problems: RepairServiceProblemInput[];
  deletedProblemIds?: string[];
}

export interface RepairServiceValidationInput {
  requestDate: string;
  repairTypeId: string;
  equipmentId: string;
  flagType: string | number | null | undefined;
  actualMileage: string | number | null | undefined;
  workingHours: string | number | null | undefined;
  problemDetail: string;
  repairListIds: string[];
}

export interface RepairServiceValidationErrors {
  requestDate?: string;
  repairType?: string;
  equipment?: string;
  actualMileage?: string;
  workingHours?: string;
  problemDetail?: string;
}

const appendReference = (
  formData: FormData,
  key: string,
  value: string | number | null | undefined,
) => {
  if (value === undefined || value === null || String(value).trim() === '') return;
  formData.append(key, String(value));
};

export const validateRepairServiceProblem = ({
  requestDate,
  repairTypeId,
  equipmentId,
  flagType,
  actualMileage,
  workingHours,
  problemDetail,
  repairListIds,
}: RepairServiceValidationInput): RepairServiceValidationErrors => {
  const errors: RepairServiceValidationErrors = {};

  if (!requestDate) errors.requestDate = 'กรุณาระบุวันที่ต้องการเข้ารับบริการ';
  if (!repairTypeId) errors.repairType = 'กรุณาเลือกประเภท';
  if (!equipmentId) errors.equipment = 'กรุณาเลือกอุปกรณ์';
  if (String(flagType ?? '') === '1' && (!actualMileage || Number(actualMileage) <= 0)) {
    errors.actualMileage = 'กรุณาระบุเลขไมล์ปัจจุบันที่มากกว่า 0';
  }
  if (String(flagType ?? '') === '2' && !workingHours) {
    errors.workingHours = 'กรุณาระบุชั่วโมงการทำงาน';
  }
  if (repairListIds.length === 0 && !problemDetail.trim()) {
    errors.problemDetail = 'กรุณาระบุรายละเอียดของปัญหาที่ต้องการแจ้งซ่อม';
  }

  return errors;
};

export const buildRepairServiceRecordFormData = ({
  requestDate,
  reference,
  problems,
  deletedProblemIds = [],
}: SubmitRepairServiceRecordInput) => {
  const formData = new FormData();
  const newProblems = problems.filter((problem) => !problem.existingServiceRequestListId);
  const uniqueRepairTypeIds = new Set(newProblems.map((problem) => problem.repairTypeId).filter(Boolean));

  formData.append('isMutipleService', uniqueRepairTypeIds.size <= 1 ? '0' : '1');
  formData.append('serviceReqList_delete_id', deletedProblemIds.join(','));
  formData.append('serviceReq_date', requestDate);

  appendReference(formData, 'plan_id', reference.planId);
  appendReference(formData, 'event_id', reference.eventId);
  appendReference(formData, 'setting_id', reference.settingId);
  appendReference(formData, 'cs_id', reference.customerServiceId);

  newProblems.forEach((problem, index) => {
    formData.append(`list[${index}][problem_detail]`, problem.problemDetail);
    formData.append(`list[${index}][actual_mileage]`, String(problem.actualMileage ?? 0));
    formData.append(`list[${index}][latest_mileage]`, String(problem.latestMileage ?? 0));
    formData.append(`list[${index}][working_hours]`, String(problem.workingHours ?? 0));
    formData.append(`list[${index}][EquipID]`, problem.equipmentId);
    formData.append(`list[${index}][repair_type_id]`, problem.repairTypeId);

    problem.repairListIds.forEach((repairListId, repairListIndex) => {
      formData.append(`list[${index}][repair_list_id][${repairListIndex}]`, repairListId);
    });
    problem.files?.forEach((file) => {
      formData.append(`file-${problem.equipmentId}[]`, file);
    });
  });

  return formData;
};

export const submitRepairServiceRecord = <T = unknown>(input: SubmitRepairServiceRecordInput) =>
  callApi<T>(
    `${API_BASE_URL}/v1/repair-service-records/insert`,
    'POST',
    buildRepairServiceRecordFormData(input),
  );
