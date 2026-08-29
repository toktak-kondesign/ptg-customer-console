'use client';

import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import dayjs from 'dayjs';
import AsyncSelect from 'react-select/async';
import { SingleValue } from 'react-select';
import Swal from 'sweetalert2';
import Datepicker from '@/components/form/Datepicker';
import Input from '@/components/form/input/InputField';
import TextArea from '@/components/form/input/TextArea';
import { useAuth } from '@/context/auth/AuthContext';
import callApi, { API_BASE_URL } from '@/services/api';
import {
  submitRepairServiceRecord,
  validateRepairServiceProblem,
  type RepairServiceValidationErrors,
} from '@/services/repairServiceRecord';
import { formatDateTime } from '@/utils/dateUtils';

interface RepairServiceFormModalProps {
  eventId: string;
  source?: 'waiting' | 'plan';
  planEquipmentId?: string;
  initialActualMileage?: string | number | null;
  initialAttachedFile?: File | null;
  allowEquipmentSelection?: boolean;
  useFormPlanFlow?: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface RepairItem {
  id: string;
  text: string;
}

interface EquipmentOption {
  EquipID: string;
  Description: string;
  xVehicleID_c?: string | null;
  Model?: string | null;
  equipType_name?: string | null;
  XEquipTD_c?: string | null;
  Brand?: string | null;
  xBrand_c?: string | null;
  empCode?: string | null;
  empName?: string | null;
}

interface Equipment {
  id: string;
  text: string;
  option: EquipmentOption;
}

interface RepairTypeOption {
  value: string;
  label: string;
  is_flagtype?: string | number | null;
}

interface WaitingDetail {
  Id: string | number;
  event_id?: string | number;
  details?: string | null;
  remark?: string | null;
  latest_mileage?: string | number | null;
  current_mileage?: string | number | null;
  working_hours?: string | number | null;
  repair_items?: RepairItem | RepairItem[] | null;
  ServiceType: {
    id: string;
    text?: string | null;
    is_flagtype?: string | number | null;
  } | null;
  equipment: Equipment | null;
}

interface UserDetail {
  empCode?: string | null;
  positions?: string | null;
  company_name?: string | null;
  part_name?: string | null;
  department_name?: string | null;
  subdepartment_name?: string | null;
}

interface LoadedFormData {
  waitingDetail: WaitingDetail;
  loadedUserDetail: UserDetail | null;
  meterInput: string;
}

const FILE_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
];

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const inFlightLoads = new Map<string, Promise<LoadedFormData>>();

const stripHtml = (value?: string | null) => value?.replace(/<[^>]*>/g, '').trim() ?? '';

const normalizeEquipmentId = (value?: string | null) => {
  const equipmentId = value?.trim() ?? '';
  return equipmentId === '-' ? '' : equipmentId;
};

const formatEquipmentLabel = (equipment?: Equipment | null) => {
  const equipmentId = normalizeEquipmentId(equipment?.option?.EquipID);
  const equipmentName = (equipment?.text || equipment?.option?.Description || '').trim();

  if (!equipmentId) return equipmentName || '-';
  if (!equipmentName || equipmentName === equipmentId) return equipmentId;
  if (equipmentName.startsWith(`${equipmentId} |`)) return equipmentName;

  return `${equipmentId} | ${equipmentName}`;
};

const normalizeRepairItems = (items?: RepairItem | RepairItem[] | null): RepairItem[] => {
  if (!items) return [];
  return (Array.isArray(items) ? items : [items]).filter((item) => Boolean(item?.id));
};

