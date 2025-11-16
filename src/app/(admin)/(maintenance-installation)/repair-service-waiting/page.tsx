'use client';
import * as React from 'react';
import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import Select2 from '@/components/ui/select/Select2Api';
import callApi, { API_BASE_URL } from '@/services/api';

export interface ResponseDataTable {
  data: [];
  total: number;
  perPage: number;
  page: string;
}

export default function RepairServiceWaitingPage() {
  const router = useRouter();
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [dataList, setdataList] = useState<[]>([]);

  // State for search filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Original data from API (with numeric IDs)
  // const originalData = [
  //   {
  //     id: 1,
  //     regisNumber: 'กฉ 4488',
  //     number: 'A10-40 : เก๋ง',
  //     responPerson: 'พขร.พงศ์พันธ์ รัตนมุสิก',
  //     list: 'น้ำมันเครื่อง<br/><span style="color:red"> ครบกำหนดเปลี่ยน</span><br/>60,0001 กม.',
  //   },
  //   {
  //     id: 2,
  //     regisNumber: 'กฉ 4488 นศ',
  //     number: 'C7-11 : เก๋ง',
  //     responPerson: 'พขร.วิมล ไชยศร',
  //     list: 'น้ำมันเครื่อง<br/><span style="color:red"> ครบกำหนดเปลี่ยน</span><br/>335,183 กม.',
  //   },
  // ];

  // Use original data with numeric IDs for display
  // const repairServiceWaiting: RowData[] = originalData;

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
      const query = new URLSearchParams({
        page: page.toString(),
        perPage: pageSize.toString(),
        order: sortColumn || '',
        sort: sortDirection,
        // search: search,
        // pm_status: pmstatus,
        // repair_type_id: repair_type_id,
      });

      const response = await callApi<ResponseDataTable>(
        `${API_BASE_URL}/v1/repair-service-waiting/list?${query.toString()}`,
      );
      setdataList(response.data);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger],
  );

  // Handler for search
  // const handleSearch = () => {
  //   console.log('Search term:', searchTerm);
  //   console.log('Status filter:', statusFilter);
  //   // Implement actual search logic here
  // };
  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายการรอเปิดใบแจ้งซ่อม"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รายการรอเปิดใบแจ้งซ่อม']}
        paths={['', '']}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* Search and Filter */}
        <div className="flex justify-evenly space-y-6 gap-4 px-6 py-2 border bg-gray-50 border-gray-100 rounded-lg dark:bg-gray-800">
          <div className="relative w-2/12">
            <Label>คำค้น</Label>
            <Input
              placeholder="ระบุเลขที่/ชื่ออุปกรณ์"
              type="text"
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          {/* <div className="relative w-3/12">
            <Label>ประเภทอุปกรณ์</Label>
            <Select
              placeholder="ทั้งหมด"
              options={[
                { value: '0', label: 'EQ01 : รถบรรทุก / รถพ่วง' },
                { value: '1', label: 'EQ02 : ถังยางมะตอย' },
                { value: '2', label: 'EQ03 : ถังน้ำมันมันเตา' },
                { value: '4', label: 'EQ04 : ปั่นจั่นตอกเสาเข็ม' },
              ]}
              onChange={(value) => setStatusFilter(value)}
            />
          </div> */}
          {/* ประเภทอุปกรณ์ */}
          <div className="relative w-3/12">
            <Label className="block text-sm font-medium mb-2">ประเภทอุปกรณ์</Label>
            <Select2
              // value={selectedEquipmentType}
              // onChange={handleEquipmentSelect}
              // fetchOptions={fetchEquipmentOptions}
              isSearchable={true}
              placeholder="เลือกประเภทอุปกรณ์"
              required={false}
              className="!h-11"
            />
          </div>

          {/* หมวดหมู่รายการ */}
          <div className="relative w-3/12">
            <Label className="block text-sm font-medium mb-2">หมวดหมู่รายการ</Label>
            <Select2
              // value={selectedCategoryFilter}
              // onChange={(value) => setSelectedCategoryFilter(value)}
              // options={equipmentListOptions}
              isSearchable={true}
              placeholder="เลือกหมวดหมู่"
              required={false}
              className="!h-11"
            />
          </div>
          <div className="w-2/12 flex items-end">
            <Button
              size="sm"
              className="w-full mt-6 primary-root"
              onClick={() => setRefetchTrigger((prev) => prev + 1)}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
              ค้นหา
            </Button>
          </div>
          <div className="w-2/12 flex items-end">
            <Button
              size="sm"
              className="bg-orange-500 text-white hover:bg-orange-600 flex items-center gap-1 w-full h-[40px]"
              // onClick={handleResetFormSearch}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              <span className="text-sm whitespace-nowrap">ล้างค่า</span>
            </Button>
          </div>
        </div>
        {/* Search and Filter */}

        <div className="mt-3">
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: 'no', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'Description',
                label: 'เลขที่/ชื่ออุปกรณ์',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row) => {
                  // Use type assertion to access MaintenanceRecord properties
                  return (
                    <div>
                      <div className="text-xs text-gray-500">[{row.Description}]</div>
                      <div>{row.xVehicleID_c}</div>
                    </div>
                  );
                },
              },
              {
                id: 'staffName',
                label: 'ผู้รับผิดชอบ',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'details',
                label: 'รายการ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <div
                    dangerouslySetInnerHTML={{
                      __html: value
                        .replace(/&lt;/g, '<')
                        .replace(/&gt;/g, '>')
                        .replace(/###/g, '<br/>'),
                    }}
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
                  <Button
                    size="sm"
                    className="primary-root text-xs font-medium"
                    onClick={() =>
                      router.push(`/repair-service-records/formPM/${row.event_id_hash}/`)
                    }
                  >
                    เปิดใบแจ้งซ่อม
                  </Button>
                ),
              },
            ]}
            data={dataList}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
