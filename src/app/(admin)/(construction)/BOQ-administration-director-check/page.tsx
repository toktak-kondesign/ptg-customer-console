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
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import callApi from '@/services/api';
import { getServiceStatusByRunningNo } from '@/components/pj/constant';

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
  project_id?: string;
  supervisor_id?: string;
  price_start?: string;
  price_end?: string;
}

export default function BOQAdministrationDirectorCheckPage() {
  const router = useRouter();

  // API states
  const [boqData, setBoqData] = useState<RowData[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useState<SearchParams>({
    includes_list: 1,
    perPage: 10,
    page: 1,
    status: 6
  });

  // Function to fetch BOQ data from API
  const fetchBOQData = async (params: SearchParams = searchParams) => {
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
      const response = await callApi<BOQResponse>(url, 'GET');

      // Transform API data to match table format
      const transformedData = response.data.map((item: any, index: number) => {
        // API ส่ง serviceStatus_id เป็น number (1, 2, 3...) ซึ่งตรงกับ running_no ใน constant
        const serviceStatusIdFromApi = item.serviceStatus_id as number;
        const statusData = getServiceStatusByRunningNo(serviceStatusIdFromApi);
        const statusName = statusData?.serviceStatus_name ?? '';

        return {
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
          project_name: item.serviceReqList && item.serviceReqList.length > 0
            ? `${item.serviceReqList[0].project_name || 'ไม่ระบุโครงการ'}`
            : 'ไม่ระบุโครงการ',
          price: '10,000', // This would come from API in real implementation
          price_real: '11,000', // This would come from API in real implementation
          difference: '1000<br/>10%', // This would be calculated from API data
          contractor: item.contractor_name || 'ไม่ระบุผู้รับเหมา',
          plan: item.plan_days || 'ไม่ระบุ',
          plan_real: item.actual_days || '-',
          engineer: item.engineer_name || 'ไม่ระบุวิศวกร',
          recorder: `${item.action_name || 'ไม่ระบุ'}<br/>วันที่ ${item.create_date?.split(' ')[0] || ''}<br/>${item.create_date?.split(' ')[1] || ''}`,
          status: statusName,
          // Keep raw data for modal
          create_by_name: item.create_by_name || '',
          positions: item.positions || '',
          department_name: item.department_name || '',
          user_phone: item.user_phone || '',
        };
      });

      setBoqData(transformedData);
    } catch (err: any) {
      console.error('Error fetching BOQ data:', err);
      setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
      // Use fallback data on error
      setBoqData([]);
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
      newParams.status === 6 &&
      (newParams.ticket_no === undefined || newParams.ticket_no === '') &&
      (newParams.project_id === undefined || newParams.project_id === '') &&
      (newParams.supervisor_id === undefined || newParams.supervisor_id === '') &&
      (newParams.price_start === undefined || newParams.price_start === '') &&
      (newParams.price_end === undefined || newParams.price_end === '') &&
      (newParams.start_date === undefined || newParams.start_date === '') &&
      (newParams.end_date === undefined || newParams.end_date === '');

    let updatedParams;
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
      
      // If status is explicitly set to undefined, remove it from params
      if (newParams.status === undefined) {
        const { status, ...paramsWithoutStatus } = updatedParams;
        updatedParams = paramsWithoutStatus;
      }
    }

    setSearchParams(updatedParams);
    fetchBOQData(updatedParams);
  };

  // Function to handle pagination
  const handlePageChange = (page: number, pageSize: number) => {
    const updatedParams = { ...searchParams, page, perPage: pageSize };
    setSearchParams(updatedParams);
    fetchBOQData(updatedParams);
  };

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
  };

  // Load data on component mount
  useEffect(() => {
    fetchBOQData();
  }, []);

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ตรวจสอบ BOQ (ผจก.ฝ่ายอำนวยการ)"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'ตรวจสอบ BOQ (ผจก.ฝ่ายอำนวยการ)']}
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
                nowrap: true,
                sortable: true,
                verticalAlign: 'top',
                renderCell: (value, row: RowData) => (
                  row.serviceReq_id ? (
                    <a
                      href={`/BOQ-administration-director-check/view/step4/${row.serviceReq_id}?mode=view&type=undefined&no=`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#0d6efd', textDecoration: 'underline' }}
                    >
                      {value}
                    </a>
                  ) : (
                    value ?? '-'
                  )
                ),
              },
              {
                id: 'create_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p style={{ marginTop: 0 }}>{value && `${value} น.`}</p>,
                verticalAlign: 'top',
              },
              {
                id: 'service_contact',
                label: 'ผู้ขอรับบริการ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
                verticalAlign: 'top',
              },
              {
                id: 'project_name',
                label: 'ชื่อโครงการ',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
                verticalAlign: 'top',
              },
              {
                id: 'price',
                label: 'ราคาประมาณการ',
                align: 'center',
                nowrap: true,
                sortable: true,
                verticalAlign: 'top',
              },
              {
                id: 'price_real',
                label: 'ค่าใช้จ่ายจริง',
                align: 'center',
                nowrap: true,
                sortable: true,
                verticalAlign: 'top',
              },
              {
                id: 'difference',
                label: 'ผลต่าง',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
                verticalAlign: 'top',
              },
              {
                id: 'contractor',
                label: 'ผู้รับเหมา',
                align: 'center',
                nowrap: true,
                sortable: true,
                verticalAlign: 'top',
              },
              {
                id: 'plan',
                label: 'ระยะเวลาตามแผน',
                align: 'center',
                nowrap: true,
                sortable: true,
                verticalAlign: 'top',
              },
              {
                id: 'plan_real',
                label: 'ระยะเวลาตามจริง',
                align: 'center',
                nowrap: true,
                sortable: true,
                verticalAlign: 'top',
              },
              {
                id: 'engineer',
                label: 'วิศวกร',
                align: 'center',
                nowrap: true,
                sortable: true,
                verticalAlign: 'top',
              },
              {
                id: 'status',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                renderCell: (value) => <StatusServiceBadge status={value as string} />,
                verticalAlign: 'top',
              },
              {
                id: 'recorder',
                label: 'ผู้บันทึก',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
                verticalAlign: 'top',
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => (
                  <TableActions
                    id={String(row.serviceReq_id)} // Encrypt the ID for security in URLs
                    viewHref="/BOQ-administration-director-check/view/step4/"
                    onCheck={row.status === 'รอตรวจสอบ BOQ' ? (id) => router.push(`/BOQ-administration-director-check/form/step4/${id}`) : undefined}
                    onPrint={(id) => handlePrint(id)}
                  />
                ),
                verticalAlign: 'top',
              },
            ]}
            data={boqData}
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
