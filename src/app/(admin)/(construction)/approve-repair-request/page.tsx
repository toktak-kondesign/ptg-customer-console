'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import { FaPaperclip } from 'react-icons/fa';
import { Tooltip } from '@/components/ui/tooltip/Tooltip';
import callApi from '@/services/api';

// Interface for API response
interface RepairRequestResponse {
  status: number;
  data: {
    total: number;
    perPage: string;
    page: string;
    data: any[];
  };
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

export default function RepairRequestApprovePage() {
  const router = useRouter();

  // API states
  const [repairRequestData, setRepairRequestData] = useState<RowData[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<any>({} as any);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useState<SearchParams>({
    includes_list: 1,
    perPage: 10,
    page: 1,
    status: 1
  });

  // Original data from API (with numeric IDs) - fallback data
  const originalData = [
    {
      id: 1,
      service_no: 'JR6803300001',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      problem: (
        <div className="text-start">
          <span className="text-cyan-600" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            MT630601124 | อาคารโรงโม่ 3 <FaPaperclip />
          </span>
          <div className="text-gray-700">โครงการ : ติดตั้งระบบความปลอดภัย</div>
          <Tooltip
            content={
              <div className="text-sm">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
              </div>
            }
            side="top"
          >
            <p className="min-w-sm max-w-sm text-sm text-gray-400 line-clamp-3 text-start overflow-hidden cursor-help" style={{ wordBreak: 'break-word' }}>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
            </p>
          </Tooltip>
        </div>
      ),
      repair_location: 'อาคารโรงโม่ 3 นาพรุ',
      approver: '',
      status: 'รอผู้จัดการฝ่ายอำนวยการอนุมัติ',
    },
    {
      id: 2,
      service_no: 'JR6803300002',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      problem: (
        <div className="text-start">
          <span className="text-cyan-600" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            MT630601124 | อาคารโรงโม่ 3 <FaPaperclip />
          </span>
          <div className="text-gray-700">โครงการ : ติดตั้งระบบความปลอดภัย</div>
          <Tooltip
            content={
              <div className="text-sm">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
              </div>
            }
            side="top"
          >
            <p className="min-w-sm max-w-sm text-sm text-gray-400 line-clamp-3 text-start overflow-hidden cursor-help" style={{ wordBreak: 'break-word' }}>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
            </p>
          </Tooltip>
        </div>
      ),
      approver:
        'นายผู้จัดการฝ่ายอำนวยการ<br /><span style="color:#858585;font-size:12px">วันที่ 31/03/2568<br />10:25:51<span><br />',
      status: 'รอมอบหมายงาน',
    },
  ];

  // Function to fetch repair request data from API
  const fetchRepairRequestData = async (params: SearchParams = searchParams) => {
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
      const response = await callApi<RepairRequestResponse>(url, 'GET');
      setSelectedRecord(response.data.data[0] || {});
      // Transform API data to match table format
      const transformedData = response.data.data.map((item: any, index: number) => ({
        id: item.id || index + 1,
        serviceReq_id: item.serviceReq_id || '',
        ticket_no: item.ticket_no || '',
        ticket_no_assign: item.ticket_no_assign || '',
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
              <div className="text-gray-500">ไม่มีข้อมูลรายการซ่อม</div>
            )}
          </div>
        ),
        repair_location: item.serviceReqList && item.serviceReqList.length > 0 ? item.serviceReqList[0].EquipDescription || '' : '',
        approver: item.action_name ? `${item.action_name}<br /><span style="color:#858585;font-size:12px">วันที่ ${item.create_date?.split(' ')[0] || ''}<br />${item.create_date?.split(' ')[1] || ''}<span><br />` : '',
        status: item.serviceStatus_id === 1 ? 'รออนุมัติเปิดใบแจ้งซ่อม' : 'รอผู้จัดการฝ่ายอำนวยการอนุมัติ',
      }));

      setRepairRequestData(transformedData);
    } catch (err: any) {
      console.error('Error fetching repair request data:', err);
      setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
      // Use fallback data on error
      setRepairRequestData([]);
      setSelectedRecord({} as any);
    } finally {
      setLoading(false);
    }
  };

  // Load data on component mount
  useEffect(() => {
    fetchRepairRequestData();
  }, []);

  // Use API data or fallback to original data
  const repairRequestApprove: RowData[] = repairRequestData.length > 0 ? repairRequestData : [];

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  const onView = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/approve-repair-request/form/view');
  };
  const onApprove = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/');
  };

  // Function to handle search with new parameters
  const handleSearch = (newParams: Partial<SearchParams>) => {
    // Check if this is a reset (has default reset params and no search filters)
    const isReset = newParams.includes_list === 1 &&
      newParams.perPage === 10 &&
      newParams.page === 1 &&
      newParams.status === 1 &&
      (newParams.ticket_no === undefined || newParams.ticket_no === '') &&
      (newParams.project_id === undefined || newParams.project_id === '') &&
      (newParams.start_date === undefined || newParams.start_date === '') &&
      (newParams.end_date === undefined || newParams.end_date === '');

    let updatedParams;
    if (isReset) {
      // For reset, use only the reset parameters (don't merge with existing)
      updatedParams = {
        includes_list: 1,
        perPage: 10,
        page: 1,
        status: 1
      };
      console.log('Reset detected - using clean params:', updatedParams);
    } else {
      // For normal search, merge with existing params
      updatedParams = { ...searchParams, ...newParams, page: 1 };
      console.log('Normal search - merged params:', updatedParams);
    }

    setSearchParams(updatedParams);
    fetchRepairRequestData(updatedParams);
  };

  // Function to handle pagination
  const handlePageChange = (page: number, pageSize: number) => {
    const updatedParams = { ...searchParams, page, perPage: pageSize };
    setSearchParams(updatedParams);
    fetchRepairRequestData(updatedParams);
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่ายอำนวยการ)"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'อนุมัติใบแจ้งซ่อม(ผู้จัดการฝ่ายอำนวยการ)']}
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
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'ticket_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <div style={{ lineHeight: '1.2', margin: 0, padding: 0 }}>
                    {row.ticket_no ?? '-'}
                  </div>
                )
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
              },
              {
                id: 'repair_location',
                label: 'สถานที่',
                align: 'center',
                sortable: true,
                minWidth: '200px',
              },
              {
                id: 'approver',
                label: 'ผู้อนุมัติ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value) => <StatusServiceBadge status={value as string} />,
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => (
                  row.status === 'รอผู้จัดการฝ่ายอำนวยการอนุมัติ' ? (
                    <TableActions
                      id={String(row.serviceReq_id)}
                      viewHref={`/approve-repair-request/view`}
                      onPrint={(id) => handlePrint(id)}
                    />) :
                    (
                      <TableActions
                        id={String(row.serviceReq_id)}
                        viewHref={`/approve-repair-request/view`}
                        onPrint={(id) => handlePrint(id)}
                        approveHref={`/approve-repair-request/form`}
                      />
                    )
                ),
              },
            ]}
            data={repairRequestApprove}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
