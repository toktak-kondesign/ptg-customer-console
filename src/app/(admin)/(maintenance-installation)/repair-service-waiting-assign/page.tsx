'use client';
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import type { SweetAlertResult } from 'sweetalert2';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTable';
import TableActions from '@/components/ui/table/TableActions';
import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusExternalRepairBadge';
import ProgressBar from '@/components/ui/progressbar/ProgressBar';
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import axios from 'axios';
import callApi from '@/services/api';

export default function ServiceTypePage() {
  const router = useRouter();
  const [filters, setFilters] = useState<any>(null);
  const [data, setData] = useState<RowData[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [isOpenReturn, setIsOpenReturn] = useState<boolean>(false);
  const [comment, setComment] = useState('');
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  const fetchServiceList = async (params?: any) => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        ...params,
        ...(params?.searchTerm && { search: params.searchTerm }),
        ...(params?.statusFilter && { status: params.statusFilter }),
        ...(params?.dateRange && {
          startDate: params.dateRange.startDate,
          endDate: params.dateRange.endDate,
        })
      });

      const response = await callApi<any>(
        `${API_BASE_URL}/v1/repair-service-records/list?${query.toString()}`
      );
      // setData(response.data || []);
    } catch (error) {
      console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServiceList();
  }, []);

  const handleSearch = (filters: any) => {
    setFilters(filters);
    fetchServiceList(filters);
  };
  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      service_no: '68-03-0001',
      service_items: 2,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      service_progress: 0,
      status: 'รอมอบหมายงานช่าง',
    },
    {
      id: 2,
      service_no: '68-03-0001',
      service_items: 1,
      service_date: '30/03/2568 10:25:51',
      service_contact:
        'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
      service_progress: 0,
      status: 'รอมอบหมายงานช่าง',
    },
  ];
  // Use original data with numeric IDs for display
  const serviceReccords: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== 'undefined') {
      window.print();
    } else {
      console.error('window is undefined, cannot print.');
    }
    console.log('HANDLE PRINT CLICKED :::', id);
  };

  // Handler for deleting
  const handleCancel = (id: string | number) => {
    setIsOpenCancel(true);
  };

  // Handler for deleting
  const handleReturn = (id: string | number) => {
    setIsOpenReturn(true);
  };

  return (
    <div className="p-4">
      <Modal
        isOpen={isOpenCancel}
        onClose={() => setIsOpenCancel(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิกรายการแจ้งซ่อม
        </h4>

        <p>เลขที่แจ้งซ่อม : XXXXX</p>
        <p>วันที่แจ้ง : XXXXXXXXXX</p>
        <p>ผู้ขอรับบริการ : XXXXXXXXXXXXX</p>
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิก..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => setIsOpenCancel(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={() => setIsOpenCancel(false)}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <Modal
        isOpen={isOpenReturn}
        onClose={() => setIsOpenReturn(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ส่งกลับรายการแจ้งซ่อม
        </h4>

        <p>เลขที่แจ้งซ่อม : XXXXX</p>
        <p>วันที่แจ้ง : XXXXXXXXXX</p>
        <p>ผู้ขอรับบริการ : XXXXXXXXXXXXX</p>
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการส่งกลับ..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => setIsOpenCancel(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={() => setIsOpenCancel(false)}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <PageBreadCrumb
        pageTitle="รอมอบหมายงานช่าง"
        pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'รอมอบหมายงานช่าง']}
        paths={['', '']}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}

        <SearchForm onSearch={handleSearch} />
        {/* Search and Filter */}
        <div className="mt-3">
          <DataTable
            // data={data}
            data={originalData}
            isLoading={loading}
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
              },
              {
                id: 'service_date',
                label: 'วันที่แจ้งซ่อม',
                align: 'left',
                nowrap: true,
                sortable: true,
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
                id: 'service_items',
                label: 'จำนวนรายการ',
                align: 'center',
                nowrap: true,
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
                id: 'service_progress',
                label: '% งานแล้วเสร็จ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                  <ProgressBar value={value as number} height="6" displayText={true} />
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
                    id={encryptId(row.id)} // Encrypt the ID for security in URLs
                    viewHref="/repair-service-waiting-assign/form"
                    assignHref="/repair-service-waiting-assign/form"
                    repairOutsideHref="/repair-service-waiting-assign/repair-outside"
                    onPrint={(id) => handlePrint(id)}
                    onReturn={(id) => handleReturn(id)}
                    onCancel={(id) => handleCancel(id)}
                  />
                ),
              },
            ]}
            hasPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </div>
      </div>
    </div>
  );
}
