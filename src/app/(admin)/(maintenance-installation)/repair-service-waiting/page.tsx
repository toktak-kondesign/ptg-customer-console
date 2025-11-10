'use client';
import * as React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import Select from '@/components/form/Select';

export default function RepairServiceWaitingPage() {
  const router = useRouter();

  // State for search filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      regisNumber: 'กฉ 4488',
      number: 'A10-40 : เก๋ง',
      responPerson: 'พขร.พงศ์พันธ์ รัตนมุสิก',
      list: 'น้ำมันเครื่อง<br/><span style="color:red"> ครบกำหนดเปลี่ยน</span><br/>60,0001 กม.',
    },
    {
      id: 2,
      regisNumber: 'กฉ 4488 นศ',
      number: 'C7-11 : เก๋ง',
      responPerson: 'พขร.วิมล ไชยศร',
      list: 'น้ำมันเครื่อง<br/><span style="color:red"> ครบกำหนดเปลี่ยน</span><br/>335,183 กม.',
    },
  ];

  // Use original data with numeric IDs for display
  const repairServiceWaiting: RowData[] = originalData;


  // Handler for search
  const handleSearch = () => {
    console.log('Search term:', searchTerm);
    console.log('Status filter:', statusFilter);
    // Implement actual search logic here
  };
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
          <div className="relative w-7/12">
            <Label>คำค้น</Label>
            <Input
              placeholder="ระบุเลขที่/ชื่ออุปกรณ์"
              type="text"
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="relative w-3/12">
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
          </div>
          <div className="w-2/12">
            <Button size="sm" className="w-full mt-6 primary-root" onClick={handleSearch}>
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
        </div>
        {/* Search and Filter */}

        <div className="mt-3">
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'regisNumber',
                label: 'เลขที่/ชื่ออุปกรณ์',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value, row) => {
                  // Use type assertion to access MaintenanceRecord properties
                  return (
                    <div>
                      <div className="text-xs text-gray-500">[{row.number}]</div>
                      <div>{row.regisNumber}</div>
                    </div>
                  );
                },
              },
              { id: 'responPerson', label: 'ผู้รับผิดชอบ', align: 'left', nowrap: true, sortable: true },
              {
                id: 'list', label: 'รายการ', align: 'left', nowrap: true, sortable: true, renderCell: (value) => (
                  <div
                    dangerouslySetInnerHTML={{ __html: String(value).replace(/\n/g, '<br />') }}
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
                  <Button size="sm" className="primary-root text-xs font-medium" onClick={() => router.push('/repair-service-records/form/new/')}>
                    เปิดใบแจ้งซ่อม
                  </Button>
                ),
              },
            ]}
            data={repairServiceWaiting}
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
