'use client';
import * as React from 'react';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
dayjs.extend(customParseFormat);
import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import { Modal } from '@/components/ui/modal';
import Swal from 'sweetalert2';
import TextArea from 'antd/es/input/TextArea';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId, decryptId } from '@/utils/idEncryption';
import { formatThaiDateWithAbbreviation, formatThaiDateWithFullMonth, formatDateTimeThai } from '@/utils/dateTimeFormatUtils';
import SearchForm from './searchForm';
import callApi, { API_BASE_URL } from '@/services/api';
import { getServiceStatusByRunningNo } from '@/components/pj/constant';
import ConstructPrintModal from '@/components/pdf/ConstructPrintModal';
import ConstructPrintModalApprove from '@/components/pdf/ConstructPrintModalApprove';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import { FaPaperclip } from 'react-icons/fa';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { downloadBoqMonthlyConstructionStatusReportPdf } from '@/components/pdf/boqMonthlyConstructionStatusReportPdf';

function createBrcManagementListExportQuery(page = '1', perPage = '9999') {
  return new URLSearchParams({
    page,
    perPage,
    includes_list: '1',
    includes_boq: '1',
    order: 'running_no',
    sort: 'desc',
  });
}

function appendBrcManagementListFiltersFromSearch(
  queryParams: URLSearchParams,
  searchParams: Record<string, unknown>,
) {
  if (searchParams.ticket_no) queryParams.append('search', String(searchParams.ticket_no));
  if (searchParams.status) queryParams.append('status', String(searchParams.status));
  if (searchParams.start_date) queryParams.append('start_date', String(searchParams.start_date));
  if (searchParams.end_date) queryParams.append('end_date', String(searchParams.end_date));
  if (searchParams.actual_end_start_date) {
    queryParams.append('actual_end_start_date', String(searchParams.actual_end_start_date));
  }
  if (searchParams.actual_end_end_date) {
    queryParams.append('actual_end_end_date', String(searchParams.actual_end_end_date));
  }
  if (searchParams.project_id) queryParams.append('project_id', String(searchParams.project_id));
  if (searchParams.supervisor_id) {
    queryParams.append('supervisor_id', String(searchParams.supervisor_id));
  }
  if (searchParams.price_start) queryParams.append('price_start', String(searchParams.price_start));
  if (searchParams.price_end) queryParams.append('price_end', String(searchParams.price_end));
  if (searchParams.project_status_id) {
    queryParams.append('projectStatus_id', String(searchParams.project_status_id));
  }
  if (searchParams.equip_id) queryParams.append('EquipID', String(searchParams.equip_id));
  if (searchParams.company_id) {
    queryParams.append('bill_company_id', String(searchParams.company_id));
  }
  if (searchParams.engineer_id) {
    queryParams.append('engineer_id', String(searchParams.engineer_id));
  }
  if (searchParams.foreman_id) queryParams.append('foreman', String(searchParams.foreman_id));
  if (searchParams.head_technician_id) queryParams.append('head_technician', String(searchParams.head_technician_id));
  if (searchParams.estimated_cost) {
    queryParams.append('estimated_cost', String(searchParams.estimated_cost));
  }
  if (searchParams.actual_cost) {
    queryParams.append('actual_cost', String(searchParams.actual_cost));
  }
  if (searchParams.repair_type_id) {
    queryParams.append('repair_type_id', String(searchParams.repair_type_id));
  }
  if (searchParams.status_approve) {
    queryParams.append('status_approve', String(searchParams.status_approve));
  }
  if (searchParams.approve_start_date) {
    queryParams.append('approve_start_date', String(searchParams.approve_start_date));
  }
  if (searchParams.approve_end_date) {
    queryParams.append('approve_end_date', String(searchParams.approve_end_date));
  }
  // ชื่อผู้แจ้งซ่อม (คอลัมน์ "ผู้ขอรับบริการ") — ส่งเป็น running_no ของผู้สร้างรายการ
  if (searchParams.create_by) {
    queryParams.append('create_by', String(searchParams.create_by));
  }
  if (searchParams.is_boq !== undefined && searchParams.is_boq !== null && searchParams.is_boq !== '') {
    queryParams.append('is_boq', String(searchParams.is_boq));
  }
}

// Interface for API response
interface BOQResponse {
  total: number;
  perPage: string;
  page: string;
  data: any[];
}

// Interface for search parameters
interface SearchParams {
  includes_list?: number;
  ticket_no?: string;
  perPage?: number;
  page?: number;
  status?: number;
  start_date?: string;
  end_date?: string;
  actual_end_start_date?: string;
  actual_end_end_date?: string;
  project_id?: string;
  supervisor_id?: string;
  price_start?: string;
  price_end?: string;
  create_by?: string;
  is_boq?: string | number;
}

