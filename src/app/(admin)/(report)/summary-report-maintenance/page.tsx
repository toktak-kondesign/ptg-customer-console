'use client';
import { useState, useCallback, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import SearchForm from './searchForm';
import callApi, { API_BASE_URL } from '@/services/api';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/th';
import Star from '@/components/ui/badges/StarDisplay';
import PrintModal from '@/components/pdf/PrintModal';

interface FilterData {
  searchTerm?: string;
  serviceTypeFilter?: string;
  statusFilter?: string;
  startDate?: string;
  endDate?: string;
  company_id?: string;
  part_id?: string;
  department_id?: string;
  subdepartment_id?: string;
}

const SearchParamsHandler = ({
  onFiltersChange,
}: {
  onFiltersChange: (filters: FilterData) => void;
}) => {
  const searchParams = useSearchParams();

  useEffect(() => {
    const urlStatus = searchParams?.get('status');
    if (urlStatus && urlStatus !== '') {
      onFiltersChange({ statusFilter: urlStatus });
    } else {
      onFiltersChange({ statusFilter: '' });
    }
  }, [searchParams, onFiltersChange]);

  return null; // This component doesn't render anything
};

export default function ServiceTypePage() {
  dayjs.extend(buddhistEra);
  dayjs.extend(customParseFormat);
  dayjs.locale('th');

  const [filters, setFilters] = useState<FilterData>({});
  const [data, setData] = useState<RowData[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState<RowData | null>(null);
  const [isPickAssignOpen, setIsPickAssignOpen] = useState<boolean>(false);
  const [pendingRecord, setPendingRecord] = useState<RowData | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Callback function to handle filter changes from URL params
  const handleFiltersChange = useCallback((newFilters: FilterData) => {
    setFilters((prev: FilterData) => ({
      ...prev,
      ...newFilters,
    }));
  }, []);

  const formatDateThai = (dateString?: string) => {
    if (!dateString) return '-';
    return dayjs(dateString).format('DD/MM/BBBB HH:mm') + ' น.';
  };

  function parseThaiDate(thaiDateString: string, isEndDate = false): string {
    const date = dayjs(thaiDateString, 'D MMMM BBBB', 'th');
    if (!date.isValid()) return '';
    return date.format(`YYYY-MM-DD ${isEndDate ? '23:59:59' : '00:00:00'}`);
  }

  const fetchServiceList = useCallback(
    async ({
      page = 1,
      pageSize = 10,
      sortColumn = 'create_date',
      sortDirection = 'desc',
      ...extraFilters
    }: {
      page?: number;
      pageSize?: number;
      sortColumn?: string | null;
      sortDirection?: 'asc' | 'desc';
      [key: string]: unknown;
    } = {}) => {
      setLoading(true);
      try {
        const merged = { ...filters, ...extraFilters };
        const query = new URLSearchParams({
          page: page.toString(),
          perPage: pageSize.toString(),
          order: sortColumn || '',
          sort: sortDirection,
          ...(merged.searchTerm && { search: merged.searchTerm }),
          ...(merged.serviceTypeFilter && { service_type: merged.serviceTypeFilter }),
          ...(merged.startDate && {
            startDate: parseThaiDate(merged.startDate),
          }),
          ...(merged.endDate && {
            endDate: parseThaiDate(merged.endDate, true),
          }),
          ...(merged.company_id && { company_id: merged.company_id }),
          ...(merged.part_id && { part_id: merged.part_id }),
          ...(merged.department_id && { department_id: merged.department_id }),
          ...(merged.subdepartment_id && { subdepartment_id: merged.subdepartment_id }),
          ...(merged.statusFilter && { serviceStatus_id: merged.statusFilter }),
        });

        // Build API URL with dynamic status filter
        let apiUrl = `${API_BASE_URL}/v1/repair-service-records/listDataDashboard?${query.toString()}&includes_services=1`;

        // If no status filter is provided, default to status 2 (รอมอบหมายงานช่าง)
        if (!merged.statusFilter) {
          apiUrl += '&serviceStatus_id=';
        }

        const response = await callApi<{
          data: RowData[];
          total: number;
        }>(apiUrl);

        const enrichedData = response.data.map((item, idx) => ({
          ...item,
          id: (page - 1) * pageSize + idx + 1,
          ticket_no: `${item.ticket_no}`,
          action_name: `
          ${item.action_name ?? ''}<br/>
          ตำแหน่ง ${item.positions ?? '-'}<br/>
          <span style="color:#858585">แผนก ${item.department_name ?? '-'}</span><br/>
          <span style="color:#858585">โทร. ${item.user_phone ?? '-'}</span>
        `,
          service_items: item.service_items || '',
          result: (() => {
            const resultText = item.result ?? '';
            const cost = item.cost_amount ?? null;
            if (cost && !isNaN(Number(cost))) {
              const formattedCost = Number(cost).toLocaleString();
              return `${resultText}<br/><span style="color:red">ค่าใช้จ่าย : ${formattedCost} บาท</span>`;
            }
            return resultText;
          })(),
          status: item.status || '',
          service_progress: Number(item.service_progress ?? 0),
        }));

        setData(enrichedData);
        setTotalCount(response.total);
      } catch (error) {
        console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
      } finally {
        setLoading(false);
      }
    },
    [filters],
  );

  // Load data when filters change from URL
  useEffect(() => {
    if (Object.keys(filters).length > 0) {
      fetchServiceList({ page: 1, pageSize: 10, ...filters });
    }
  }, [filters, fetchServiceList]);

  const handleSearch = useCallback(
    (newFilters: FilterData) => {
      // แทนที่จะ merge ให้ใช้ newFilters โดยตรง เพื่อให้การ reset ทำงานได้ถูกต้อง
      setFilters(newFilters);
      setRefetchTrigger((prev: number) => prev + 1);
      fetchServiceList({ page: 1, pageSize: 10, ...newFilters });
    },
    [fetchServiceList],
  );

  const handlePrint = (id: string | number) => {
    const found = data.find((item) => item.serviceReq_id === id);
    if (!found) return;

    const hasAssign =
      Array.isArray((found as Record<string, unknown>).serviceReqAssignData) &&
      ((found as Record<string, unknown>).serviceReqAssignData as unknown[]).length > 0;

    if (hasAssign) {
      setPendingRecord(found);
      setIsPickAssignOpen(true);
    } else {
      setSelectedRecord(found || null);
      setIsPrintModalOpen(true);
    }
  };

  const proceedPrintWithAssign = (assign: Record<string, unknown>) => {
    if (!pendingRecord) return;
    const a = JSON.parse(JSON.stringify(assign));

    const merged = {
      ...pendingRecord,
      ticket_no_assign: a?.ticket_no_assign,
      ticket_no: (pendingRecord as Record<string, unknown>)?.ticket_no,
      assigned_date: a?.assigned_date || (pendingRecord as Record<string, unknown>)?.assigned_date,
      estimate_date: a?.estimate_date || (pendingRecord as Record<string, unknown>)?.estimate_date,
      serviceReq_assignList: a?.serviceReq_assignList || [],
      diagnosis: a?.diagnosis ?? (pendingRecord as Record<string, unknown>)?.diagnosis,
      carry_out_repairs:
        a?.carry_out_repairs ?? (pendingRecord as Record<string, unknown>)?.carry_out_repairs,
      serviceReqAssign_id: a?.serviceReqAssign_id,
    };

    setSelectedRecord(merged as RowData);
    setIsPrintModalOpen(true);
  };

  return (
    <div className="p-4">
      <Suspense fallback={null}>
        <SearchParamsHandler onFiltersChange={handleFiltersChange} />
      </Suspense>
      <Modal
        isOpen={isPickAssignOpen}
        onClose={() => {
          setIsPickAssignOpen(false);
          setPendingRecord(null);
        }}
        className="max-w-[480px] p-5 lg:p-8"
      >
        <h4 className="mb-4 text-lg font-medium text-gray-800 dark:text-white/90">
          เลขที่แจ้งซ่อม {pendingRecord?.ticket_no}
        </h4>

        <div className="space-y-2">
          {Array.isArray((pendingRecord as Record<string, unknown>)?.serviceReqAssignData) &&
            (
              (pendingRecord as Record<string, unknown>)?.serviceReqAssignData as Record<
                string,
                unknown
              >[]
            ).map((assign: Record<string, unknown>) => (
              <button
                key={assign?.serviceReqAssign_id as string}
                type="button"
                title={assign?.ticket_no_assign as string}
                onClick={() => proceedPrintWithAssign(assign)}
                className="w-full rounded-md border px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                <div className="font-medium">{(assign?.ticket_no_assign as string) || '-'}</div>
                <div className="text-xs text-gray-500">
                  วันที่มอบหมาย: {formatDateThai(assign?.assigned_date as string) ?? '-'}
                </div>
                <div className="text-xs text-gray-500">
                  ประเมินเสร็จ: {formatDateThai(assign?.estimate_date as string) ?? '-'}
                </div>
                {
                  (assign?.finish_date && (
                    <div className="text-xs text-gray-500">
                      เสร็จสิ้นภายในวันที่ {formatDateThai(String(assign.finish_date)) ?? '-'}
                    </div>
                  )) as React.ReactNode
                }
              </button>
            ))}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setIsPickAssignOpen(false);
              setPendingRecord(null);
            }}
            className="rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ปิด
          </button>
        </div>
      </Modal>

      <PrintModal
        key={
          String((selectedRecord as Record<string, unknown>)?.ticket_no_assign) ||
          String((selectedRecord as Record<string, unknown>)?.ticket_no) ||
          'no-ticket'
        }
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={{
          section1: {
            type: (selectedRecord as Record<string, unknown>)?.ticket_no_assign ? 2 : 1,

            id: selectedRecord?.serviceReq_id,

            create_date: selectedRecord?.create_date
              ? String(selectedRecord.create_date).split(' ')[0]
              : '-',
            create_time: selectedRecord?.create_date
              ? String(selectedRecord.create_date).split(' ')[1] || '-'
              : '-',

            username: selectedRecord?.create_by_name || '-',
            user_code: selectedRecord?.empCode || '-',
            position: selectedRecord?.positions || '-',
            part_name: selectedRecord?.part_name || '-',
            department: selectedRecord?.department_name || '-',
            phone: selectedRecord?.user_phone || '-',

            ticket_no: (selectedRecord as Record<string, unknown>)?.ticket_no_assign
              ? String((selectedRecord as Record<string, unknown>).ticket_no_assign)
              : String((selectedRecord as Record<string, unknown>)?.ticket_no) || '-',

            ticket_no_assign:
              String((selectedRecord as Record<string, unknown>)?.ticket_no_assign) || '-',
            ticket_no_assign_origin:
              (selectedRecord as Record<string, unknown>)?.ticket_no_assign || null,

            ticket_no_assign_alt:
              (selectedRecord as Record<string, unknown>)?.ticket_no_assign || undefined,

            assigned_date:
              String((selectedRecord as Record<string, unknown>)?.assigned_date) ||
              String(selectedRecord?.assigned_date) ||
              '-',
            estimate_date:
              String((selectedRecord as Record<string, unknown>)?.estimate_date) ||
              String(selectedRecord?.estimate_date) ||
              '-',

            status: selectedRecord?.status || '-',

            serviceReq_assignList: Array.isArray(
              (selectedRecord as Record<string, unknown>)?.serviceReq_assignList,
            )
              ? (selectedRecord as Record<string, unknown>).serviceReq_assignList
              : [],

            diagnosis:
              String((selectedRecord as Record<string, unknown>)?.diagnosis) ??
              String(selectedRecord?.diagnosis) ??
              '-',
            carry_out_repairs:
              String((selectedRecord as Record<string, unknown>)?.carry_out_repairs) ??
              String(selectedRecord?.carry_out_repairs) ??
              '-',

            serviceReq_date: selectedRecord?.serviceReq_date || '-',
            staff_list: Array.isArray((selectedRecord as Record<string, unknown>)?.staff_list)
              ? (
                  (selectedRecord as Record<string, unknown>).staff_list as Record<
                    string,
                    unknown
                  >[]
                ).map(
                  (staff: Record<string, unknown>) => `${staff.firstName_th} ${staff.lastName_th}`,
                )
              : [],
          },
          section2: data,
        }}
      />

      <PageBreadCrumb
        pageTitle="สรุปรายงานการซ่อมบำรุง"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'สรุปรายงานการซ่อมบำรุง']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        <SearchForm onSearch={handleSearch} initialFilters={filters} />
        <div className="mt-3">
          <DataTable
            key={refetchTrigger}
            className="w-full text-sm"
            id="user-groups-tables"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'ticket_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <a
                    href={`/repair-service-records/tracking/${value}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 underline"
                  >
                    {value}
                  </a>
                ),
              },
              {
                id: 'create_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p>{value && `${value} น.`}</p>,
              },
              {
                id: 'action_name',
                label: 'ผู้ขอรับบริการ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'detail',
                label: 'รายละเอียด',
                align: 'left',
                width: '200px',
                sortable: true,
                renderCell: (_: unknown, row: RowData) => {
                  const list = (
                    Array.isArray((row as Record<string, unknown>).serviceReq_assignList) &&
                    ((row as Record<string, unknown>).serviceReq_assignList as unknown[]).length > 0
                      ? (row as Record<string, unknown>).serviceReq_assignList
                      : Array.isArray((row as Record<string, unknown>).serviceReqList)
                      ? (row as Record<string, unknown>).serviceReqList
                      : []
                  ) as Record<string, unknown>[];

                  if (!Array.isArray(list) || list.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                    <div className="whitespace-normal break-words w-[360px] min-w-[200px] max-w-[360px]">
                      {list.map((item: Record<string, unknown>, idx: number) => {
                        const vehicle = (item.xVehicleID_c ?? item.xvehicleid_c ?? '') as string;
                        const equip = (item.EquipDescription ??
                          item.equipDescription ??
                          '') as string;
                        const problem = (item.problem_detail ?? item.problemDetail ?? '') as string;
                        const repairs = Array.isArray(item.repair_list) ? item.repair_list : [];

                        return (
                          <div
                            key={
                              (item.serviceReqList_id ??
                                item.serviceReq_assignList_id ??
                                idx) as string
                            }
                            className="mb-2"
                          >
                            <div className="font-medium text-gray-900">
                              {vehicle}
                              {vehicle && equip ? ' | ' : ''}
                              {equip}
                            </div>

                            {problem && <div className="text-gray-900">{problem}</div>}

                            {repairs.length > 0 && (
                              <ul className="list-disc pl-5 mt-1 text-sm text-gray-700">
                                {repairs.map((r: Record<string, unknown>, i: number) => (
                                  <li key={(r.repair_list_id ?? i) as string}>
                                    {r.repair_list_name as string}
                                  </li>
                                ))}
                              </ul>
                            )}

                            {idx < list.length - 1 && (
                              <hr className="my-2 border-t border-gray-200" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                },
              },
              {
                id: 'service_items',
                label: 'จำนวนรายการ',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => {
                  const val = Number(row.service_items);
                  return isNaN(val) ? 0 : val;
                },
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => (
                  <>
                    {value ? <StatusServiceBadge status={value.toString()} /> : ''}
                    <br />
                    {row.is_assessment ? <Star rating={row.assessment_star} /> : ''}
                  </>
                ),
              },
              {
                id: 'percen',
                label: '% งานแล้วเสร็จ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <ProgressBar
                    value={typeof value === 'number' && !isNaN(value) ? value : 0}
                    height="6"
                    displayText={true}
                  />
                ),
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => (
                  <TableActions
                    id={row.serviceReq_id} // Encrypt the ID for security in URLs
                    viewHref="/summary-report-maintenance/form"
                    onPrint={(id) => handlePrint(id)}
                  />
                ),
              },
            ]}
            data={data}
            hasPagination={true}
            onFetchData={fetchServiceList}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="create_date"
            defaultSortDirection="desc"
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
