'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
// import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { FaPaperclip } from 'react-icons/fa';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import callApi from '@/services/api';
import { hr } from 'date-fns/locale';

// Interface for API response
interface AssignTaskResponse {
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
  project_id?: string;
}

interface TaskData {
  id: number;
  serviceReq_id: string;
  ticket_no: string;
  service_items: number;
  create_date: string;
  service_contact: string;
  project_no: string;
  project_name: string;
  engineer: string;
  engineer_id: string | null;
  boq_status: number | null;
  PCTechnician: string;
  status: string;
  create_by_name: string;
  positions: string;
  department_name: string;
  user_phone: string;
  serviceReqList?: any[];
  serviceStatus_id: number;
  engineer_name: string;
}

export default function AssignTaskPage() {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [isAcceptingTask, setIsAcceptingTask] = useState(false);

  // API states
  const [assignTaskData, setAssignTaskData] = useState<RowData[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useState<SearchParams>({
    includes_list: 1,
    perPage: 10,
    page: 1,
    status: 5
  });

  // Function to fetch assign task data from API
  const fetchAssignTaskData = async (params: SearchParams = searchParams) => {
    setLoading(true);
    setError(null);

    try {
      const queryParams = new URLSearchParams();

      // Add parameters to query string
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, String(value));
        }
      });

      const url = `/v1/brc/management-list?${queryParams.toString()}`;
      const response = await callApi<AssignTaskResponse>(url, 'GET');

      // Transform API data to match table format
      const transformedData = response.data.map((item: any, index: number) => ({
        id: item.id || index + 1,
        serviceReq_id: item.serviceReq_id || '',
        ticket_no: item.ticket_no || '',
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
                    <div className="text-gray-700">โครงการ : {reqItem.project_name || 'ไม่ระบุโครงการ'}</div>
                    <p className="min-w-sm max-w-sm text-sm text-gray-400 line-clamp-3 text-start overflow-hidden cursor-help" style={{ wordBreak: 'break-word' }}>
                      {reqItem.problem_detail || 'ไม่ระบุรายละเอียดปัญหา'}
                    </p>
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
        status: item.serviceStatus_id === 5 ? 'รอวิศวกรบันทึก BOQ' : 'รอตรวจสอบ BOQ',
        engineer: item.engineer_name || '',
        engineer_id: item.engineer_id || null,
        boq_status: item.boq_status || null,
        // Keep raw data for modal
        create_by_name: item.create_by_name || '',
        positions: item.positions || '',
        department_name: item.department_name || '',
        user_phone: item.user_phone || '',
        serviceReqList: item.serviceReqList || [],
      }));

      setAssignTaskData(transformedData);
    } catch (err: any) {
      console.error('Error fetching assign task data:', err);
      setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
      // Use fallback data on error
      setAssignTaskData([]);
    } finally {
      setLoading(false);
    }
  };

  // Function to handle search with new parameters
  const handleSearch = (newParams: Partial<SearchParams>) => {
    // Check if this is a reset (has default reset params and no search filters)
    const isReset = newParams.includes_list === 1 &&
      newParams.perPage === 10 &&
      newParams.page === 1 &&
      newParams.status === 5 &&
      (newParams.ticket_no === undefined || newParams.ticket_no === '') &&
      (newParams.project_id === undefined || newParams.project_id === '') &&
      (newParams.start_date === undefined || newParams.start_date === '') &&
      (newParams.end_date === undefined || newParams.end_date === '');

    let updatedParams;
    if (isReset) {
      updatedParams = {
        includes_list: 1,
        perPage: 10,
        page: 1,
        status: 5
      };
    } else {
      // For normal search, merge with existing params
      updatedParams = { ...searchParams, ...newParams, page: 1 };
    }

    setSearchParams(updatedParams);
    fetchAssignTaskData(updatedParams);
  };

  // Function to handle pagination
  const handlePageChange = (page: number, pageSize: number) => {
    const updatedParams = { ...searchParams, page, perPage: pageSize };
    setSearchParams(updatedParams);
    fetchAssignTaskData(updatedParams);
  };

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
  };

  const onView = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/assign-task/form/view');
  };
  const onApprove = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/');
  };

  // Handler for accepting task by engineer
  const handleAcceptTask = (id: string | number) => {
    const task = assignTaskData.find((item: any) => item.id === id);
    if (task) {
      setSelectedTask(task);
      setIsModalOpen(true);
    }
  };

  // Handler for confirming task acceptance
  const handleConfirmAccept = async () => {
    if (selectedTask) {
      setIsAcceptingTask(true);
      try {
        // Call API to assign engineer to this task
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        const requestData = {
          engineer: userData.user_id || '', // รหัสคนรับงานจาก localStorage
          part_name_engineer: userData.part_id || '', // สังกัดฝ่ายจาก localStorage
          serviceReq_id: selectedTask.serviceReq_id,
          ticket_no: selectedTask.ticket_no
        };

        const response = await callApi('/v1/brc/engineer-receive-task', 'POST', requestData);

        if (response) {
          // Close modal
          setIsModalOpen(false);
          setSelectedTask(null);

          // Refresh data
          fetchAssignTaskData();
        }
      } catch (error: any) {
        console.error('Error assigning engineer:', error);
        // Show error message
        alert('เกิดข้อผิดพลาดในการรับงาน กรุณาลองใหม่อีกครั้ง');
      } finally {
        setIsAcceptingTask(false);
      }
    }
  };

  // Handler for canceling modal
  const handleCancelModal = () => {
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  // Load data on component mount
  useEffect(() => {
    fetchAssignTaskData();
  }, []);

  // Use API data or fallback to empty array
  const assignTask: RowData[] = assignTaskData.length > 0 ? assignTaskData : [];

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="วิศวกรรับงาน/มอบหมายงาน/บันทึก BOQ"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'วิศวกรรับงาน/มอบหมายงาน/บันทึก BOQ']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm onSearch={handleSearch} />
        {/* Search and Filter */}

        <div className="mt-15">
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true, verticalAlign: 'top' },
              {
                id: 'ticket_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                verticalAlign: 'top',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'create_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                verticalAlign: 'top',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p style={{ marginTop: 0 }}>{value && `${value} น.`}</p>,
              },
              {
                id: 'service_contact',
                label: 'ผู้ขอรับบริการ',
                align: 'left',
                verticalAlign: 'top',
                nowrap: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'problem',
                label: 'ปัญหาที่แจ้งซ่อม',
                align: 'center',
                sortable: true,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value) => <StatusServiceBadge status={value as string} />,
              },
              {
                id: 'engineer',
                label: 'วิศวกร',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row) => {
                  // Case 1: No engineer assigned - show accept button
                  if (!value || value === '') {
                    return (
                      <button
                        onClick={() => handleAcceptTask(row.id)}
                        className="px-4 py-2 bg-green-500 text-white text-sm rounded-md hover:bg-green-600 transition-colors duration-200 flex items-center gap-2"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        กดรับงาน
                      </button>
                    );
                  }

                  // Case 2: Engineer assigned but BOQ not submitted - show engineer name with edit button
                  if (row.boq_status === null || row.boq_status === 0) {
                    return (
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{value}</span>
                        <button
                          onClick={() => {
                            const encryptedId = encryptId(row.id);
                            router.push(`/assign-task/form/step4/${encryptedId}/?mode=edit&no=${row.ticket_no}`);
                          }}
                          className="p-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors duration-200"
                          title="แก้ไข BOQ"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                      </div>
                    );
                  }

                  // Case 3: Engineer assigned and BOQ submitted - show engineer name only
                  return <div dangerouslySetInnerHTML={{ __html: String(value) }} />;
                },
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) =>
                  row.status === 'รอตรวจสอบ BOQ' ? (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/assign-task/view/step4"
                      onPrint={(id) => handlePrint(id)}
                    />
                  ) : (
                    <TableActions
                      id={encryptId(row.id)} // Encrypt the ID for security in URLs
                      viewHref="/assign-task/view/step4"
                      onPrint={(id) => handlePrint(id)}
                      acceptHref="/assign-task/form/step4"
                    />
                  ),
              },
            ]}
            data={assignTask}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>

      {/* Confirmation Modal */}
      {isModalOpen && selectedTask && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-green-600 dark:text-green-400 text-center">
                ยืนยันการรับงาน
              </h2>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <p className="text-center text-orange-700 dark:text-orange-300 mb-6 rouned text-lg">
                ท่านต้องการยืนยันการรับงานนี้หรือไม่?
              </p>

              <div className="space-y-3 text-sm">
                <div>
                  <span className="font-semibold text-gray-700 dark:text-gray-300">เลขที่แจ้งซ่อม : </span>
                  <span className="text-gray-600 dark:text-gray-400">{selectedTask.ticket_no ?? '-'}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700 dark:text-gray-300">วันที่แจ้ง : </span>
                  <span className="text-gray-600 dark:text-gray-400">{selectedTask.create_date ?? '-'}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700 dark:text-gray-300">เลขที่อุปกรณ์ : </span>
                  <span className="text-gray-600 dark:text-gray-400">
                    {selectedTask.serviceReqList && selectedTask.serviceReqList.length > 0
                      ? `${selectedTask.serviceReqList[0].EquipID || ''} | ${selectedTask.serviceReqList[0].EquipDescription || ''}`
                      : '-'
                    }
                  </span>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                  <div className="font-semibold text-gray-700 dark:text-gray-300 mb-2">ผู้ขอรับบริการ :</div>
                  <div className="pl-4 space-y-1">
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">{selectedTask.create_by_name ?? '-'}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">ตำแหน่ง : {selectedTask.positions && selectedTask.positions.trim() !== '' ? selectedTask.positions : '-'}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">แผนก : {selectedTask.department_name && selectedTask.department_name.trim() !== '' ? selectedTask.department_name : '-'}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">โทร : {selectedTask.user_phone && selectedTask.user_phone.trim() !== '' ? selectedTask.user_phone : '-'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-center gap-4">
              <button
                onClick={handleConfirmAccept}
                disabled={isAcceptingTask}
                className={`px-6 py-2 text-white rounded-md transition-colors duration-200 font-medium min-w-[100px] flex items-center justify-center gap-2 ${isAcceptingTask
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-500 hover:bg-blue-600'
                  }`}
              >
                {isAcceptingTask && (
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                )}
                {isAcceptingTask ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
              <button
                onClick={handleCancelModal}
                disabled={isAcceptingTask}
                className={`px-6 py-2 text-white rounded-md transition-colors duration-200 font-medium min-w-[100px] ${isAcceptingTask
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-red-500 hover:bg-red-600'
                  }`}
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