const loadModalData = (
  eventId: string,
  source: 'waiting' | 'plan',
  userId?: string,
  planEquipmentId?: string,
  allowEquipmentSelection: boolean = false,
): Promise<LoadedFormData> => {
  const requestKey = `${source}:${eventId}:${userId ?? ''}:${planEquipmentId ?? ''}:${allowEquipmentSelection}`;
  const existingRequest = inFlightLoads.get(requestKey);
  if (existingRequest) return existingRequest;

  const request = (async () => {
    const userRequest = userId
      ? callApi<UserDetail>(`${API_BASE_URL}/v1/users/view/${userId}`, 'GET').catch((error) => {
        console.error('Unable to load repair requester:', error);
        return null;
      })
      : Promise.resolve(null);
    const response = await callApi<WaitingDetail>(
      source === 'plan'
        ? `${API_BASE_URL}/v1/maintenance-plan/viewPlan/${eventId}${allowEquipmentSelection ? '?allow_missing_equipment=1' : ''}`
        : `${API_BASE_URL}/v1/repair-service-waiting/view/${eventId}`,
      'GET',
    );
    const waitingDetail: WaitingDetail = {
      ...response,
      details: response.details ?? response.remark,
      latest_mileage: response.latest_mileage ?? response.current_mileage,
    };
    const equipmentId =
      source === 'plan'
        ? normalizeEquipmentId(planEquipmentId) ||
          normalizeEquipmentId(waitingDetail?.equipment?.option?.EquipID)
        : waitingDetail?.equipment?.option?.EquipID;
    if ((!waitingDetail?.ServiceType?.id || !equipmentId) && !allowEquipmentSelection) {
      throw new Error('ข้อมูลรายการรอเปิดใบแจ้งซ่อมไม่ครบถ้วน');
    }

    let meterInput = '';
    const carRegister = waitingDetail.equipment?.option?.xVehicleID_c?.trim();
    if (String(waitingDetail.ServiceType?.is_flagtype ?? '') === '1' && carRegister) {
      try {
        const meterResponse = await callApi<{
          status?: string;
          results?: { meterLogs?: Array<{ meterInput?: string | number | null }> };
        }>('v1/equip/meterLogs', 'POST', { carRegister });
        if (meterResponse?.status === 'success') {
          meterInput = String(meterResponse.results?.meterLogs?.[0]?.meterInput ?? '');
        }
      } catch (error) {
        console.error('Unable to load current mileage:', error);
      }
    }

    return {
      waitingDetail,
      loadedUserDetail: await userRequest,
      meterInput,
    };
  })().finally(() => {
    inFlightLoads.delete(requestKey);
  });

  inFlightLoads.set(requestKey, request);
  return request;
};

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error !== 'object' || error === null) return fallback;

  const apiError = error as {
    message?: string;
    response?: {
      data?: {
        thai_message?: string;
        message?: string | Record<string, string>;
        messages?: Record<string, string>;
      };
    };
  };
  const data = apiError.response?.data;

  if (data?.thai_message) return data.thai_message;
  if (typeof data?.message === 'string') return data.message;
  if (data?.messages) return Object.values(data.messages).join(', ');
  if (apiError.message === 'Network Error') return 'ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองใหม่อีกครั้ง';
  return apiError.message || fallback;
};

const CompactField = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-900/50">
    <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
    <div className="mt-0.5 min-h-5 text-sm font-medium text-gray-800 dark:text-gray-100">
      {value || '-'}
    </div>
  </div>
);