export default function BOQAdministrationDirectorCheckPage() {
  const router = useRouter();

  // API states
  const [boqData, setBoqData] = useState<RowData[]>([]);
  const [rawData, setRawData] = useState<any[]>([]); // เก็บ raw data จาก API สำหรับ print
  const [selectedPrintRecord, setSelectedPrintRecord] = useState<any>(null); // สำหรับ print modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedApprovePrintRecord, setSelectedApprovePrintRecord] = useState<any>(null); // สำหรับ approve print modal
  const [isApprovePrintModalOpen, setIsApprovePrintModalOpen] = useState(false);
  const [pendingRecord, setPendingRecord] = useState<RowData | null>(null);
  const [isPickAssignOpen, setIsPickAssignOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [isOpenCancel, setIsOpenCancel] = useState(false);
  const [isCancelSubmitLoading, setIsCancelSubmitLoading] = useState(false);
  const [cancelComment, setCancelComment] = useState('');
  const [selectedCancelRecord, setSelectedCancelRecord] = useState<{
    serviceReq_id: string | number;
    ticket_no: string;
    create_date: string;
    create_by_name: string;
    positions: string;
    department_name: string;
    user_phone: string;
  } | null>(null);

  const [searchParams, setSearchParams] = useState<any>({
    includes_list: 1,
    perPage: 10,
    page: 1,
    status: 6
  });

  const tableExportRef = useRef<HTMLDivElement>(null);
  const [isExportExcelLoading, setIsExportExcelLoading] = useState(false);
  const [isExportPdfLoading, setIsExportPdfLoading] = useState(false);

  // Function to fetch BOQ data from API (for DataTableApi)
  const fetchData = useCallback(
    async ({
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: 'asc' | 'desc';
    }) => {
      setLoading(true);
      setError(null);

      try {
        const orderField = sortColumn || 'running_no';
        // Force desc when sorting by running_no
        const sortDir = orderField === 'running_no' ? 'desc' : (sortDirection || 'desc');

        const queryParams = new URLSearchParams({
          page: page.toString(),
          perPage: pageSize.toString(),
          order: orderField,
          sort: sortDir,
          includes_list: '1',
          includes_boq: '1',
        });

        // Add search params
        if (searchParams.ticket_no) queryParams.append('search', searchParams.ticket_no);
        if (searchParams.status) queryParams.append('status', String(searchParams.status));
        if (searchParams.start_date) queryParams.append('start_date', searchParams.start_date);
        if (searchParams.end_date) queryParams.append('end_date', searchParams.end_date);
        if (searchParams.actual_end_start_date) queryParams.append('actual_end_start_date', searchParams.actual_end_start_date);
        if (searchParams.actual_end_end_date) queryParams.append('actual_end_end_date', searchParams.actual_end_end_date);
        if (searchParams.project_id) queryParams.append('project_id', searchParams.project_id);
        if (searchParams.supervisor_id) queryParams.append('supervisor_id', searchParams.supervisor_id);
        if (searchParams.price_start) queryParams.append('price_start', searchParams.price_start);
        if (searchParams.price_end) queryParams.append('price_end', searchParams.price_end);
        if (searchParams.project_status_id) queryParams.append('projectStatus_id', searchParams.project_status_id);
        // EquipID
        if (searchParams.equip_id) queryParams.append('EquipID', searchParams.equip_id);
        // bill_company_id
        if (searchParams.company_id) queryParams.append('bill_company_id', searchParams.company_id);
        // engineer
        if (searchParams.engineer_id) queryParams.append('engineer_id', searchParams.engineer_id);
        // foreman
        if (searchParams.foreman_id) queryParams.append('foreman', searchParams.foreman_id);
        // head_technician
        if (searchParams.head_technician_id) queryParams.append('head_technician', searchParams.head_technician_id);
        // estimated_cost
        if (searchParams.estimated_cost) queryParams.append('estimated_cost', searchParams.estimated_cost);
        // actual_cost
        if (searchParams.actual_cost) queryParams.append('actual_cost', searchParams.actual_cost);
        // repair_type_id
        if (searchParams.repair_type_id) queryParams.append('repair_type_id', searchParams.repair_type_id);
        // status_approve: 1=ผจก.ฝ่ายอำนวยการ, 2=MD
        if (searchParams.status_approve) queryParams.append('status_approve', String(searchParams.status_approve));
        if (searchParams.approve_start_date) queryParams.append('approve_start_date', searchParams.approve_start_date);
        if (searchParams.approve_end_date) queryParams.append('approve_end_date', searchParams.approve_end_date);
        // ชื่อผู้แจ้งซ่อม (คอลัมน์ "ผู้ขอรับบริการ") — ส่งเป็น running_no ของผู้สร้างรายการ
        if (searchParams.create_by) queryParams.append('create_by', String(searchParams.create_by));
        // is_boq: 0=มี BOQ, 1=ไม่มี BOQ
        if (searchParams.is_boq !== undefined && searchParams.is_boq !== null && searchParams.is_boq !== '') {
          queryParams.append('is_boq', String(searchParams.is_boq));
        }

        const url = `/v1/brc/management-list?${queryParams.toString()}`;
        const response = await callApi<BOQResponse>(url, 'GET');

        // เก็บ raw data สำหรับ print
        setRawData(response.data || []);
        setTotalCount(response.total || 0);

        // Transform API data to match table format
        const transformedData = response.data.map((item: any, index: number) => {
          // API ส่ง serviceStatus_id เป็น number (1, 2, 3...) ซึ่งตรงกับ running_no ใน constant
          const serviceStatusIdFromApi = item.serviceStatus_id as number;
          const statusData = getServiceStatusByRunningNo(serviceStatusIdFromApi);
          const statusName = statusData?.serviceStatus_name ?? '';

          return {
            id: (page - 1) * pageSize + index + 1,
            serviceReq_id: item.serviceReq_id || '',
            serviceStatus_id: item.serviceStatus_id,
            ticket_no: item.ticket_no || '',
            jr_ticket_no: (item as any).jr_ticket_no || '',
            service_items: item.serviceReqList?.length || 1,
            create_date: item.create_date || '',
            service_contact: `
          ${item.create_by_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
            problem: (
              <div className="text-start">
                {item.serviceReqList && item.serviceReqList.length > 0 ? (
                  <>
                    {item.serviceReqList.map((reqItem: any, idx: number) => (
                      <div key={idx}>
                        <span className="text-cyan-600" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {reqItem.EquipID || ''} | {reqItem.EquipDescription || ''} {reqItem.fileData && reqItem.fileData.length > 0 && <span><FaPaperclip /></span>}
                        </span>
                        <div className="text-gray-700">
                          โครงการ : {(() => {
                            const topLevelProject =
                              item.project_name && item.project_name !== "null"
                                ? item.project_name
                                : "";
                            const listProject =
                              item.serviceReqList?.[0]?.project_name &&
                                item.serviceReqList[0].project_name !== "null"
                                ? item.serviceReqList[0].project_name
                                : "";
                            return topLevelProject || listProject || "ไม่ระบุโครงการ";
                          })()}
                        </div>
                        {/* รายละเอียดปัญหา แบบ tooltip + line-clamp-3 */}
                        {reqItem.problem_detail ? (
                          <Tooltip
                            side="top"
                            content={
                              <div className="text-sm">{reqItem.problem_detail}</div>
                            }
                          >
                            <p
                              className="line-clamp-3 min-w-[280px] max-w-md cursor-help overflow-hidden text-start text-sm font-bold text-blue-800"
                              style={{ wordBreak: 'break-word' }}
                            >
                              {reqItem.problem_detail}
                            </p>
                          </Tooltip>
                        ) : (
                          <p className="text-sm text-gray-400">-</p>
                        )}
                        {/* คั่นระหว่างรายการ */}
                        {idx < item.serviceReqList.length - 1 && (
                          <hr className="my-2 border-t border-gray-200" />
                        )}
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="text-gray-500"></div>
                )}
              </div>
            ),
            project_name: item.serviceReqList && item.serviceReqList.length > 0 && item.serviceReqList[0].project_name && item.serviceReqList[0].project_name != "null"
              ? item.serviceReqList[0].project_name
              : 'ไม่ระบุโครงการ',
            price: '10,000',
            price_real: '11,000',
            difference: '1000<br/>10%',
            contractor: item.contractor_name || 'ไม่ระบุผู้รับเหมา',
            plan: item.plan_days || 'ไม่ระบุ',
            plan_real: item.actual_days || '-',
            engineer: item.engineer_name || 'ไม่ระบุวิศวกร',
            recorder: `${item.action_name || 'ไม่ระบุ'}<br/>วันที่ ${item.create_date?.split(' ')[0] || ''}<br/>${item.create_date?.split(' ')[1] || ''}`,
            status: statusName,
            projectStatus_id: item.projectStatus_id || null,
            close_remark: item.close_remark || null,
            // Keep raw data for modal
            create_by_name: item.create_by_name || '',
            positions: item.positions || '',
            department_name: item.department_name || '',
            user_phone: item.user_phone || '',
            // เก็บ raw data สำหรับ print
            ...item, // spread raw data เพื่อให้มีข้อมูลครบ
          };
        });

        setBoqData(transformedData);
      } catch (err: any) {
        console.error('Error fetching BOQ data:', err);
        setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
        setBoqData([]);
      } finally {
        setLoading(false);
      }
    },
    [refetchTrigger, searchParams]
  );

  // Function to handle search with new parameters
  const handleSearch = (newParams: Partial<SearchParams>) => {
    // Check if this is a reset (has default reset params and no search filters)
    const isReset = newParams.includes_list === 1 &&
      newParams.perPage === 10 &&
      newParams.page === 1 &&
      newParams.status === 6 &&
      (newParams.ticket_no === undefined || newParams.ticket_no === '') &&
      (newParams.project_id === undefined || newParams.project_id === '') &&
      (newParams.supervisor_id === undefined || newParams.supervisor_id === '') &&
      (newParams.price_start === undefined || newParams.price_start === '') &&
      (newParams.price_end === undefined || newParams.price_end === '') &&
      (newParams.start_date === undefined || newParams.start_date === '') &&
      (newParams.end_date === undefined || newParams.end_date === '') &&
      (newParams.actual_end_start_date === undefined || newParams.actual_end_start_date === '') &&
      (newParams.actual_end_end_date === undefined || newParams.actual_end_end_date === '');

    let updatedParams: any;
    if (isReset) {
      updatedParams = {
        includes_list: 1,
        perPage: 10,
        page: 1,
        status: 6
      };
    } else {
      // For normal search, merge with existing params
      updatedParams = { ...searchParams, ...newParams, page: 1 };

      // Remove keys that are null or undefined to clear them from searchParams
      Object.keys(updatedParams).forEach((key: string) => {
        if (updatedParams[key] === null || updatedParams[key] === undefined) {
          delete updatedParams[key];
        }
      });

      // If status is explicitly set to undefined, remove it from params
      if (newParams.status === undefined) {
        const { status, ...paramsWithoutStatus } = updatedParams;
        updatedParams = paramsWithoutStatus;
      }
    }

    setSearchParams(updatedParams);
    // Trigger refetch for DataTableApi
    setRefetchTrigger((prev) => prev + 1);
  };

  const handleExportExcel = async () => {
    setIsExportExcelLoading(true);
    try {
      const queryParams = createBrcManagementListExportQuery('1', '9999');
      appendBrcManagementListFiltersFromSearch(queryParams, searchParams);

      const response = await callApi<BOQResponse>(`/v1/brc/management-list?${queryParams.toString()}`, 'GET');
      const exportData = response.data || [];

      if (exportData.length === 0) {
        Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลสำหรับส่งออก', 'info');
        return;
      }

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('BOQ List');

      // Set Column Widths
      worksheet.getColumn(1).width = 2; // A (narrow)
      worksheet.getColumn(2).width = 8; // B ลำดับ
      worksheet.getColumn(3).width = 22; // C เลขที่ใบแจ้งซ่อม
      worksheet.getColumn(4).width = 18; // D วันที่แจ้ง
      worksheet.getColumn(5).width = 25; // E ผู้แจ้ง
      worksheet.getColumn(6).width = 45; // F ชื่องานแจ้งซ่อม
      worksheet.getColumn(7).width = 25; // G บริษัท
      worksheet.getColumn(8).width = 25; // H สถานที่
      worksheet.getColumn(9).width = 22; // I พนง. บริหารโครงการ
      worksheet.getColumn(10).width = 22; // J พนง. ควบคุมงาน
      worksheet.getColumn(11).width = 22; // K หัวหน้าช่าง
      worksheet.getColumn(12).width = 20; // L ค่าใช้จ่ายประมาณการ
      worksheet.getColumn(13).width = 20; // M ค่าใช้จ่ายจริง
      worksheet.getColumn(14).width = 20; // N คงเหลือ
      worksheet.getColumn(15).width = 10; // O %
      worksheet.getColumn(16).width = 25; // P ผู้ปฏิบัติงาน
      worksheet.getColumn(17).width = 35; // Q ชื่อผู้รับเหมาภายนอก / ชื่อชุดช่าง A,B,C,D
      worksheet.getColumn(18).width = 15; // R วันที่เริ่มต้น (Plan)
      worksheet.getColumn(19).width = 15; // S วันที่สิ้นสุด (Plan)
      worksheet.getColumn(20).width = 12; // T จำนวนวัน (Plan)
      worksheet.getColumn(21).width = 15; // U วันที่เริ่มต้น (Real)
      worksheet.getColumn(22).width = 15; // V วันที่สิ้นสุด (Real)
      worksheet.getColumn(23).width = 12; // W จำนวนวัน (Real)
      worksheet.getColumn(24).width = 22; // X สถานะการอนุมัติ
      worksheet.getColumn(25).width = 22; // Y สถานะโครงการ

      // Header Colors and Fonts
      const headerFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF0070C0' }, // Standard Blue
      };
      const headerFont: Partial<ExcelJS.Font> = {
        color: { argb: 'FFFFFFFF' },
        bold: true,
      };
      const headerAlignment: Partial<ExcelJS.Alignment> = {
        vertical: 'middle',
        horizontal: 'center',
        wrapText: true,
      };
      const thinBorder: Partial<ExcelJS.Borders> = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };

      // Header Row 2 & 3 Merging
      const mergeRanges = [
        'B2:B3', 'C2:C3', 'D2:D3', 'E2:E3', 'F2:F3', 'G2:G3', 'H2:H3',
        'I2:I3', 'J2:J3', 'K2:K3', 'L2:L3', 'M2:M3', 'N2:N3', 'O2:O3',
        'P2:P3', 'Q2:Q3', 'R2:T2', 'U2:W2', 'X2:X3', 'Y2:Y3'
      ];
      mergeRanges.forEach(range => worksheet.mergeCells(range));

      // Row 2 Labels
      const row2 = worksheet.getRow(2);
      row2.getCell(2).value = 'ลำดับ';
      row2.getCell(3).value = 'เลขที่ใบแจ้งซ่อม';
      row2.getCell(4).value = 'วันที่แจ้ง';
      row2.getCell(5).value = 'ผู้แจ้ง';
      row2.getCell(6).value = 'ชื่องานแจ้งซ่อม';
      row2.getCell(7).value = 'บริษัท';
      row2.getCell(8).value = 'สถานที่';
      row2.getCell(9).value = 'พนง. บริหารโครงการ';
      row2.getCell(10).value = 'พนง. ควบคุมงาน';
      row2.getCell(11).value = 'หัวหน้าช่าง';
      row2.getCell(12).value = 'ค่าใช้จ่ายประมาณการ';
      row2.getCell(13).value = 'ค่าใช้จ่ายจริง';
      row2.getCell(14).value = 'คงเหลือ';
      row2.getCell(15).value = '%';
      row2.getCell(16).value = 'ผู้ปฏิบัติงาน';
      row2.getCell(17).value = 'ชื่อผู้รับเหมาภายนอก / ชื่อชุดช่าง A,B,C,D';
      row2.getCell(18).value = 'ระยะเวลาตามแผนโครงการ';
      row2.getCell(21).value = 'ระยะเวลาตามจริง';
      row2.getCell(24).value = 'สถานะการอนุมัติ';
      row2.getCell(25).value = 'สถานะโครงการ';

      // Row 3 Labels (Sub-headers)
      const row3 = worksheet.getRow(3);
      ['R', 'U'].forEach(col => row3.getCell(col).value = 'วันที่เริ่มต้น');
      ['S', 'V'].forEach(col => row3.getCell(col).value = 'วันที่สิ้นสุด');
      ['T', 'W'].forEach(col => row3.getCell(col).value = 'จำนวนวัน');

      // Apply Styling to Headers (Row 2 & 3)
      [2, 3].forEach(rowNum => {
        const row = worksheet.getRow(rowNum);
        row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
          if (colNumber >= 2 && colNumber <= 25) {
            cell.fill = headerFill;
            cell.font = headerFont;
            cell.alignment = headerAlignment;
            cell.border = thinBorder;
          }
        });
      });
      row2.height = 35;
      row3.height = 25;

      // Helper to format regular date (R-W)
      const formatDate = (dateStr: any) => {
        if (!dateStr) return '-';
        // Handle Thai BE strings "DD/MM/YYYY" or "DD/MM/YYYY HH:mm"
        if (typeof dateStr === 'string' && dateStr.includes('/')) {
          const parts = dateStr.split(' ');
          const d = dayjs(parts[0], 'DD/MM/YYYY', true);
          return d.isValid() ? d.format('DD/MM/YYYY') : '-';
        }
        const d = dayjs(dateStr);
        return d.isValid() ? d.format('DD/MM/YYYY') : '-';
      };

      // Helper to format Thai date (D)
      const formatThaiDateTime = (dateStr: any) => {
        if (!dateStr) return '-';
        if (typeof dateStr === 'string' && (dateStr.includes('/25') || dateStr.includes('-25'))) {
          return dateStr.includes(' น.') ? dateStr : dateStr + ' น.';
        }
        const d = dayjs(dateStr);
        if (!d.isValid()) return dateStr;
        return d.add(543, 'year').format('DD/MM/YYYY HH:mm น.');
      };

      // Add data rows starting from Row 4
      exportData.forEach((item, idx) => {
        const rowNum = 4 + idx;
        const row = worksheet.getRow(rowNum);

        const est_cost = parseFloat(item.estimated_cost) || 0;
        const act_cost = parseFloat(item.actual_cost) || 0;
        const balance = est_cost - act_cost;
        const diff_percent = est_cost !== 0 ? (((est_cost - act_cost) / est_cost) * 100) : 0;

        const serviceStatusIdFromApi = item.serviceStatus_id as number;
        const statusData = getServiceStatusByRunningNo(serviceStatusIdFromApi);
        const statusName = statusData?.serviceStatus_name ?? '';

        const createByName = item.create_by_name || '';
        const positionsStr = item.positions ? `ตำแหน่ง: ${item.positions}` : 'ตำแหน่ง: -';
        const departmentStr = item.department_name ? `แผนก: ${item.department_name}` : 'แผนก: -';

        const operatorText = item.is_responsible == 1 ? '- ช่าง PTG' : (item.is_responsible == 2 ? '- ผู้รับเหมา' : '-');

        let supplierText = '-';
        if (Array.isArray(item.supplierName) && item.supplierName.length > 0) {
          supplierText = item.supplierName.map((s: any) => s.supplierName || '').filter(Boolean).join(', \n');
        } else if (typeof item.supplierName === 'string') {
          supplierText = item.supplierName;
        } else {
          supplierText = item.contractor_name || '-';
        }

        // Mapping Data Columns B - Y (2 - 25)
        row.getCell(2).value = idx + 1; // B ลำดับ
        row.getCell(3).value = item.ticket_no || ''; // C เลขที่ใบแจ้งซ่อม
        row.getCell(4).value = formatThaiDateTime(item.create_date); // D วันที่แจ้ง
        row.getCell(5).value = `${createByName}\n${positionsStr}\n${departmentStr}`; // E ผู้แจ้ง (3 lines)
        row.getCell(6).value = item.problem_detail || item.serviceReqList?.[0]?.problem_detail || ''; // F ชื่องานแจ้งซ่อม
        row.getCell(7).value = item.company_name || ''; // G บริษัท
        row.getCell(8).value = item.serviceReqList?.[0]?.EquipLocation || item.EquipLocation || ''; // H สถานที่
        row.getCell(9).value = item.engineer_name || ''; // I พนง. บริหารโครงการ
        row.getCell(10).value = item.foreman_name || ''; // J พนง. ควบคุมงาน
        row.getCell(11).value = item.head_technician_name || ''; // K หัวหน้าช่าง
        row.getCell(12).value = est_cost; // L ค่าใช้จ่ายประมาณการ
        row.getCell(13).value = act_cost; // M ค่าใช้จ่ายจริง
        row.getCell(14).value = balance; // N คงเหลือ
        row.getCell(15).value = diff_percent; // O %
        row.getCell(16).value = operatorText; // P ผู้ปฏิบัติงาน (is_responsible)
        row.getCell(17).value = supplierText; // Q ชื่อผู้รับเหมา...

        // ระยะเวลาตามแผนโครงการ (R-T)
        row.getCell(18).value = formatDate(item.estimate_start_date);
        row.getCell(19).value = formatDate(item.estimate_end_date);
        row.getCell(20).value = item.estimate_days || 0;

        // ระยะเวลาตามจริง (U-W)
        row.getCell(21).value = formatDate(item.actual_start_date);
        row.getCell(22).value = formatDate(item.actual_end_date);
        row.getCell(23).value = item.actual_days || 0;

        row.getCell(24).value = statusName; // X สถานะการอนุมัติ

        // Y สถานะโครงการ - Map ID to Name
        const projectStatusMap: { [key: string]: string } = {
          '1': 'รออนุมัติโครงการ',
          '2': 'อยู่ระหว่างดำเนินงาน',
          '3': 'ดำเนินการแล้วเสร็จ',
          '4': 'ยกเลิก',
        };
        const pStatusId = String(item.projectStatus_id || '');
        row.getCell(25).value = projectStatusMap[pStatusId] || item.projectStatus_name || item.projectStatus_id || '-';

        // Styling for data row
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          if (colNumber >= 2 && colNumber <= 25) {
            cell.border = thinBorder;
            cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
          }
        });

        // Numeric alignments and formats
        [12, 13, 14, 15].forEach(col => {
          const cell = row.getCell(col);
          cell.alignment = { horizontal: 'right', vertical: 'top' };
          cell.numFmt = '#,##0.00';
        });

        row.getCell(2).alignment = { horizontal: 'center', vertical: 'top' };
      });

      // Write to buffer and save
      const buffer = await workbook.xlsx.writeBuffer();
      saveAs(new Blob([buffer]), `ตรวจสอบ_BOQ_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`);

    } catch (error) {
      console.error('Export Excel failed:', error);
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถส่งออก Excel ได้', 'error');
    } finally {
      setIsExportExcelLoading(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExportPdfLoading(true);
    try {
      const queryParams = createBrcManagementListExportQuery('1', '9999');
      appendBrcManagementListFiltersFromSearch(queryParams, searchParams);

      const response = await callApi<BOQResponse>(`/v1/brc/management-list?${queryParams.toString()}`, 'GET');
      const exportData = response.data || [];

      if (exportData.length === 0) {
        Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลสำหรับส่งออก', 'info');
        return;
      }

      await downloadBoqMonthlyConstructionStatusReportPdf(exportData as Record<string, unknown>[]);
    } catch (error) {
      console.error('Export PDF failed:', error);
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถส่งออก PDF ได้', 'error');
    } finally {
      setIsExportPdfLoading(false);
    }
  };

  // Handler for print
  const handlePrint = (id: string | number) => {
    // หา record จาก raw data ก่อน (ข้อมูลจาก API โดยตรง)
    let found = rawData.find((item: any) => item.serviceReq_id === id);

    // ถ้าไม่เจอใน raw data ลองหาใน transformed data (ซึ่งมี raw data spread ไว้แล้ว)
    if (!found) {
      const foundTransformed = boqData.find((item) => item.serviceReq_id === id);
      if (!foundTransformed) {
        console.warn('Record not found for print:', id);
        return;
      }
      found = foundTransformed as any;
    }

    console.log('found', found);

    const hasAssign =
      Array.isArray((found as any).serviceReqAssignData) &&
      (found as any).serviceReqAssignData.length > 0;

    console.log('hasAssign', hasAssign);
    if (hasAssign) {
      // เปิด modal ให้เลือกรายการ ticket_no_assign ก่อน
      setPendingRecord(found);
      setIsPickAssignOpen(true);
    } else {
      // ทำงานเดิม ใช้ ticket_no
      setSelectedPrintRecord(found || null);
      setIsPrintModalOpen(true);
    }
  };

  // Handler for approve print (ปุ่มพิมพ์ปุ่มที่ 2)
  const handleApprovePrint = (id: string | number) => {
    // หา record จาก raw data ก่อน (ข้อมูลจาก API โดยตรง)
    let found = rawData.find((item: any) => item.serviceReq_id === id);

    // ถ้าไม่เจอใน raw data ลองหาใน transformed data (ซึ่งมี raw data spread ไว้แล้ว)
    if (!found) {
      const foundTransformed = boqData.find((item) => item.serviceReq_id === id);
      if (!foundTransformed) {
        console.warn('Record not found for approve print:', id);
        return;
      }
      found = foundTransformed as any;
    }

    setSelectedApprovePrintRecord(found || null);
    setIsApprovePrintModalOpen(true);
  };

  const handleCancel = (id: string | number) => {
    const record = boqData.find((item: any) => item.serviceReq_id === id);
    if (record) {
      setSelectedCancelRecord({
        serviceReq_id: (record as any).serviceReq_id,
        ticket_no: (record as any).ticket_no ?? '',
        create_date: (record as any).create_date ?? '',
        create_by_name: (record as any).create_by_name ?? '',
        positions: (record as any).positions ?? '',
        department_name: (record as any).department_name ?? '',
        user_phone: (record as any).user_phone ?? '',
      });
    }
    setIsOpenCancel(true);
  };

  const handleCloseCancelModal = () => {
    setIsOpenCancel(false);
    setCancelComment('');
    setSelectedCancelRecord(null);
  };

  const handleCancelSubmit = async () => {
    if (!selectedCancelRecord || !cancelComment.trim()) {
      alert('กรุณาระบุเหตุผลที่ต้องการยกเลิก');
      return;
    }
    setIsCancelSubmitLoading(true);
    try {
      const cancelData = {
        serviceReq_id: selectedCancelRecord.serviceReq_id,
        ticket_no: selectedCancelRecord.ticket_no,
        cancel_reason: cancelComment.trim(),
      };
      await callApi('/v1/brc/management-cancel', 'POST', cancelData);
      Swal.fire('สำเร็จ', 'ยกเลิกใบแจ้งซ่อมเรียบร้อยแล้ว', 'success');
      handleCloseCancelModal();
      setRefetchTrigger((prev) => prev + 1);
    } catch (err: any) {
      console.error('Error canceling:', err);
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถยกเลิกได้', 'error');
    } finally {
      setIsCancelSubmitLoading(false);
    }
  };

  return (
    <div className="p-4">
      <ConstructPrintModal
        key={
          (selectedPrintRecord as any)?.ticket_no_assign ||
          (selectedPrintRecord as any)?.ticket_no ||
          "no-ticket"
        }
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={{
          section1: {
            source: 'repair_construction', // ระบุว่ามาจาก repair_construction เพื่อ map ข้อมูลให้ถูกต้อง
            type: (selectedPrintRecord as any)?.ticket_no_assign ? 2 : 1,
            id: selectedPrintRecord?.serviceReq_id,
            create_date: selectedPrintRecord?.create_date
              ? selectedPrintRecord.create_date.split(" ")[0]
              : "-",
            create_time: selectedPrintRecord?.create_date
              ? selectedPrintRecord.create_date.split(" ")[1] || "-"
              : "-",
            username: selectedPrintRecord?.create_by_name || selectedPrintRecord?.action_name || "-",
            user_code: selectedPrintRecord?.empCode || "-",
            position: selectedPrintRecord?.positions || "-",
            part_name: selectedPrintRecord?.part_name || "-",
            department: selectedPrintRecord?.department_name || "-",
            phone: selectedPrintRecord?.user_phone || "-",
            ticket_no: (selectedPrintRecord as any)?.ticket_no_assign
              ? (selectedPrintRecord as any).ticket_no_assign
              : (selectedPrintRecord as any)?.ticket_no || "-",
            ticket_no_assign: (selectedPrintRecord as any)?.ticket_no_assign || "-",
            ticket_no_assign_origin:
              (selectedPrintRecord as any)?.ticket_no_assign || null,
            ticket_no_assign_alt:
              (selectedPrintRecord as any)?.ticket_no_assign || undefined,
            assigned_date:
              (selectedPrintRecord as any)?.assigned_date ||
              selectedPrintRecord?.assigned_date ||
              "-",
            estimate_date:
              (selectedPrintRecord as any)?.estimate_date ||
              selectedPrintRecord?.estimate_date ||
              "-",
            status: selectedPrintRecord?.status || "-",
            serviceReq_assignList: Array.isArray(
              (selectedPrintRecord as any)?.serviceReq_assignList
            )
              ? (selectedPrintRecord as any).serviceReq_assignList.map((item: any) => ({
                ...item,
                xVehicleID_c: item.EquipID || item.xVehicleID_c || "",
              }))
              : Array.isArray(selectedPrintRecord?.serviceReqList)
                ? selectedPrintRecord.serviceReqList.map((item: any) => ({
                  ...item,
                  xVehicleID_c: item.EquipID || item.xVehicleID_c || "",
                }))
                : [],
            diagnosis:
              (selectedPrintRecord as any)?.diagnosis ??
              selectedPrintRecord?.diagnosis ??
              "-",
            carry_out_repairs:
              (selectedPrintRecord as any)?.carry_out_repairs ??
              selectedPrintRecord?.carry_out_repairs ??
              "-",
            serviceReq_date: selectedPrintRecord?.serviceReq_date || selectedPrintRecord?.create_date || "-",
            staff_list: Array.isArray((selectedPrintRecord as any)?.staff_list)
              ? (selectedPrintRecord as any).staff_list.map(
                (staff: any) => `${staff.firstName_th} ${staff.lastName_th}`
              )
              : [],
            problem_detail: selectedPrintRecord?.serviceReqList?.[0]?.problem_detail || "-",
          },
          section2: rawData.map((item: any) => ({
            ...item,
            // Map empCode ไปที่ user_part_code สำหรับรหัสพนักงาน
            user_part_code: item.empCode || item.user_part_code || "",
            // Map serviceReqList ให้ EquipID ไปที่ xVehicleID_c
            serviceReqList: Array.isArray(item.serviceReqList)
              ? item.serviceReqList.map((reqItem: any) => ({
                ...reqItem,
                xVehicleID_c: reqItem.EquipID || reqItem.xVehicleID_c || "",
              }))
              : item.serviceReqList,
          })),
        }}
      />


      <ConstructPrintModalApprove
        key={
          (selectedApprovePrintRecord as any)?.ticket_no_assign ||
          (selectedApprovePrintRecord as any)?.ticket_no ||
          "no-ticket-approve"
        }
        isOpen={isApprovePrintModalOpen}
        onClose={() => setIsApprovePrintModalOpen(false)}
        data={{
          section1: {
            source: 'repair_construction',
            type: (selectedApprovePrintRecord as any)?.ticket_no_assign ? 2 : 1,
            id: selectedApprovePrintRecord?.serviceReq_id,
            create_date: selectedApprovePrintRecord?.create_date
              ? selectedApprovePrintRecord.create_date.split(" ")[0]
              : "-",
            create_time: selectedApprovePrintRecord?.create_date
              ? selectedApprovePrintRecord.create_date.split(" ")[1] || "-"
              : "-",
            username: selectedApprovePrintRecord?.create_by_name || selectedApprovePrintRecord?.action_name || "-",
            user_code: selectedApprovePrintRecord?.empCode || "-",
            position: selectedApprovePrintRecord?.positions || "-",
            part_name: selectedApprovePrintRecord?.part_name || "-",
            department: selectedApprovePrintRecord?.department_name || "-",
            phone: selectedApprovePrintRecord?.user_phone || "-",
            ticket_no: (selectedApprovePrintRecord as any)?.ticket_no_assign
              ? (selectedApprovePrintRecord as any).ticket_no_assign
              : (selectedApprovePrintRecord as any)?.ticket_no || "-",
            ticket_no_assign: (selectedApprovePrintRecord as any)?.ticket_no_assign || "-",
            logoUrl: "/images/logo/logo.png",
            problem_detail: selectedApprovePrintRecord?.serviceReqList?.[0]?.problem_detail || "-",
          },
        }}
      />

      <PageBreadCrumb
        pageTitle="ตรวจสอบ BOQ"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'ตรวจสอบ BOQ']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm
          onSearch={handleSearch}
          onExportPdf={handleExportPdf}
          isExportPdfLoading={isExportPdfLoading}
          onExportExcel={handleExportExcel}
          isExportExcelLoading={isExportExcelLoading}
        />
        {/* Search and Filter */}
        <div ref={tableExportRef} className="mt-3 overflow-x-auto">
          <DataTable
            key={`datatable-${refetchTrigger}`}
            className="w-full text-sm"
            id={`boq-admin-director-check-table-${refetchTrigger}`}
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true, sortField: 'running_no' },
              {
                id: 'ticket_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => (
                  <div className="flex flex-col gap-1">
                    {row.serviceReq_id ? (
                      <a
                        href={`/BOQ-administration-director-check/view/step4/${row.serviceReq_id}?mode=view&type=undefined&no=`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#0d6efd', textDecoration: 'underline' }}
                      >
                        {value}
                      </a>
                    ) : (
                      <span>{value ?? '-'}</span>
                    )}
                    {row.jr_ticket_no && (
                      <span className="inline-flex w-fit items-center rounded bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200 dark:bg-blue-900/30 dark:text-blue-300">
                        แจ้งซ่อม: {row.jr_ticket_no}
                      </span>
                    )}
                  </div>
                ),
              },
              {
                id: 'create_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p style={{ marginTop: 0 }}>{value && `${value} น.`}</p>,
              },
              {
                id: 'service_contact',
                label: 'ผู้ขอรับบริการ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'problem',
                label: 'ปัญหาที่แจ้งซ่อม',
                align: 'center',
                sortable: true,
                width: '380px',
                renderCell: (value) => <div className="text-blue-800">{value}</div>,
              },
              {
                id: 'company_name',
                label: 'บริษัท',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'estimated_cost',
                label: 'ราคาประมาณการ',
                align: 'right',
                nowrap: true,
                sortable: true,
                renderCell: (value) => {
                  if (value === null || value === undefined) {
                    return <div>-</div>;
                  }
                  const numValue = typeof value === 'number' ? value : parseFloat(String(value));
                  if (isNaN(numValue)) {
                    return <div>-</div>;
                  }
                  return <div dangerouslySetInnerHTML={{
                    __html: numValue.toLocaleString('th-TH', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })
                  }} />;
                },
              },
              {
                id: 'actual_cost',
                label: 'ค่าใช้จ่ายจริง',
                align: 'right',
                nowrap: true,
                sortable: true,
                renderCell: (value) => {
                  if (value === null || value === undefined) {
                    return <div>-</div>;
                  }
                  const numValue = typeof value === 'number' ? value : parseFloat(String(value));
                  if (isNaN(numValue)) {
                    return <div>-</div>;
                  }
                  return <div dangerouslySetInnerHTML={{
                    __html: numValue.toLocaleString('th-TH', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })
                  }} />;
                },
              },
              {
                id: 'difference',
                label: 'ผลต่าง',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => {
                  const estimated_cost = typeof row.estimated_cost === 'number'
                    ? row.estimated_cost
                    : typeof row.estimated_cost === 'string'
                      ? parseFloat(row.estimated_cost) || 0
                      : 0;

                  const actual_cost = typeof row.actual_cost === 'number'
                    ? row.actual_cost
                    : typeof row.actual_cost === 'string'
                      ? parseFloat(row.actual_cost) || 0
                      : 0;

                  const difference = estimated_cost !== 0
                    ? ((estimated_cost - actual_cost) / estimated_cost) * 100
                    : 0;

                  return <div dangerouslySetInnerHTML={{ __html: String(difference.toFixed(2)) + " %" }} />;
                },
              },
              {
                id: 'contractor',
                label: 'ผู้รับเหมา',
                align: 'center',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'estimate_days',
                label: 'ระยะเวลาตามแผน',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => {
                  const isApproved = (row as any).status === 'อนุมัติ';
                  const start = (row as any).estimate_start_date;
                  const end = (row as any).estimate_end_date;
                  // ระยะเวลาตามแผน: ถ้ามีค่า แสดงได้เลย ไม่ต้องรอสถานะ "ดำเนินการแล้วเสร็จ" (รูปแบบ ชม. นาที)
                  const planMinutesRaw = (row as any).work_time_total_minutes;
                  const planHours = (row as any).work_time_total_hours;
                  const planTotalMin =
                    planMinutesRaw !== null && planMinutesRaw !== undefined && planMinutesRaw !== ''
                      ? Math.max(0, Math.round(Number(planMinutesRaw)))
                      : planHours !== null && planHours !== undefined && planHours !== ''
                        ? Math.max(0, Math.round(Number(planHours) * 60))
                        : null;
                  const planHoursNode =
                    planTotalMin !== null && !Number.isNaN(planTotalMin)
                      ? <div className="text-xs text-gray-500">({Math.floor(planTotalMin / 60)} ชม. {planTotalMin % 60} นาที)</div>
                      : null;

                  if (isApproved && start && end) {
                    return (
                      <div className="text-center">
                        <div>{value ?? 0} วัน</div>
                        <div className="text-xs text-gray-500">
                          ({formatDateTimeThai(start).split(' ')[0]} - {formatDateTimeThai(end).split(' ')[0]})
                        </div>
                        {planHoursNode}
                      </div>
                    );
                  }
                  return (
                    <div className="text-center">
                      <div>{value ?? 0} วัน</div>
                      {planHoursNode}
                    </div>
                  );
                },
              },
              {
                id: 'plan_real',
                label: 'ระยะเวลาตามจริง',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => {
                  const isApproved = (row as any).status === 'อนุมัติ';
                  const start = (row as any).actual_start_date;
                  const end = (row as any).actual_end_date;
                  // แสดง จำนวน ชม. นาที เฉพาะรายการที่สถานะโครงการเป็น "ดำเนินการแล้วเสร็จ" (projectStatus_id = 3)
                  const isProjectDone = Number((row as any).projectStatus_id) === 3;
                  const actualMinutesRaw = (row as any).actual_work_minutes_total;
                  const actualHours = (row as any).actual_work_hours_total;
                  const actualTotalMin =
                    actualMinutesRaw !== null && actualMinutesRaw !== undefined && actualMinutesRaw !== ''
                      ? Math.max(0, Math.round(Number(actualMinutesRaw)))
                      : actualHours !== null && actualHours !== undefined && actualHours !== ''
                        ? Math.max(0, Math.round(Number(actualHours) * 60))
                        : null;
                  const actualHoursNode =
                    isProjectDone && actualTotalMin !== null && !Number.isNaN(actualTotalMin)
                      ? <div className="text-xs text-gray-500">({Math.floor(actualTotalMin / 60)} ชม. {actualTotalMin % 60} นาที)</div>
                      : null;

                  if (isApproved && start && end) {
                    return (
                      <div className="text-center">
                        <div>{value || '-'} {value && value !== '-' ? 'วัน' : ''}</div>
                        <div className="text-xs text-gray-500">
                          ({formatDateTimeThai(start).split(' ')[0]} - {formatDateTimeThai(end).split(' ')[0]})
                        </div>
                        {actualHoursNode}
                      </div>
                    );
                  }
                  return (
                    <div className="text-center">
                      <div>{value || '-'} {value && value !== '-' ? 'วัน' : ''}</div>
                      {actualHoursNode}
                    </div>
                  );
                },
              },
              {
                id: 'engineer_name',
                label: 'วิศวกร',
                align: 'center',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'foreman_name',
                label: 'ผู้ควบคุมงาน',
                align: 'center',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value, row: RowData) => {
                  console.log("row : ", row)
                  const statusApproveRaw =
                    (row as any).status_approve ??
                    (row as any).approve_status ??
                    (row as any).statusApprove ??
                    (row as any).approveStatus ??
                    null;
                  const statusApprove = Number(statusApproveRaw ?? 0);

                  const isNoBoq = Number((row as any).is_boq ?? 0) === 1;

                  const approveByName = isNoBoq
                    ? (row as any).approve_by_name_step3 || ''
                    : statusApprove === 1
                      ? (row as any).approve_by_name_step5
                      : statusApprove === 2
                        ? (row as any).approve_by_name_step6
                        : '';

                  const approveDateRaw = isNoBoq
                    ? (row as any).approve_date_step3 || ''
                    : statusApprove === 1
                      ? (row as any).approve_date_step5
                      : statusApprove === 2
                        ? (row as any).approve_date_step6
                        : '';

                  const approveDateStr = String(approveDateRaw || '').trim();
                  const normalizedApproveDate =
                    approveDateStr && !approveDateStr.startsWith('1900-01-01')
                      ? /^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}/.test(approveDateStr)
                        ? approveDateStr.replace(' ', 'T')
                        : approveDateStr
                      : '';

                  const approveDateTime = normalizedApproveDate ? formatDateTimeThai(normalizedApproveDate) : '';
                  // ต้องการ "วันที่" อย่างเดียว (ไม่เอาเวลา) และไม่ให้ขึ้นบรรทัดใหม่
                  const approveDate = approveDateTime ? approveDateTime.split(' ')[0] : '';

                  return (
                    <>
                      <StatusServiceBadge status={value as string} />
                      <br />

                      <div className="relative group max-w-[280px] mx-auto text-center flex flex-col items-center">
                        <div
                          className="truncate text-center text-xs text-red-600 w-full"
                          dangerouslySetInnerHTML={{
                            __html:
                              row.serviceStatus_id === 11
                                ? (row.cancel_reason ?? '')
                                : row.serviceStatus_id === 9
                                  ? (row.approve_remark ?? '')
                                  : '',
                          }}
                        />

                        {(row.serviceStatus_id === 11 && row.cancel_reason) ||
                          (row.serviceStatus_id === 9 && row.approve_remark) ? (
                          <div
                            className="absolute z-[9999] hidden w-max max-w-xs whitespace-normal rounded bg-black px-3 py-2 text-xs text-white shadow-lg text-center group-hover:block bottom-full mb-1 left-1/2 -translate-x-1/2"
                            dangerouslySetInnerHTML={{
                              __html:
                                row.serviceStatus_id === 11
                                  ? (row.cancel_reason ?? '')
                                  : (row.approve_remark ?? ''),
                            }}
                          />
                        ) : null}
                      </div>

                      {row.serviceStatus_id === 9 && (
                        <div className="mt-1 text-[11px] leading-tight text-gray-700">
                          <div className="whitespace-nowrap">
                            by {approveByName || '-'}
                          </div>
                          <div className="whitespace-nowrap">
                            วันที่อนุมัติ {approveDate || '-'}
                          </div>
                        </div>
                      )}
                    </>
                  );
                },
              },
              {
                id: 'projectStatus',
                label: 'สถานะโครงการ',
                align: 'left',
                sortable: true,
                nowrap: false,
                width: '200px',
                renderCell: (_, row) => {
                  const projectStatusId = (row as any).projectStatus_id;
                  const closeRemark = (row as any).close_remark;
                  const projectStatusMap: { [key: number]: string } = {
                    1: 'รออนุมัติโครงการ',
                    2: 'อยู่ระหว่างดำเนินงาน',
                    3: 'ดำเนินการแล้วเสร็จ',
                    4: 'ยกเลิก',
                  };
                  const statusText = projectStatusId ? projectStatusMap[projectStatusId] || '-' : '-';
                  const remarkText = closeRemark || '-';
                  return (
                    <div className="text-left text-xs" style={{ minWidth: '200px', width: '200px', display: 'block' }}>
                      <div><strong>สถานะ :</strong> {statusText}</div>
                      <div><strong>หมายเหตุ :</strong> {remarkText}</div>
                    </div>
                  );
                },
                ...({ tdStyle: { minWidth: '200px', width: '200px' } } as any),
              },
              {
                id: 'reCheck_by_name',
                label: 'ผู้บันทึก',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => {
                  if (value === null || value === undefined || value === '') {
                    return <div>-</div>;
                  }
                  return <div dangerouslySetInnerHTML={{ __html: String(value) }} />;
                },
              },
              {
                id: 'reCheck_date',
                label: 'วันที่บันทึก',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p style={{ marginTop: 0 }}>{value && `${value} น.`}</p>,
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => {
                  const isApproved = (row as any).status === 'อนุมัติ';
                  // const isProjectDone = Number((row as any).projectStatus_id) === 3;
                  // เคยต่อท้าย URL: isProjectDone ? '?mode=view' : '' — ปิดการใช้งานชั่วคราว
                  return (
                    <div className="flex items-center justify-center gap-2">
                      <TableActions
                        id={String(row.serviceReq_id)}
                        viewHref="/BOQ-administration-director-check/view/step4/"
                        onCheck={row.serviceStatus_id === 6 ? (id) => router.push(`/BOQ-administration-director-check/form/step4/${id}`) : undefined}
                        onCancel={[1, 3, 5, 6].includes(Number(row.serviceStatus_id)) ? (id) => handleCancel(id) : undefined}
                        onCloseProject={row.serviceStatus_id === 9 ? (id) => router.push(`/BOQ-administration-director-check/close-project/${id}`) : undefined}
                        onPrint={(id) => handlePrint(id)}
                      />

                      {/* {isApproved && ( */}
                      <Tooltip content="พิมพ์ใบบันทึกการตรวจสอบโครงการ">
                        <button
                          onClick={() => handleApprovePrint((row as any).serviceReq_id)}
                          className="mb-2 inline-flex items-center justify-center rounded-lg p-1 font-medium transition hover:bg-blue-600 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700 relative"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                            className="h-5 w-5 absolute -right-1 -top-1 z-20"
                          >
                            <circle cx="12" cy="12" r="10" fill="black" stroke="none" />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={3}
                              stroke="white"
                              fill="none"
                              d="M9 12l2 2 4-4"
                            />
                          </svg>
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                            className="h-5 w-5 relative z-10"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z"
                            />
                          </svg>
                        </button>
                      </Tooltip>
                      {/* )} */}
                    </div>
                  );
                },
              },
            ]}
            data={boqData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="running_no"
            defaultSortDirection="desc"
            stateSave={false}
            stateDuration={0}
          />
        </div>
      </div>

      <Modal
        isOpen={isOpenCancel}
        onClose={handleCloseCancelModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิก
        </h4>
        <p>เลขที่แจ้งซ่อม : {selectedCancelRecord?.ticket_no ?? '-'}</p>
        <p>วันที่แจ้ง : {selectedCancelRecord?.create_date ?? '-'}</p>
        <p>ผู้ขอรับบริการ : {selectedCancelRecord?.create_by_name ?? '-'}</p>
        <p>ตำแหน่ง : {selectedCancelRecord?.positions ?? '-'}</p>
        <p>แผนก : {selectedCancelRecord?.department_name ?? '-'}</p>
        <p>โทร : {selectedCancelRecord?.user_phone ?? '-'}</p>
        <br />
        <TextArea
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิก..."
          value={cancelComment}
          onChange={(e) => setCancelComment(e.target.value)}
        />
        <div className="flex justify-end gap-2 mt-2">
          <button
            type="button"
            onClick={handleCancelSubmit}
            disabled={isCancelSubmitLoading || !cancelComment.trim()}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-70 disabled:cursor-not-allowed
              ${!cancelComment.trim() || isCancelSubmitLoading
                ? 'bg-gray-400 cursor-not-allowed text-white'
                : 'bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 text-white'}`}
          >
            {isCancelSubmitLoading && (
              <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            )}
            บันทึก
          </button>
          <button
            type="button"
            onClick={handleCloseCancelModal}
            disabled={isCancelSubmitLoading}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
    </div>
  );
}
