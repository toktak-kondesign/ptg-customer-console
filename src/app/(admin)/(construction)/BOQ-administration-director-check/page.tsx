'use client';
import * as React from 'react';
// import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
// import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';

export default function AssignTaskPage() {
  const router = useRouter();
  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      service_no: 'JR6810080001',
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      project_name: 'PTG6612-00001 <div>โครงการ xxxxxxx</div>',
      price: '10,000',
      price_real: '11,000',
      difference: '1000<br/>10%',
      place: 'xxxxxxxxxxx',
      contractor: 'xxxxxxxxxxx',
      plan: '10 วัน',
      plan_real: '-',
      engineer: 'xxxxxxxxxxx',
      recorder: 'นายวิศวกร<br />วันที่ 31/03/2568<br />10:25:51',
      status: 'รอตรวจสอบ BOQ',
    },
  ];
  // Use original data with numeric IDs for display
  const assignTask: RowData[] = originalData;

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
    router.push('/assign-task/form/view');
  };
  const onApprove = (id: string | number) => {
    console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/');
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ตรวจสอบ BOQ (ผจก.ฝ่ายอำนวยการ)"
        pageName={['งานซ่อมอาคารและก่อสร้าง', 'ตรวจสอบ BOQ (ผจก.ฝ่ายอำนวยการ)']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <SearchForm />
        {/* Search and Filter */}
        <div className="mt-15">
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'service_no',
                label: 'เลขที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
                verticalAlign: 'top',
              },
              {
                id: 'service_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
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
                    id={encryptId(row.id)} // Encrypt the ID for security in URLs
                    viewHref="/BOQ-administration-director-check/view/step4/"
                    onCheck={(id) => router.push(`/BOQ-administration-director-check/form/step4/${id}`)}
                    onPrint={(id) => handlePrint(id)}
                  />
                ),
                verticalAlign: 'top',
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
    </div>
  );
}