export default function RepairServiceFormModal({
  eventId,
  source = 'waiting',
  planEquipmentId,
  initialActualMileage,
  initialAttachedFile,
  allowEquipmentSelection = false,
  useFormPlanFlow = false,
  isOpen,
  onClose,
  onSuccess,
}: RepairServiceFormModalProps) {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [detail, setDetail] = useState<WaitingDetail | null>(null);
  const [userDetail, setUserDetail] = useState<UserDetail | null>(null);
  const [requestDate, setRequestDate] = useState('');
  const [openedAt, setOpenedAt] = useState<Date>(new Date());
  const [description, setDescription] = useState('');
  const [latestMileage, setLatestMileage] = useState('');
  const [actualMileage, setActualMileage] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState('');
  const [formErrors, setFormErrors] = useState<RepairServiceValidationErrors>({});
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [selectedRepairType, setSelectedRepairType] = useState<SingleValue<RepairTypeOption>>(null);
  const [selectedEquipment, setSelectedEquipment] = useState<SingleValue<Equipment>>(null);
  const [repairOptions, setRepairOptions] = useState<RepairItem[]>([]);
  const [selectedPlanRepairItems, setSelectedPlanRepairItems] = useState<RepairItem[]>([]);

  const repairItems = useFormPlanFlow
    ? selectedPlanRepairItems
    : normalizeRepairItems(detail?.repair_items);
  const serviceTypeId = selectedRepairType?.value || detail?.ServiceType?.id || '';
  const serviceTypeText = selectedRepairType?.label || detail?.ServiceType?.text || '';
  const flagType = String(selectedRepairType?.is_flagtype ?? detail?.ServiceType?.is_flagtype ?? '');
  const equipmentDetail = selectedEquipment || detail?.equipment;
  const equipment = equipmentDetail?.option;
  const equipmentId =
    source === 'plan'
      ? normalizeEquipmentId(selectedEquipment?.option?.EquipID) ||
        normalizeEquipmentId(equipment?.EquipID) ||
        normalizeEquipmentId(planEquipmentId)
      : equipment?.EquipID ?? '';
  const needsEquipmentSelection =
    source === 'plan' && allowEquipmentSelection && (!detail?.ServiceType?.id || !equipment);

  const loadRepairTypeOptions = (
    inputValue: string,
    callback: (options: RepairTypeOption[]) => void,
  ) => {
    callApi<Array<{ id: string; text: string; is_flagtype?: string | number | null }>>(
      `${API_BASE_URL}/v1/select/repair_type`,
      'POST',
      { search: inputValue },
    ).then((data) => {
      callback(
        data.map((item) => ({
          value: item.id,
          label: item.text,
          is_flagtype: item.is_flagtype,
        })),
      );
    });
  };

  const loadEquipmentOptions = async (inputValue: string): Promise<Equipment[]> => {
    if (!serviceTypeId) return [];
    return callApi<Equipment[]>(
      `${API_BASE_URL}/v1/select/EquipmentsByRepair_list/${serviceTypeId}`,
      'POST',
      { search: inputValue, length: '-1' },
    );
  };

  const loadMileageForEquipment = async (selected: SingleValue<Equipment>) => {
    setActualMileage('');
    const carRegister = selected?.option?.xVehicleID_c?.trim();
    if (flagType !== '1' || !carRegister) return;

    try {
      const meterResponse = await callApi<{
        status?: string;
        results?: { meterLogs?: Array<{ meterInput?: string | number | null }> };
      }>('v1/equip/meterLogs', 'POST', { carRegister });
      if (meterResponse?.status === 'success') {
        setActualMileage(String(meterResponse.results?.meterLogs?.[0]?.meterInput ?? ''));
      }
    } catch (error) {
      console.error('Unable to load current mileage:', error);
    }
  };

  useEffect(() => {
    setPortalTarget(document.body);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !eventId) return;

    let isActive = true;

    const loadData = async () => {
      setIsLoading(true);
      setLoadError('');
      setSubmitError('');
      setDetail(null);
      setUserDetail(null);
      setOpenedAt(new Date());
      setRequestDate(dayjs().format('YYYY-MM-DD'));
      setDescription('');
      setLatestMileage('');
      setActualMileage('');
      setWorkingHours('');
      setAttachedFiles(initialAttachedFile ? [initialAttachedFile] : []);
      setFileError('');
      setFormErrors({});
      setIsDirty(false);
      setSelectedRepairType(null);
      setSelectedEquipment(null);
      setRepairOptions([]);
      setSelectedPlanRepairItems([]);

      try {
        const { waitingDetail, loadedUserDetail, meterInput } = await loadModalData(
          eventId,
          source,
          user?.user_id,
          planEquipmentId,
          allowEquipmentSelection,
        );

        if (!isActive) return;
        setDetail(waitingDetail);
        setUserDetail(loadedUserDetail);
        setDescription(stripHtml(waitingDetail.details));
        setLatestMileage(String(waitingDetail.latest_mileage ?? ''));
        const providedActualMileage = String(initialActualMileage ?? '').trim();
        setActualMileage(providedActualMileage || meterInput);
        setWorkingHours(String(waitingDetail.working_hours ?? ''));

        if (useFormPlanFlow && waitingDetail.ServiceType?.id) {
          try {
            const options = await callApi<RepairItem[]>(
              `${API_BASE_URL}/v1/select/repairListByRepairType/${waitingDetail.ServiceType.id}`,
              'POST',
            );
            if (isActive) setRepairOptions(options);
          } catch (error) {
            console.error('Unable to load repair list options:', error);
          }
        }
      } catch (error) {
        if (!isActive) return;
        console.error('Error loading repair service form:', error);
        setLoadError(getApiErrorMessage(error, 'ไม่สามารถโหลดข้อมูลใบแจ้งซ่อมได้'));
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    loadData();
    return () => {
      isActive = false;
    };
  }, [
    allowEquipmentSelection,
    eventId,
    initialAttachedFile,
    initialActualMileage,
    isOpen,
    planEquipmentId,
    reloadKey,
    source,
    useFormPlanFlow,
    user?.user_id,
  ]);

  const requestClose = async () => {
    if (isSubmitting) return;

    if (isDirty) {
      const result = await Swal.fire({
        icon: 'warning',
        title: 'ยกเลิกการกรอกข้อมูล?',
        text: 'ข้อมูลที่แก้ไขใน Modal นี้จะไม่ถูกบันทึก',
        showCancelButton: true,
        confirmButtonText: 'ยกเลิกการกรอก',
        cancelButtonText: 'กรอกข้อมูลต่อ',
        confirmButtonColor: '#b91c1c',
      });
      if (!result.isConfirmed) return;
    }

    onClose();
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    const invalidType = files.find((file) => !FILE_TYPES.includes(file.type));
    if (invalidType) {
      setFileError('ไฟล์ไม่รองรับ กรุณาเลือก .PDF .XLSX .DOCX .PNG .JPG');
      event.target.value = '';
      return;
    }

    const oversizedFile = files.find((file) => file.size > MAX_FILE_SIZE);
    if (oversizedFile) {
      setFileError('ขนาดไฟล์ต้องไม่เกิน 25MB');
      event.target.value = '';
      return;
    }

    setFileError('');
    setAttachedFiles((current) => [...current, ...files]);
    setIsDirty(true);
    event.target.value = '';
  };

  const validate = () => {
    const errors = validateRepairServiceProblem({
      requestDate,
      repairTypeId: serviceTypeId,
      equipmentId: equipment ? equipmentId : '',
      flagType,
      actualMileage,
      workingHours,
      problemDetail: description,
      repairListIds: repairItems.map((item) => item.id),
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || !detail || !validate() || !equipment) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      await submitRepairServiceRecord({
        requestDate,
        reference:
          source === 'plan'
            ? { planId: eventId }
            : { eventId: detail.event_id, settingId: detail.Id },
        problems: [
          {
            problemDetail: useFormPlanFlow ? description : description.trim(),
            actualMileage: Number.parseInt(actualMileage, 10) || 0,
            latestMileage: Number.parseInt(latestMileage, 10) || 0,
            workingHours: Number.parseInt(workingHours, 10) || 0,
            equipmentId,
            repairTypeId: serviceTypeId,
            repairListIds: repairItems.map((item) => item.id),
            files: attachedFiles,
          },
        ],
      });
      await Swal.fire({
        title: 'สำเร็จ!',
        text: 'เพิ่มรายการแจ้งซ่อมเรียบร้อยแล้ว',
        icon: 'success',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      });
      setIsDirty(false);
      onSuccess();
    } catch (error) {
      console.error('Error saving repair service form:', error);
      setSubmitError(getApiErrorMessage(error, 'ไม่สามารถบันทึกใบแจ้งซ่อมได้ กรุณาลองใหม่'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !portalTarget) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[999999] flex items-center justify-center overflow-hidden p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="repair-service-modal-title"
    >
      <div className="absolute inset-0 bg-gray-950/60 backdrop-blur-[1px]" aria-hidden="true" />
      <div className="relative z-10 flex max-h-[calc(100dvh-2rem)] min-h-0 w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)] dark:bg-gray-800">
        <div className="flex shrink-0 items-center justify-between border-b px-4 py-3 dark:border-gray-700 sm:px-6">
          <div>
            <h2 id="repair-service-modal-title" className="text-lg font-semibold text-gray-900 dark:text-white">
              เปิดใบแจ้งซ่อม
            </h2>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={isSubmitting}
            aria-label="ปิด Modal"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-gray-700 dark:hover:text-white"
          >
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {isLoading ? (
          <div className="flex min-h-80 flex-1 items-center justify-center p-8">
            <div className="text-center text-gray-600 dark:text-gray-300">
              <svg className="mx-auto mb-3 h-8 w-8 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.4 0 0 5.4 0 12h4Z" />
              </svg>
              กำลังโหลดข้อมูลใบแจ้งซ่อม...
            </div>
          </div>
        ) : loadError ? (
          <div className="flex min-h-80 flex-1 items-center justify-center p-8">
            <div className="max-w-md rounded-lg border border-red-200 bg-red-50 p-5 text-center dark:border-red-900 dark:bg-red-950/30">
              <p className="font-medium text-red-700 dark:text-red-300">{loadError}</p>
              <button
                type="button"
                onClick={() => setReloadKey((current) => current + 1)}
                className="primary-root mt-4 rounded-lg px-4 py-2 text-sm font-medium text-white"
              >
                ลองโหลดอีกครั้ง
              </button>
              <button
                type="button"
                onClick={requestClose}
                className="ml-2 mt-4 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        ) : detail && (equipment || needsEquipmentSelection) ? (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-gray-50/50 p-4 pb-6 dark:bg-gray-900/20 sm:p-6 sm:pb-8">
              <section className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <CompactField label="วันที่แจ้งซ่อม" value={formatDateTime(openedAt)} />
                  <div>
                    <label className="mb-1 block text-sm font-medium text-red-800 dark:text-red-300">
                      วันที่ต้องการเข้ารับบริการ <span className="text-red-500">*</span>
                    </label>
                    <Datepicker
                      key={`${eventId}-${reloadKey}`}
                      defaultDate={requestDate}
                      fixedPosition={false}
                      formatCallback={(date) => date.format('YYYY-MM-DD')}
                      onDateChange={(date) => {
                        setRequestDate(date);
                        setFormErrors((current) => ({ ...current, requestDate: undefined }));
                        setIsDirty(true);
                      }}
                    />
                    {formErrors.requestDate && <p className="mt-1 text-xs text-red-600">{formErrors.requestDate}</p>}
                  </div>
                </div>
              </section>

              <section className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">ข้อมูลผู้แจ้งซ่อม</h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <CompactField label="ชื่อผู้แจ้งซ่อม" value={user?.user_name} />
                  <CompactField label="รหัสพนักงาน" value={userDetail?.empCode} />
                  <CompactField label="ตำแหน่ง" value={userDetail?.positions} />
                  <CompactField label="บริษัท" value={userDetail?.company_name} />
                  <CompactField label="ฝ่าย / แผนก" value={[userDetail?.part_name, userDetail?.department_name].filter(Boolean).join(' / ')} />
                  <CompactField label="หน่วยงาน" value={userDetail?.subdepartment_name} />
                </div>
              </section>

              <section className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">ข้อมูลอุปกรณ์</h3>
                {needsEquipmentSelection ? (
                  <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        ระบุประเภท <span className="text-red-500">*</span>
                      </label>
                      <AsyncSelect<RepairTypeOption, false>
                        instanceId={`repair-type-select-${eventId}`}
                        cacheOptions
                        defaultOptions
                        loadOptions={loadRepairTypeOptions}
                        value={selectedRepairType}
                        placeholder="กรุณาพิมพ์คำค้น"
                        onChange={(option) => {
                          setSelectedRepairType(option);
                          setSelectedEquipment(null);
                          setActualMileage('');
                          setWorkingHours('');
                          setFormErrors((current) => ({
                            ...current,
                            repairType: undefined,
                            equipment: undefined,
                            actualMileage: undefined,
                            workingHours: undefined,
                          }));
                          setIsDirty(true);
                        }}
                      />
                      {formErrors.repairType && (
                        <p className="mt-1 text-xs text-red-600">{formErrors.repairType}</p>
                      )}
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        เลขที่ / ชื่ออุปกรณ์ <span className="text-red-500">*</span>
                      </label>
                      <AsyncSelect<Equipment, false>
                        key={`repair-equipment-select-${serviceTypeId || 'none'}`}
                        instanceId={`repair-equipment-select-${eventId}`}
                        cacheOptions
                        defaultOptions={Boolean(serviceTypeId)}
                        loadOptions={loadEquipmentOptions}
                        getOptionLabel={formatEquipmentLabel}
                        getOptionValue={(option) => option.id}
                        value={selectedEquipment}
                        placeholder={serviceTypeId ? 'กรุณาพิมพ์คำค้น' : 'กรุณาเลือกประเภทก่อน'}
                        isDisabled={!serviceTypeId}
                        onChange={(option) => {
                          setSelectedEquipment(option);
                          setFormErrors((current) => ({ ...current, equipment: undefined }));
                          setIsDirty(true);
                          void loadMileageForEquipment(option);
                        }}
                      />
                      {formErrors.equipment && (
                        <p className="mt-1 text-xs text-red-600">{formErrors.equipment}</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                    <CompactField label="ประเภท" value={serviceTypeText} />
                    <CompactField
                      label="เลขที่ / ชื่ออุปกรณ์"
                      value={formatEquipmentLabel(equipmentDetail)}
                    />
                  </div>
                )}

                {equipment && (
                  <>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      <CompactField label="เลขทะเบียน" value={equipment.xVehicleID_c} />
                      <CompactField label="เลขเครื่องยนต์" value={equipment.Model} />
                      <CompactField label="ประเภทอุปกรณ์" value={equipment.equipType_name} />
                      <CompactField label="เบอร์" value={equipment.XEquipTD_c} />
                      <CompactField label="ยี่ห้อ / รุ่น" value={[equipment.Brand, equipment.xBrand_c].filter(Boolean).join(' / ')} />
                      <CompactField label="ผู้ครอบครอง" value={equipment.empName} />
                    </div>

                    {flagType === '1' && (
                      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                        <CompactField label="เลขไมล์ก่อนหน้า" value={latestMileage} />
                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            เลขไมล์ปัจจุบัน <span className="text-red-500">*</span>
                          </label>
                          <Input
                            type="text"
                            value={actualMileage}
                            error={Boolean(formErrors.actualMileage)}
                            hint={formErrors.actualMileage}
                            onChange={(event) => {
                              if (event.target.value === '' || /^\d+$/.test(event.target.value)) {
                                setActualMileage(event.target.value);
                                setFormErrors((current) => ({ ...current, actualMileage: undefined }));
                                setIsDirty(true);
                              }
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {flagType === '2' && (
                      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            ชั่วโมงการทำงาน <span className="text-red-500">*</span>
                          </label>
                          <Input
                            type="text"
                            value={workingHours}
                            error={Boolean(formErrors.workingHours)}
                            hint={formErrors.workingHours}
                            onChange={(event) => {
                              if (event.target.value === '' || /^\d+$/.test(event.target.value)) {
                                setWorkingHours(event.target.value);
                                setFormErrors((current) => ({ ...current, workingHours: undefined }));
                                setIsDirty(true);
                              }
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>

              {useFormPlanFlow ? (
                <section className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                  <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">
                    รายละเอียดของปัญหาที่แจ้งซ่อม <span className="text-red-500">*</span>
                  </h3>
                  {repairOptions.length > 0 && (
                    <div className="mb-3 space-y-2">
                      {repairOptions.map((item) => {
                        const isChecked = selectedPlanRepairItems.some(
                          (selectedItem) => selectedItem.id === item.id,
                        );
                        return (
                          <label key={item.id} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(event) => {
                                setSelectedPlanRepairItems((current) =>
                                  event.target.checked
                                    ? [...current, item]
                                    : current.filter((selectedItem) => selectedItem.id !== item.id),
                                );
                                setFormErrors((current) => ({
                                  ...current,
                                  problemDetail: undefined,
                                }));
                                setIsDirty(true);
                              }}
                              className="h-4 w-4 rounded border-gray-300"
                            />
                            <span>{item.text}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                  <TextArea
                    rows={3}
                    placeholder="ระบุรายละเอียดเพิ่มเติม"
                    value={description}
                    error={Boolean(formErrors.problemDetail)}
                    hint={formErrors.problemDetail}
                    onChange={(value) => {
                      setDescription(value);
                      setFormErrors((current) => ({ ...current, problemDetail: undefined }));
                      setIsDirty(true);
                    }}
                  />
                </section>
              ) : (repairItems.length > 0 || description) && (
                <section className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                  <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">รายละเอียดปัญหาที่แจ้งซ่อม</h3>
                  {repairItems.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {repairItems.map((item) => (
                        <span key={item.id} className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700 dark:bg-blue-950/50 dark:text-blue-200">
                          {item.text}
                        </span>
                      ))}
                    </div>
                  )}
                  <label className="mb-1 block text-sm font-medium">รายละเอียดเพิ่มเติม</label>
                  <TextArea
                    rows={3}
                    placeholder="ระบุรายละเอียดเพิ่มเติม"
                    value={description}
                    error={Boolean(formErrors.problemDetail)}
                    hint={formErrors.problemDetail}
                    onChange={(value) => {
                      setDescription(value);
                      setFormErrors((current) => ({ ...current, problemDetail: undefined }));
                      setIsDirty(true);
                    }}
                  />
                </section>
              )}

              {!useFormPlanFlow && repairItems.length === 0 && !description && (
                <section className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                  <h3 className="mb-2 font-semibold text-gray-900 dark:text-white">รายละเอียดปัญหาที่แจ้งซ่อม</h3>
                  <p className="mb-3 text-sm text-gray-500">ไม่มีรายละเอียดเพิ่มเติม</p>
                  <TextArea
                    rows={3}
                    placeholder="ระบุรายละเอียดเพิ่มเติม"
                    value={description}
                    error={Boolean(formErrors.problemDetail)}
                    hint={formErrors.problemDetail}
                    onChange={(value) => {
                      setDescription(value);
                      setFormErrors((current) => ({ ...current, problemDetail: undefined }));
                      setIsDirty(true);
                    }}
                  />
                </section>
              )}

              <section className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">เอกสารแนบ</h3>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".pdf,.xlsx,.docx,.png,.jpg,.jpeg"
                  multiple
                  onChange={handleFileUpload}
                  className="w-full rounded-lg border p-2 text-sm dark:border-gray-700"
                />
                <p className="mt-1 text-xs text-gray-500">รองรับ .PDF .XLSX .DOCX .PNG .JPG ขนาดไม่เกิน 25MB ต่อไฟล์</p>
                {fileError && <p className="mt-1 text-xs font-medium text-red-600">{fileError}</p>}
                {attachedFiles.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {attachedFiles.map((file, index) => (
                      <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-sm dark:bg-gray-900/50">
                        <span className="min-w-0 truncate pr-3">{file.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAttachedFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
                            setIsDirty(true);
                          }}
                          className="shrink-0 text-red-600 hover:underline"
                        >
                          ลบไฟล์
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {submitError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  {submitError}
                </div>
              )}
            </div>

            <div className="flex shrink-0 justify-end gap-3 border-t bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800 sm:px-6">
              <button
                type="button"
                onClick={requestClose}
                disabled={isSubmitting}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="primary-root inline-flex min-w-28 items-center justify-center rounded-lg px-4 py-2 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {isSubmitting ? (
                  <>
                    <svg className="mr-2 h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.4 0 0 5.4 0 12h4Z" />
                    </svg>
                    กำลังบันทึก...
                  </>
                ) : (
                  'บันทึก'
                )}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>,
    portalTarget,
  );
}
