'use client';

import * as React from 'react';
import { useState, useCallback, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import Label from '@/components/form/Label';
import Select2 from '@/components/ui/select/Select2Api';
import DataTable, { Column, RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import callApi, { API_BASE_URL } from '@/services/api';
import { FiEdit3 } from 'react-icons/fi';
import { Modal } from '@/components/ui/modal';
import { VehicleReceiptApi } from '@/services/vehicle-receipt-api';
import type { CustomerOption } from '@/types/vehicle-receipt';

interface CarTypeOption {
  id: string;
  text: string;
  status?: number | string;
  is_cs?: number | string;
  rank_no?: number;
}

interface SelectOption {
  value: string;
  label: string;
}

type ServiceStatus = 1 | 2 | 3 | 4 | 5;

interface ServiceHistoryRow extends RowData {
  xVehicleID_c: string;
  EquipDescription: string;
  Brand: string;
  xBrand_c: string;
  action_name: string;
  csServiceReqStatus_id: number;
  csServiceReq_date: string;
  csServiceReq_date_th: string;
  csServiceReq_id: string;
  csTicket_no: string;
  posCustomer_name: string;
  customerPhone?: string;
  serviceStatus_name: string;
  total_amount: number;
  user_firstName_th: string;
  user_lastName_th: string;
  user_prefix_name: string;
}

interface ApiResponse {
  data: ServiceHistoryRow[];
  total: number;
  page: number;
  pageSize: number;
}

export default function CS_historysPage() {
  const router = useRouter();
  const [keyword, setKeyword] = useState('');
  const [carType, setCarType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    keyword: '',
    carType: '',
    startDate: '',
    endDate: '',
  });
  const [tableVersion, setTableVersion] = useState(0);
  const [tableData, setTableData] = useState<ServiceHistoryRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [activeCustomerRow, setActiveCustomerRow] = useState<ServiceHistoryRow | null>(null);
  const [customerOptions, setCustomerOptions] = useState<CustomerOption[]>([]);
  const [selectedCustomerValue, setSelectedCustomerValue] = useState<string>('');
  const [isSavingCustomer, setIsSavingCustomer] = useState(false);

  const fetchCarTypeOptions = useCallback(async (search: string): Promise<SelectOption[]> => {
    try {
      const response = await callApi<CarTypeOption[]>(`${API_BASE_URL}/v1/select/carType`, 'POST', {
        length: '-1',
        search: search ?? '',
      });

      if (!Array.isArray(response)) {
        return [];
      }

      return response
        .filter((item) => {
          const status = typeof item.status === 'string' ? parseInt(item.status, 10) : item.status;
          const isCustomerService =
            typeof item.is_cs === 'string' ? parseInt(item.is_cs, 10) : item.is_cs;
          return status === 0 && isCustomerService === 1;
        })
        .sort((a, b) => (a.rank_no ?? 0) - (b.rank_no ?? 0))
        .map((item) => ({
          value: item.id,
          label: item.text || item.id,
        }));
    } catch (error) {
      console.error('Failed to fetch car types:', error);
      return [];
    }
  }, []);

  const fetchServiceHistory = useCallback(
    async (params: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: 'asc' | 'desc';
    }) => {
      setIsLoading(true);
      try {
        const response = await callApi<ApiResponse>(
          `${API_BASE_URL}/v1/CustomerService/vehicle-receipt/list`,
          'POST',
          {
            page: params.page,
            pageSize: params.pageSize,
            sortColumn: params.sortColumn,
            sortDirection: params.sortDirection,
            filters: {
              keyword: appliedFilters.keyword,
              carType: appliedFilters.carType,
              startDate: appliedFilters.startDate,
              endDate: appliedFilters.endDate,
            },
          },
        );

        if (response && response.data) {
          console.log('Fetched service history data:', response.data);
          setTableData(response.data);
          setTotalCount(response.total || 0);
        } else {
          setTableData([]);
          setTotalCount(0);
        }
      } catch (error) {
        console.error('Failed to fetch service history:', error);
        setTableData([]);
        setTotalCount(0);
      } finally {
        setIsLoading(false);
      }
    },
    [appliedFilters],
  );

  const fetchCustomerOptions = useCallback(async (query: string) => {
    const data = await VehicleReceiptApi.fetchCustomer(query);
    setCustomerOptions(data);
    return data
      .filter((item) => !!item.value)
      .map((item) => ({
        value: item.value as string,
        label: item.label || '',
      }));
  }, []);

  const handleOpenCustomerModal = useCallback((row: ServiceHistoryRow) => {
    setActiveCustomerRow(row);
    setSelectedCustomerValue('');
    setCustomerOptions([]);
    setIsCustomerModalOpen(true);
  }, []);

  const handleCloseCustomerModal = useCallback(() => {
    if (isSavingCustomer) {
      return;
    }
    setIsCustomerModalOpen(false);
    setActiveCustomerRow(null);
    setSelectedCustomerValue('');
  }, [isSavingCustomer]);

  const handleConfirmCustomer = useCallback(async () => {
    if (!activeCustomerRow) {
      return;
    }

    const selected = customerOptions.find((item) => String(item.value) === selectedCustomerValue);
    if (!selected || !selectedCustomerValue) {
      alert('กรุณาเลือกลูกค้า');
      return;
    }

    setIsSavingCustomer(true);
    try {
      const receiptId = activeCustomerRow.csServiceReq_id;
      const existing = await VehicleReceiptApi.getById(receiptId);

      const updated = {
        ...existing,
        CustomerInfo: {
          value: selectedCustomerValue,
          label: selected.label || '',
          details: {
            code: selected.details?.code ?? '',
            firstname: selected.details?.firstname ?? '',
            lastname: selected.details?.lastname ?? '',
            sex: selected.details?.sex ?? '',
            address: selected.details?.address ?? '',
            district: selected.details?.district ?? '',
            province: selected.details?.province ?? '',
            zipcode: selected.details?.zipcode ?? '',
            phonenumber: selected.details?.phonenumber ?? '',
            email: selected.details?.email ?? '',
          },
        },
      };

      await VehicleReceiptApi.saveApi(
        updated as unknown as Parameters<typeof VehicleReceiptApi.saveApi>[0],
      );
      alert('บันทึกลูกค้าเรียบร้อยแล้ว');
      handleCloseCustomerModal();
      fetchServiceHistory({
        page: currentPage,
        pageSize,
        sortColumn,
        sortDirection,
      });
    } catch (error) {
      console.error('Failed to update customer:', error);
      alert('เกิดข้อผิดพลาดในการบันทึกลูกค้า');
    } finally {
      setIsSavingCustomer(false);
    }
  }, [
    activeCustomerRow,
    customerOptions,
    selectedCustomerValue,
    handleCloseCustomerModal,
    fetchServiceHistory,
    currentPage,
    pageSize,
    sortColumn,
    sortDirection,
  ]);

  useEffect(() => {
    fetchServiceHistory({
      page: currentPage,
      pageSize,
      sortColumn,
      sortDirection,
    });
  }, [currentPage, pageSize, sortColumn, sortDirection, fetchServiceHistory]);

  const handleSearch = () => {
    setCurrentPage(1);
    setAppliedFilters({
      keyword,
      carType,
      startDate,
      endDate,
    });
    setTableVersion((prev) => prev + 1);
  };

  const handleReset = () => {
    setKeyword('');
    setCarType('');
    setStartDate('');
    setEndDate('');
    setAppliedFilters({
      keyword: '',
      carType: '',
      startDate: '',
      endDate: '',
    });
    setCurrentPage(1);
    setTableVersion((prev) => prev + 1);
  };

  const handleFetchData = useCallback(
    (params: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: 'asc' | 'desc';
    }) => {
      setCurrentPage(params.page);
      setPageSize(params.pageSize);
      setSortColumn(params.sortColumn);
      setSortDirection(params.sortDirection);
    },
    [],
  );

  const formatDateDisplay = useCallback((isoDate: string) => {
    if (!isoDate) {
      return '-';
    }

    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
      return isoDate;
    }

    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }, []);

  const formatCurrency = useCallback((amount: number) => {
    if (Number.isNaN(amount)) {
      return '-';
    }

    return new Intl.NumberFormat('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }, []);

  const statusDisplayMap = useMemo<Record<ServiceStatus, { label: string; className: string }>>(
    () => ({
      1: { label: 'บันทึกร่าง', className: 'bg-gray-100 text-gray-700' },
      2: { label: 'รับรถ', className: 'bg-blue-100 text-blue-700' },
      3: { label: 'อนุมัติส่งซ่อม', className: 'bg-amber-100 text-amber-700' },
      4: { label: 'ปิดงาน', className: 'bg-green-100 text-green-700' },
      5: { label: 'ยกเลิก', className: 'bg-red-100 text-red-600' },
    }),
    [],
  );

  const handleEditHistory = useCallback(
    (id: string | number) => {
      router.push(`/CustomerService/vehicle-receipt/form/${id}`);
    },
    [router],
  );

  const handleCancelHistory = useCallback(
    async (id: string | number) => {
      if (confirm('คุณต้องการยกเลิกรายการนี้หรือไม่?')) {
        try {
          await callApi(`${API_BASE_URL}/v1/CustomerService/vehicle-receipt/cancel`, 'POST', {
            id,
          });
          alert('ยกเลิกรายการเรียบร้อยแล้ว');
          const nextPage = tableData.length <= 1 && currentPage > 1 ? currentPage - 1 : currentPage;
          if (nextPage !== currentPage) {
            setCurrentPage(nextPage);
            return;
          }

          fetchServiceHistory({
            page: nextPage,
            pageSize,
            sortColumn,
            sortDirection,
          });
        } catch (error) {
          console.error('Failed to cancel service history:', error);
          alert('เกิดข้อผิดพลาดในการยกเลิกรายการ');
        }
      }
    },
    [currentPage, pageSize, sortColumn, sortDirection, fetchServiceHistory, tableData.length],
  );

  const handleApproveRepair = useCallback(
    async (id: string | number) => {
      try {
        await callApi(`${API_BASE_URL}/v1/CustomerService/vehicle-receipt/approve-repair`, 'POST', {
          id,
        });
        alert('อนุมัติส่งซ่อมเรียบร้อยแล้ว');
        fetchServiceHistory({
          page: currentPage,
          pageSize,
          sortColumn,
          sortDirection,
        });
      } catch (error) {
        console.error('Failed to approve repair:', error);
        alert('เกิดข้อผิดพลาดในการอนุมัติส่งซ่อม');
      }
    },
    [currentPage, pageSize, sortColumn, sortDirection, fetchServiceHistory],
  );

  const columns = useMemo<Column[]>(
    () => [
      {
        id: 'index',
        label: 'ลำดับ',
        align: 'center',
        width: '70px',
        renderCell: (_value, _row, rowNumber) => (
          <span className="font-medium">{rowNumber ?? '-'}</span>
        ),
      },
      {
        id: 'csTicket_no',
        label: 'เลขที่ใบรับรถ',
        align: 'left',
        nowrap: true,
        sortable: true,
        renderCell: (value) => <span className="font-semibold text-gray-900">{value || '-'}</span>,
      },
      {
        id: 'csServiceReq_date_th',
        label: 'วันที่เข้ารับบริการ',
        align: 'center',
        nowrap: true,
        sortable: true,
        renderCell: (value) => (
          <span className="whitespace-nowrap">{formatDateDisplay(String(value))}</span>
        ),
      },
      {
        id: 'posCustomer_name',
        label: 'ข้อมูลลูกค้า',
        align: 'left',
        nowrap: true,
        renderCell: (_value, row) => {
          const record = row as ServiceHistoryRow;
          return (
            <div className="space-y-1">
              <div className="font-medium text-gray-900">
                {record.posCustomer_name || (
                  <FiEdit3
                    title="แก้ไขข้อมูลลูกค้า"
                    className="w-5 h-5 inline cursor-pointer text-blue-600 hover:text-blue-800"
                    onClick={() => handleOpenCustomerModal(record)}
                  />
                )}
              </div>
              <div className="text-xs text-gray-500">{record.customerPhone || '-'}</div>
            </div>
          );
        },
      },
      {
        id: 'xVehicleID_c',
        label: 'ข้อมูลรถ',
        align: 'left',
        nowrap: true,
        renderCell: (_value, row) => {
          const record = row as ServiceHistoryRow;
          return (
            <div className="space-y-1">
              <div className="font-medium text-gray-900">{record.xVehicleID_c || '-'}</div>
              <div className="text-xs text-gray-500">
                {record.EquipDescription || '-'} / {record.Brand || '-'} / {record.xBrand_c || '-'}
              </div>
            </div>
          );
        },
      },
      {
        id: 'repairDetails',
        label: 'ข้อมูลการสั่งซ่อม',
        align: 'left',
        nowrap: true,
        renderCell: (value) => (
          <div className="text-sm text-gray-700 whitespace-pre-line">{value || '-'}</div>
        ),
      },
      {
        id: 'total_amount',
        label: 'จำนวนเงินรวม(บาท)',
        align: 'right',
        nowrap: true,
        sortable: true,
        renderCell: (value) => (
          <span className="font-semibold text-gray-900">{formatCurrency(Number(value))}</span>
        ),
      },
      {
        id: 'serviceStatus_name',
        label: 'สถานะ',
        align: 'center',
        nowrap: true,
        renderCell: (value, row) => {
          const config = statusDisplayMap[row.csServiceReqStatus_id as ServiceStatus] ?? {
            label: String(value),
            className: 'bg-gray-100 text-gray-600',
          };
          return (
            <>
              <span
                className={`px-2 py-1 rounded-full block text-xs font-semibold whitespace-nowrap ${config.className}`}
              >
                {config.label}
              </span>
              <div className="text-cyan-500">
                {row.csServiceReqStatus_id == 2 && (
                  <>
                    <input
                      type="checkbox"
                      className="mr-1 mt-0.5"
                      aria-label="อนุมัติส่งซ่อม"
                      onChange={(e) => {
                        if (e.target.checked) {
                          handleApproveRepair(row.id);
                        }
                      }}
                    />
                    <span className="text-xs">อนุมัติส่งซ่อม</span>
                  </>
                )}
              </div>
            </>
          );
        },
      },
      {
        id: 'action_name',
        label: 'ผู้ออกใบรับรถ',
        align: 'left',
        nowrap: true,
        renderCell: (value) => <span className="text-sm text-gray-800">{value || '-'}</span>,
      },
      {
        id: 'csServiceReq_id',
        label: 'ดำเนินการ',
        align: 'center',
        width: '130px',
        renderCell: (_value, row) => {
          //   const record = row as ServiceHistoryRow;
          //   const status = record.status;

          return (
            <TableActions
              id={row.csServiceReq_id}
              onEdit={row.csServiceReqStatus_id == 1 ? handleEditHistory : undefined}
              onPrint={() =>
                window.open(
                  `/CustomerService/vehicle-receipt/print/${row.csServiceReq_id}`,
                  '_blank',
                )
              }
              onCancel={
                row.csServiceReqStatus_id == 2 || row.csServiceReqStatus_id == 1
                  ? handleCancelHistory
                  : undefined
              }
            />
          );
        },
      },
    ],
    [
      formatCurrency,
      formatDateDisplay,
      handleCancelHistory,
      handleEditHistory,
      handleApproveRepair,
      handleOpenCustomerModal,
      statusDisplayMap,
    ],
  );

  return (
    <>
      <div>
        <PageBreadCrumb
          pageTitle="ศูนย์บริการลูกค้า"
          pageName={['ศูนย์บริการลูกค้า', 'ประวัติการเข้ารับบริการ']}
          paths={['', '']}
        />
      </div>
      <div className="mt-6">
        <div className="bg-gray-100 border border-gray-200 p-4 rounded-lg">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6">
              <Label className="block text-sm font-medium mb-0">คำค้น</Label>
              <input
                type="text"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="ระบุเลขใบรับรถ, ทะเบียนรถ หรือ ชื่อลูกค้า"
                className="w-full h-11 bg-white rounded-md border px-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearch();
                  }
                }}
              />
            </div>

            <div className="lg:col-span-6">
              <Label className="block text-sm font-medium mb-0">ประเภทรถ</Label>
              <Select2
                value={carType}
                onChange={(value) => setCarType(value)}
                fetchOptions={fetchCarTypeOptions}
                isSearchable
                placeholder="เลือกประเภทรถ"
                className="!h-11 bg-white !border-0"
              />
            </div>

            <div className="lg:col-span-4">
              <Label className="block text-sm font-medium mb-2">
                วันที่เข้ารับบริการ (เริ่มต้น)
              </Label>
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="w-full h-11 bg-white rounded-md border px-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200"
                max={endDate || undefined}
                aria-label="วันที่เข้ารับบริการ (เริ่มต้น)"
              />
            </div>

            <div className="lg:col-span-4">
              <Label className="block text-sm font-medium mb-2">
                วันที่เข้ารับบริการ (สิ้นสุด)
              </Label>
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="w-full h-11 bg-white rounded-md border px-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200"
                min={startDate || undefined}
                aria-label="วันที่เข้ารับบริการ (สิ้นสุด)"
              />
            </div>
            <div className="lg:col-span-4 flex flex-wrap gap-3 justify-end items-end">
              <Button
                variant="outline"
                size="sm"
                className="primary-root text-white h-11 px-6"
                onClick={handleSearch}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-5 h-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
                ค้นหา
              </Button>
              <Button
                size="sm"
                className="bg-orange-500 text-white hover:bg-orange-600 h-11 px-6"
                onClick={handleReset}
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
                ล้างค่า
              </Button>
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-end mt-4">
        <div className="w-3/12 gap-6 md:grid-cols-2 flex justify-end -mb-4">
          <button
            onClick={() => router.push('/CustomerService/vehicle-receipt/form/create')}
            className="inline-flex items-center justify-between w-full px-5 py-2 text-gray-500 bg-gray-200 border border-gray-200 rounded-lg cursor-pointer hover:text-gray-600 hover:bg-gray-100 hover:border-blue-600 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-700 dark:hover:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-blue-600"
          >
            <div className="block">
              <div className="w-full text-[11px] text-gray-400">คลิกเพื่อทำรายการ</div>
              <div className="w-full text-base">เพิ่มข้อมูลใบรับรถ</div>
            </div>
            <svg
              className="w-8 h-8 ms-3 rtl:rotate-180"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
              />
            </svg>
          </button>
        </div>
      </div>
      <div className="mt-6">
        <div className="bg-white border border-gray-200 p-4 rounded-lg shadow-sm">
          <DataTable
            key={`cs-history-table-${tableVersion}`}
            id={`cs-history-table-${tableVersion}`}
            className="text-sm"
            columns={columns}
            data={tableData}
            totalCount={totalCount}
            hasPagination
            initialPageSize={10}
            stateSave
            isLoading={isLoading}
            onFetchData={handleFetchData}
            emptyMessage="ไม่พบข้อมูลประวัติการเข้ารับบริการ"
          />
        </div>
      </div>

      <Modal
        isOpen={isCustomerModalOpen}
        onClose={handleCloseCustomerModal}
        className="max-w-[700px] m-4"
        disableBackdropClose={isSavingCustomer}
        disableEscClose={isSavingCustomer}
      >
        <div className="relative w-full p-6 bg-white no-scrollbar rounded-3xl dark:bg-gray-900">
          <div className="pr-14">
            <h4 className="mb-2 text-xl font-semibold text-gray-800 dark:text-white/90">
              เลือกลูกค้า
            </h4>
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
              ใบรับรถ: {activeCustomerRow?.csTicket_no || '-'}
            </p>
          </div>

          <div className="space-y-3">
            <Label className="block text-sm font-medium">ชื่อลูกค้า</Label>
            <Select2
              value={selectedCustomerValue}
              onChange={(value) => setSelectedCustomerValue(value)}
              options={[]}
              fetchOptions={fetchCustomerOptions}
              isSearchable
              placeholder="ค้นหาลูกค้า"
              disabled={isSavingCustomer}
              className="w-full"
              classNameSelect="!h-11"
              boxDecorationClass="!h-11"
            />
          </div>

          <div className="flex items-center justify-end gap-3 mt-6">
            <Button size="sm" variant="outline" onClick={handleCloseCustomerModal}>
              ยกเลิก
            </Button>
            <Button size="sm" onClick={handleConfirmCustomer} disabled={isSavingCustomer}>
              {isSavingCustomer ? 'กำลังบันทึก...' : 'บันทึก'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
