'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import { formatDateTime, formatDate } from '@/utils/dateUtils'; // นำเข้าฟังก์ชัน
import callApi, { API_BASE_URL } from '@/services/api';
import Star from '@/components/ui/badges/StarDisplay';
import { showApiErrorAlert } from '@/utils/errorHandler';
import ListAssignWork from './list-Assign-work';

interface ServiceReqData {
  running_no: number;
  serviceReq_id: string;
  ticket_no: string;
  serviceReq_date: string;
  create_date: string;
  create_by: number;
  create_by_name: string;
  empCode: string;
  positions: string;
  company_id: string;
  part_id: string;
  department_id: string;
  subdepartment_id: string;
  update_date: string;
  update_by: any;
  cancel_date_date: any;
  cancel_date_by: any;
  cancel_reason: string;
  is_assessment: any;
  serviceStatus_id: number;
  repair_type_id: string;
  approve_date: any;
  approve_by: any;
  approve_remark: any;
  send_back_date: string;
  send_back_by: number;
  send_back_reason: string;
  assessment_remark: string;
  assessment_star: string | number | null;
  serviceReqListData: ServiceReqListData[];
  is_retroact: number;
  ticket_no_assign: string;
}

interface ServiceReqListData {
  running_no: number;
  serviceReqList_id: string;
  EquipID: string;
  EquipDescription: string;
  xVehicleID_c: string;
  EquipEmpCode: string;
  empName: string;
  repair_list_id: string;
  problem_detail: string;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
  repair_type_id: string;
  serviceReq_id: string;
  is_assign: number;
  FileData: any[];
  repair_list: RepairList[];
  latest_mileage: number | null;
  actual_mileage: number | null;
  working_hours: number | null;
}

interface RepairList {
  running_no?: number;
  repair_list_id: string;
  repair_type_id?: string;
  repair_list_name: string;
  image_name?: string;
  hour?: number;
  minute?: number;
  status?: number;
  create_date?: any;
  create_by?: any;
  update_date?: string;
  update_by?: number;
  is_delete?: number;
  delete_date?: any;
  delete_by?: any;
}

export interface User {
  running_no: number;
  user_id: string;
  prefix_id: string;
  prefix_name: string;
  firstName_th: string;
  lastName_th: string;
  firstName_en: string;
  lastName_en: string;
  fullName_th: string;
  fullName_en: string;
  company_id: string;
  company_code: string;
  company_name: string;
  is_mainCompany: number;
  part_id: string | null;
  part_name: string | null;
  department_id: string | null;
  department_name: string | null;
  subdepartment_id: string | null;
  subdepartment_name: string | null;
  positions: string | null;
  phone: string | null;
  email: string;
  password: string;
  username: string | null;
  group_id: string;
  group_name: string;
  hascode: string | null;
  status: number;
  last_visit_date: string;
  create_date: string | null;
  create_by: string | null;
  createByfullName: string | null;
  update_date: string | null;
  update_by: string | null;
  electronic_signature: string | null;
  action_name: string | null;
  empCode: string;
}
export interface Equipment {
  id: string;
  text: string;
  option: EquipmentOption;
}

export interface Option {
  id: string;
  text: string;
}
export interface EquipmentOption {
  Id: number;
  ref_company: string;
  EquipID: string;
  InActive: number;
  Description: string;
  StatusID: string;
  SerialNum: string;
  Brand: string;
  Model: string;
  equipType_code: string;
  Comments: any;
  xBrand_c: string;
  xFuelType_c: any;
  xFuelType2_c: any;
  xGasTank_c: any;
  xgpS_c: any;
  xHorsepower_c: any;
  xrfiD_c: any;
  xTow_c: any;
  xTrafficCone_c: any;
  xVehicleID_c: string;
  xWheel_c: number;
  xWorkType_c: any;
  xHead_c: any;
  xTrail_c: number;
  xCarTail_c: any;
  xTypeAcc_c: any;
  xGasType_c: any;
  xIsCrane_c: number;
  create_by: any;
  create_date: any;
  update_by: any;
  update_date: any;
  xColor_c: any;
  company_id: string;
  Equipments_id: string;
  empCode: any;
  repair_type_id: string;
  xVehicleIDNGV_c: any;
  XEquipTD_c: any;
  equipType_name: string;
  empPhone: string;
  empName: string;
}

// Define the interface for ticket details and activity log
interface TicketLogItem {
  running_no: number;
  serviceReqLog_id: string;
  serviceReq_id: string;
  log_date: string;
  log_by: number;
  log_by_name: string;
  log_title: string;
  log_description: string;
}
interface TicketDetails extends SearchResultItem {
  reqLog: TicketLogItem[];
}
interface SearchResultItem {
  serviceReq_id: string;
  ticket_no: string;
  type_name: string;
  equipInfo: string;
}

interface Company {
  parent_company_id: string;
  company_code: string;
  company_name: string;
  tax_id: string;
  contact_name: string;
  email: string;
  phone: string;
  fax: string;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string | null;
  status: number;
  is_mainCompany: number;
}

interface Part {
  id: number;
  running_no: number;
  part_id: string;
  company_id: string;
  part_code: string;
  part_name: string;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  ref_OrgUnitID: any;
}

interface Department {
  id: number;
  running_no: number;
  department_id: string;
  part_id: string;
  department_code: string;
  department_name: string;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
}

interface SubDepartment {
  id: number;
  running_no: number;
  subdepartment_id: string;
  department_id: string;
  subdepartment_code: string;
  subdepartment_name: string;
  status: number;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
}

export default function UserGroupFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const isEditMode = id !== 'new';
  const searchParams = useSearchParams();
  const isViewMode = searchParams?.get('mode') === 'view';
  const [createdDate, setCreatedDate] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [requestDate, setRequestDate] = useState<Date>(new Date());
  const [mainData, setMainData] = useState<ServiceReqData>();
  const [companyData, setCompanyData] = useState<Company>();
  const [partData, setPartData] = useState<Part>();
  const [departmentData, setDepartmentData] = useState<Department>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment>();
  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
  const [problemDetails, setProblemDetails] = useState<ServiceReqListData[]>([]);
  const [listAssignWorkData, setListAssignWork] = useState<any[]>([]);

  const isValid = (val: any) => val !== null && val !== '' && val !== undefined;
  useEffect(() => {
    const fetchEditData = async () => {
      if (isEditMode && id !== 'new') {
        try {
          const responseEditData = await callApi<ServiceReqData>(
            `${API_BASE_URL}/v1/repair-service-approve/view/${id}`,
            'GET',
          );
          setMainData(responseEditData);
          handleSelectResult(responseEditData.ticket_no);
          setCreatedDate(responseEditData.create_date);

          if (isValid(responseEditData.part_id)) {
            fetchPartData(responseEditData.part_id);
          }
          if (isValid(responseEditData.company_id)) {
            fetchCompanyData(responseEditData.company_id);
          }
          if (isValid(responseEditData.department_id)) {
            fetchDepartmentData(responseEditData.department_id);
          }
          if (isValid(responseEditData.subdepartment_id)) {
            fetchSubDepartmentData(responseEditData.subdepartment_id);
          }

          setRequestDate(new Date(responseEditData.serviceReq_date));
          setProblemDetails(responseEditData.serviceReqListData);
        } catch (error) {
          console.error('Error loading user data:', error);
        }
      }
    };
    fetchEditData();
  }, [id, isEditMode, router]);

  const fetchCompanyData = async (id: string) => {
    try {
      const responseEditData = await callApi<Company>(
        `${API_BASE_URL}/v1/companys/view/${id}`,
        'GET',
      );
      setCompanyData(responseEditData);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const fetchPartData = async (id: string) => {
    try {
      const responseEditData = await callApi<Part>(`${API_BASE_URL}/v1/parts/view/${id}`, 'GET');
      setPartData(responseEditData);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const fetchDepartmentData = async (id: string) => {
    try {
      const responseDepartmentData = await callApi<Department>(
        `${API_BASE_URL}/v1/departments/view/${id}`,
        'GET',
      );
      setDepartmentData(responseDepartmentData);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const fetchSubDepartmentData = async (id: string) => {
    try {
      const responseDepartmentData = await callApi<SubDepartment>(
        `${API_BASE_URL}/v1/subdepartment/view/${id}`,
        'GET',
      );
      setSubDepartmentData(responseDepartmentData);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  useEffect(() => {
    if (isEditMode && createdDate) {
      setCurrentTime(new Date(createdDate));
      return;
    }
    const timerId = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timerId);
  }, [isEditMode, createdDate]);

  const handleSelectResult = async (ticket_no: string) => {
    try {
      const data = await callApi<TicketDetails>(
        `${API_BASE_URL}/v1/track-repair-status/view/${ticket_no}`,
        'GET',
      );
      setTicketDetails(data);
    } catch (err: any) {
      showApiErrorAlert(err);
      setTicketDetails(null);
    }
  };
  useEffect(() => {
    if (isViewMode) {
      fetchListAssignWork(id);
    }
  }, [id]);
  const fetchListAssignWork = async (serviceReq_id: string) => {
    console.log('serviceReq_id', serviceReq_id);
    const query = new URLSearchParams({
      page: '1',
      perPage: '100',
      order: '',
      sort: 'desc',
      serviceReq_id: serviceReq_id,
    });
    const response = await callApi<{ data: any[]; total: number }>(
      `${API_BASE_URL}/v1/repair-service-assign-records/list?${query.toString()}`,
    );
    // console.log('response', response);
    const enrichedData = response.data.map((item, idx) => ({
      ...item,
      id: idx + 1,
      ticket_no: item.ticket_no,
      ticket_no_assign: item.ticket_no_assign,
      // ticket_no_assign: `<a href="/repair-service-records/tracking/${item.ticket_no}" target="_blank" rel="noopener noreferrer" style="text-decoration: underline; color: #0070f3;">${item.ticket_no ?? "-"}</a><br/><span style="color:#0070f3">${item.ticket_no_assign ?? ""}</span>`,
      create_date: item.create_date,
      // ${item.user_prefix_name ?? ''}
      service_contact: `
          ${item.create_by_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
      detail: item.detail || '',
      solution_detail: (() => {
        const resultText = item.solution_detail ?? '';
        const cost = item.expenses ?? '';
        if (cost && !isNaN(Number(cost))) {
          const formattedCost = Number(cost).toLocaleString();
          return `${resultText}<br/><span style="color:red">ค่าใช้จ่าย : ${formattedCost} บาท</span>`;
        }
        return resultText;
      })(),
      assigned_date: item.assigned_date || '',
      estimate_date: item.estimate_date || '',
      order_repair: item.order_repair || '',
      diagnosis: item.diagnosis || '',
      carry_out_repairs: item.carry_out_repairs || '',
      responsible_person: item.action_name || '',
      // status: item.status || '',
      // estimate_work_time: item.estimate_work_time
      //   ? `<span style="color:#0070f3">ระยะเวลาซ่อม<br/>${item.estimate_work_time}</span>`
      //   : '',
      service_progress: Number(item.service_progress ?? 0),
    }));

    setListAssignWork(enrichedData);
  };
  return (
    <div className="p-2 md:p-6">
      <PageBreadCrumb
        pageTitle="อนุมัติใบแจ้งซ่อม (ผจก.ฝ่าย)"
        pageName={[
          'แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์',
          'อนุมัติใบแจ้งซ่อม (ผจก.ฝ่าย)',
          'อนุมัติใบแจ้งซ่อม',
        ]}
        paths={['', '/repair-service-approve', '']}
      />
      <div className="rounded-lg bg-white p-0 md:p-8 shadow dark:bg-gray-800">
        <form>
          <div className="space-y-6">
            <div className="rounded-md border p-4">
              <label className="mb-1 block text-sm font-medium">
                <span style={{ fontWeight: 'bold' }}>ใบแจ้งซ่อมเลขที่:</span>{' '}
                {mainData?.ticket_no_assign ? mainData?.ticket_no_assign : mainData?.ticket_no}{' '}
                {mainData?.is_retroact === 1 ? '[แจ้งซ่อมย้อนหลัง]' : ''}
              </label>
            </div>

            <div className="rounded-md border p-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">วันที่แจ้งซ่อม:</label>
                  <input
                    type="text"
                    value={formatDateTime(currentTime)}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">
                    วันที่ต้องการเข้ารับบริการ :
                  </label>
                  <input
                    type="text"
                    value={formatDate(requestDate)}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>
            </div>

            {/* ข้อมูลผู้แจ้งซ่อม */}
            <div className="rounded-md border p-4">
              <h2 className="mb-4 text-lg font-semibold">ข้อมูลผู้แจ้งซ่อม</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ชื่อผู้แจ้งซ่อม:</label>
                  <input
                    type="text"
                    value={mainData?.create_by_name ?? ''}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2 flex gap-4 grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">รหัสพนักงาน:</label>
                    <input
                      type="text"
                      value={mainData?.empCode ?? ''}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-sm font-medium">ตำแหน่ง :</label>
                    <input
                      type="text"
                      value={mainData?.positions ?? ''}
                      disabled
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">บริษัท:</label>
                  <input
                    type="text"
                    value={companyData?.company_name ?? ''}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">ฝ่าย:</label>
                  <input
                    type="text"
                    value={partData?.part_name ?? ''}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">แผนก:</label>
                  <input
                    type="text"
                    value={departmentData?.department_name ?? ''}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
                <div className="mb-2">
                  <label className="mb-1 block text-sm font-medium">หน่วยงาน:</label>
                  <input
                    type="text"
                    value={subDepartmentData?.subdepartment_name ?? ''}
                    disabled
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-md border p-4">
              <div className="mt-4">
                <h3 className="text-md mb-2 font-semibold">รายการที่แจ้งซ่อม</h3>
                <table className="w-full text-sm border-collapse table-fixed">
                  <thead>
                    <tr>
                      <th className="border bg-gray-200 p-2 text-center w-8">ลำดับ</th>
                      <th className="border bg-gray-200 p-2 text-center min-w-[180px] w-1/4">
                        เลขทะเบียนรถ / รายละเอียดอุปกรณ์
                      </th>
                      <th className="border bg-gray-200 p-2 text-center max-w-[500px] w-1/2">
                        รายละเอียดของปัญหาที่แจ้งซ่อม
                      </th>
                      <th className="border bg-gray-200 p-2 text-center w-32">เอกสารแนบ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {problemDetails.length > 0 ? (
                      problemDetails.map((problem, index) => {
                        const item = problem.repair_list; // เพราะเป็น array
                        return (
                          <tr key={problem.running_no}>
                            <td className="border p-2 text-center w-8">{index + 1}</td>
                            <td className="border p-2 align-top min-w-[180px] w-1/4">
                              <strong>ทะเบียน:</strong> {problem?.xVehicleID_c ?? '-'}
                              <br />
                              <strong>อุปกรณ์:</strong> {problem?.EquipDescription ?? '-'}
                              <br />
                              {typeof problem?.latest_mileage === 'number' &&
                                problem.latest_mileage !== 0 && (
                                  <>
                                    <strong>เลขไมล์ก่อนหน้า:</strong> {problem.latest_mileage}
                                    <br />
                                  </>
                                )}
                              {typeof problem?.latest_mileage === 'number' &&
                                problem.actual_mileage !== 0 && (
                                  <>
                                    <strong>เลขไมล์ปัจจุบัน:</strong> {problem.actual_mileage}
                                    <br />
                                  </>
                                )}
                              {typeof problem?.latest_mileage === 'number' &&
                                problem.working_hours !== 0 && (
                                  <>
                                    <strong>ชั่วโมงการทำงาน:</strong> {problem.working_hours}
                                    <br />
                                  </>
                                )}
                              <strong>ผู้รับผิดชอบ:</strong> {problem?.empName || '-'}
                            </td>
                            <td className="border p-2 align-top max-w-[500px] w-1/2 break-words whitespace-pre-line">
                              {item?.length > 0 ? (
                                <ul className="list-disc pl-4">
                                  {item.map((repair) => (
                                    <li key={repair.repair_list_id}>{repair.repair_list_name}</li>
                                  ))}
                                </ul>
                              ) : (
                                <span>-</span>
                              )}
                              <div>
                                <strong>รายละเอียดเพิ่มเติม:</strong>{' '}
                                {problem?.problem_detail || '-'}
                              </div>
                            </td>
                            <td className="border border-gray-300 p-2 w-32 break-words whitespace-pre-line">
                              {problem.FileData?.length > 0
                                ? problem.FileData.map((att: any, idx: number) => (
                                    <a
                                      key={idx}
                                      href={att?.linkFile}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block text-blue-600 underline hover:text-blue-800 cursor-pointer"
                                    >
                                      {att.file_name}
                                    </a>
                                  ))
                                : ''}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={4} className="border p-4 text-center text-gray-500">
                          ไม่พบรายการ
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            {isViewMode && listAssignWorkData.length > 0 ? (
              <div className="rounded-md border p-4">
                <h2 className="mb-4 text-lg font-semibold">รายการที่มอบหมายงานช่าง</h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
                  <div className="mt-4">
                    <ListAssignWork
                      data={listAssignWorkData}
                      loading={false}
                      totalCount={listAssignWorkData.length}
                      refetchTrigger={0}
                      onFetchData={() => {}}
                    />
                  </div>
                </div>
              </div>
            ) : (
              ''
            )}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-md border p-4">
                <div className="mt-4">
                  <h3 className="text-md mb-2 font-semibold">ติดตามสถานะแจ้งซ่อม</h3>
                  {ticketDetails?.reqLog && ticketDetails.reqLog.length > 0 ? (
                    <ul
                      aria-label="Activity feed"
                      className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
                    >
                      {ticketDetails.reqLog.map((log) => (
                        <li key={log.serviceReqLog_id} className="relative pl-8">
                          <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-blue-500 ring-2 ring-white">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth="1.5"
                              stroke="currentColor"
                              className="w-5 h-5"
                              role="presentation"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                              />
                            </svg>
                          </span>
                          <div className="flex flex-col flex-1 gap-0">
                            <h4 className="text-base font-medium text-blue-500">
                              {log.log_title}
                              <span className="text-base text-green-500 ms-2">
                                {new Date(log.log_date).toLocaleDateString('th-TH', {
                                  year: 'numeric',
                                  month: '2-digit',
                                  day: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </h4>
                            {log.log_by_name && (
                              <p className="text-sm text-slate-500">โดย: {log.log_by_name}</p>
                            )}
                            {log.log_description && (
                              <p className="text-sm mt-1 text-slate-600 break-words whitespace-pre-line">
                                {log.log_description}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="py-12 text-center text-gray-500">ไม่พบข้อมูลการดำเนินการ</div>
                  )}
                </div>
              </div>
              <div className="rounded-md border p-4">
                <div className="mt-4">
                  <h3 className="text-md mb-2 font-semibold">การประเมินความพึงพอใจ</h3>
                  <Star rating={mainData?.assessment_star ?? 0} />
                  <p>ความเห็นของผู้รับบริการ : {mainData?.assessment_remark ?? '-'}</p>
                </div>
              </div>
            </div>
          </div>
        </form>
        {/* <div className="flex justify-end space-x-4 border-t pt-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center rounded-lg border border-gray-300 bg-gray-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-500"
          >
            ย้อนกลับ
          </button>
        </div> */}
      </div>
    </div>
  );
}
