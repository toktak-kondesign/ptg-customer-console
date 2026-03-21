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
import DatepickerSearch from '@/components/form/DatepickerSearch';
import dayjs from 'dayjs';

import Swal from 'sweetalert2';

import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

interface SelectOption {
  value: string;
  label: string;
}

type ServiceStatus = 1 | 2 | 3 | 4 | 5;

type SortDirection = 'asc' | 'desc';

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
  quotation_id: string;
  quotation: string;
  posCustomer_name: string;
  customerPhone?: string;
  serviceStatus_name: string;
  total_amount: number;
  user_firstName_th: string;
  user_lastName_th: string;
  user_prefix_name: string;
  nextservicedate_th: string;
}

interface ApiResponse {
  data: ServiceHistoryRow[];
  total: number;
  page: number;
  pageSize: number;
}
interface carTypeApiResponseItem {
  id: string;
  text: string;
}
export default function CS_historysPage() {
  const router = useRouter();
  const [appliedFilters, setAppliedFilters] = useState({
    keyword: '',
    carType_id: '',
    startDate: '',
    endDate: '',
  });
  const [tableVersion, setTableVersion] = useState(0);
  const [tableData, setTableData] = useState<ServiceHistoryRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<string | null>('running_no');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [activeCustomerRow, setActiveCustomerRow] = useState<ServiceHistoryRow | null>(null);
  const [customerOptions, setCustomerOptions] = useState<CustomerOption[]>([]);
  const [selectedCustomerValue, setSelectedCustomerValue] = useState<string>('');
  const [isSavingCustomer, setIsSavingCustomer] = useState(false);
  const [carTypeOptions, setCarTypeOptions] = useState<SelectOption[]>([]);

  const [isSearch, setIsSearch] = useState(false);
  const [isQuotationModalOpen, setIsQuotationModalOpen] = useState(false);
  const [quotationModalItems, setQuotationModalItems] = useState<string[]>([]);

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format('YYYY-MM-DD');
  };
  useEffect(() => {
    fetchcarTypeData();
  }, []);
  const fetchcarTypeData = useCallback(async () => {
    try {
      const res = await callApi<carTypeApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/carTypeVehicleReceipt`,
        'POST',
        { length: '-1', search: '' },
      );

      if (!Array.isArray(res)) {
        console.warn('Unexpected API response format.');
        return [];
      }

      const item = res.map((item) => ({
        value: item.id,
        label: item.text,
      }));
      setCarTypeOptions(item);
    } catch (error: any) {
      if (error?.response?.status === 404) {
        console.error('Device Type data not found (404).');
      } else {
        console.error('Failed to fetch DeviceType:', error);
      }

      return [];
    }
  }, []);
  const fetchServiceHistory = useCallback(
    async ({
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: SortDirection;
    }) => {
      setIsLoading(true);
      try {
        const query = new URLSearchParams({
          page: page.toString(),
          perPage: pageSize.toString(),
          order: sortColumn ?? 'running_no',
          sort: sortDirection,
          search: appliedFilters.keyword,
          carType_id: appliedFilters.carType_id,
          startDate: appliedFilters.startDate,
          endDate: appliedFilters.endDate,
        });

        const response = await callApi<ApiResponse>(
          `${API_BASE_URL}/v1/CustomerService/vehicle-receipt/list?${query.toString()}`,
        );
        if (response && response.data) {
          console.log('Fetched service history data:', response);
          setTableData(response.data);
          setTotalCount(response.total || 0);
        } else {
          setTableData([]);
          setTotalCount(0);
        }
      } catch (error) {
        // console.error('Failed to fetch service history:', error);
        setTableData([]);
        setTotalCount(0);
      } finally {
        setIsLoading(false);
      }
    },
    [isSearch],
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
      Swal.fire({
        title: 'สำเร็จ!',
        text: 'บันทึกลูกค้าเรียบร้อยแล้ว',
        icon: 'success',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      }).then(() => {
        handleCloseCustomerModal();
        fetchServiceHistory({
          page: currentPage,
          pageSize,
          sortColumn,
          sortDirection,
        });
      });
    } catch (error) {
      Swal.fire({
        title: 'เกิดข้อผิดพลาด!',
        text: 'ไม่สามารถบันทึกลูกค้าได้ กรุณาลองใหม่อีกครั้ง',
        icon: 'error',
        confirmButtonText: 'ตกลง',
      });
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
    setAppliedFilters({ ...appliedFilters });
    setTableVersion((prev) => prev + 1);
    setIsSearch((prev) => !prev);
  };

  const handleReset = () => {
    setAppliedFilters({
      keyword: '',
      carType_id: '',
      startDate: '',
      endDate: '',
    });
    setCurrentPage(1);
    setTableVersion((prev) => prev + 1);
    setIsSearch((prev) => !prev);
  };

  const handleFetchData = useCallback(
    (params: {
      page: number;
      pageSize: number;
      sortColumn: string | null;
      sortDirection: SortDirection;
    }) => {
      setCurrentPage(params.page);
      setPageSize(params.pageSize);

      const effectiveSortColumn = params.sortColumn ?? 'running_no';
      setSortColumn(effectiveSortColumn);

      // ensure initial/default is desc when no column sort is applied yet
      setSortDirection(params.sortColumn ? params.sortDirection : 'desc');
    },
    [],
  );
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
      Swal.fire({
        title: 'ยืนยันการยกเลิก?',
        text: 'คุณต้องการยกเลิกใบรับรถนี้หรือไม่?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'ใช่, ยกเลิก',
        cancelButtonText: 'ไม่, ยกเลิก',
      }).then(async (result) => {
        if (result.isConfirmed) {
          try {
            await callApi(
              `${API_BASE_URL}/v1/CustomerService/vehicle-receipt/delete/` + id,
              'DELETE',
            );
            Swal.fire({
              title: 'สำเร็จ!',
              text: 'ยกเลิกรายการเรียบร้อยแล้ว',
              icon: 'success',
              showConfirmButton: false,
              timer: 1500,
              timerProgressBar: true,
            }).then(() => {
              const nextPage =
                tableData.length <= 1 && currentPage > 1 ? currentPage - 1 : currentPage;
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
            });
          } catch (error) {
            Swal.fire({
              title: 'เกิดข้อผิดพลาด!',
              text: 'ไม่สามารถยกเลิกรายการได้ กรุณาลองใหม่อีกครั้ง',
              icon: 'error',
              confirmButtonText: 'ตกลง',
            });
          }
        }
      });
    },
    [currentPage, pageSize, sortColumn, sortDirection, fetchServiceHistory, tableData.length],
  );

  const handleApproveRepair = useCallback(
    async (id: string | number) => {
      try {
        await callApi(`${API_BASE_URL}/v1/CustomerService/vehicle-receipt/approve-repair`, 'POST', {
          id,
        });
        Swal.fire({
          title: 'สำเร็จ!',
          text: 'อนุมัติส่งซ่อมเรียบร้อยแล้ว',
          icon: 'success',
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => {
          fetchServiceHistory({
            page: currentPage,
            pageSize,
            sortColumn,
            sortDirection,
          });
        });
      } catch (error) {
        Swal.fire({
          title: 'เกิดข้อผิดพลาด!',
          text: 'ไม่สามารถอนุมัติส่งซ่อมได้ กรุณาลองใหม่อีกครั้ง',
          icon: 'error',
          confirmButtonText: 'ตกลง',
        });
      }
    },
    [currentPage, pageSize, sortColumn, sortDirection, fetchServiceHistory],
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const parseQuotationItems = useCallback((quotation: string): string[] => {
    if (!quotation) return [];
    try {
      const decoded = quotation.replace(/&quot;/g, '"');
      const json = JSON.parse(decoded);
      return json.order_list
        ?.filter((item: any) => item.checked)
        .map((item: any) => item.label) || [];
    } catch {
      return [];
    }
  }, []);

  const handleOpenQuotationModal = useCallback((items: string[]) => {
    setQuotationModalItems(items);
    setIsQuotationModalOpen(true);
  }, []);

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
        renderCell: (_value, row) => {
          const record = row as ServiceHistoryRow;
          return (
            <div className="space-y-1">
              <span className="font-semibold text-gray-900">{record.csTicket_no || '-'}</span>
              {record.quotation_id != null && record.quotation_id !== '' && (
                <div className="flex items-center gap-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-200">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                    </svg>
                    QT: {record.quotation_id}
                  </span>
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: 'csServiceReq_date_th',
        label: 'วันที่เข้ารับบริการ',
        align: 'center',
        nowrap: true,
        sortable: true,
        renderCell: (value) => <span className="whitespace-nowrap">{value}</span>,
      },
      {
        id: 'nextservicedate_th',
        label: 'กำหนดครั้งถัดไป',
        align: 'center',
        nowrap: true,
        sortable: true,
        renderCell: (value) => <span className="whitespace-nowrap">{value}</span>,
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
        id: 'quotation',
        label: 'ข้อมูลการสั่งซ่อม',
        align: 'left',
        nowrap: true,
        renderCell: (value) => {
          if (!value) return <div className="text-sm text-gray-700">-</div>;
          const items = parseQuotationItems(value as string);
          if (items.length === 0) return <div className="text-sm text-gray-700">-</div>;
          const displayItems = items.slice(0, 3);
          const hasMore = items.length > 3;
          return (
            <div className="text-sm text-gray-700">
              {displayItems.map((item, idx) => (
                <div key={idx}>• {item}</div>
              ))}
              {hasMore && (
                <button
                  type="button"
                  className="text-blue-600 hover:text-blue-800 hover:underline text-xs mt-1 cursor-pointer"
                  onClick={() => handleOpenQuotationModal(items)}
                >
                  ...ดูทั้งหมด ({items.length} รายการ)
                </button>
              )}
            </div>
          );
        },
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
              {/* ticket_no */}
              {row.ticket_no != null && row.ticket_no !== '' && (
                <div className="flex items-center gap-1 mt-1 mb-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-200">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                    </svg>
                    {row.ticket_no}
                  </span>
                </div>
              )}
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
                      // onChange={(e) => {
                      //   if (e.target.checked) {
                      //     handleApproveRepair(row.id);
                      //   }
                      // }}
                      onChange={(e) => {
                        if (e.target.checked) {
                          router.push(`/repair-service-records/formCS/${row.csServiceReq_id}/`)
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
      handleCancelHistory,
      handleEditHistory,
      handleApproveRepair,
      handleOpenCustomerModal,
      handleOpenQuotationModal,
      parseQuotationItems,
      statusDisplayMap,
    ],
  );

  const exportToExcel = () => {
    const exportData = tableData.map((item, index) => ({
      ลำดับ: index + 1,
      เลขที่ใบรับรถ:
        item.csTicket_no +
        (item.quotation_id ? ` (QT: ${item.quotation_id})` : ''),
      วันที่เข้ารับบริการ: item.csServiceReq_date_th,
      กำหนดครั้งถัดไป: item.nextservicedate_th,
      ข้อมูลลูกค้า: item.posCustomer_name,
      ข้อมูลรถ:
        `ทะเบียน: ${item.xVehicleID_c || '-'}
          อุปกรณ์: ${item.EquipDescription || '-'}
          ยี่ห้อ: ${item.Brand || '-'}
          รุ่น: ${item.xBrand_c || '-'}
          `,
      ข้อมูลการสั่งซ่อม: parseQuotationItems(item.quotation).join(', '),
      จำนวนเงินรวม: item.total_amount,
      ผู้ออกใบรับรถ: item.action_name,
      สถานะ:
        statusDisplayMap[item.csServiceReqStatus_id as ServiceStatus]?.label || '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData, { origin: "A3" });
    // ✅ ใส่ Title
    worksheet["A1"] = {
      v: "รายงานข้อมูลการสั่งซ่อม (Repair Report)",
      t: "s",
      s: {
        font: { bold: true, sz: 16 },
        alignment: { horizontal: "center" },
      },
    };

    // merge title
    worksheet["!merges"] = [
      {
        s: { r: 0, c: 0 },
        e: { r: 0, c: 9 },
      },
    ];

    worksheet["!cols"] = [
      { wch: 6 },
      { wch: 15 },
      { wch: 18 },
      { wch: 18 },
      { wch: 25 },
      { wch: 40 },
      { wch: 40 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Repair Report");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const file = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(file, "repair_report.xlsx");
  };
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
                value={appliedFilters.keyword}
                onChange={(event) =>
                  setAppliedFilters((prevData) => ({
                    ...prevData,
                    keyword: event.target.value,
                  }))
                }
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
              <select
                className="w-full h-11 bg-white rounded-md border px-3 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-200"
                value={appliedFilters.carType_id}
                onChange={(e) => {
                  const value = e.target.value;
                  setAppliedFilters((prevData) => ({
                    ...prevData,
                    carType_id: value,
                  }));
                }}
              >
                <option value="">ประเภทรถทั้งหมด</option>
                {carTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-4">
              <DatepickerSearch
                key={tableVersion}
                label="วันที่เข้ารับบริการ (เริ่มต้น)"
                defaultDate={appliedFilters.startDate}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setAppliedFilters((prevData) => ({
                    ...prevData,
                    startDate: date,
                  }));
                }}
              />
            </div>

            <div className="lg:col-span-4">
              <DatepickerSearch
                key={tableVersion}
                label="วันที่เข้ารับบริการ (สิ้นสุด)"
                defaultDate={appliedFilters.endDate}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setAppliedFilters((prevData) => ({
                    ...prevData,
                    endDate: date,
                  }));
                }}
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
        <div className="w-6/12 gap-6 md:grid-cols-2 flex justify-end -mb-4">
          <button
            onClick={exportToExcel}
            disabled={false}
            className={`rounded px-4 py-2 text-sm font-medium text-white transition w-full
              ${isLoading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700'
              }`}
          >
            Download Excel
          </button>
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

      {/* Quotation Modal */}
      <Modal
        isOpen={isQuotationModalOpen}
        onClose={() => setIsQuotationModalOpen(false)}
        className="max-w-[500px] m-4"
      >
        <div className="relative w-full p-6 bg-white no-scrollbar rounded-3xl dark:bg-gray-900">
          <h4 className="mb-4 text-xl font-semibold text-gray-800 dark:text-white/90">
            รายการสั่งซ่อมทั้งหมด
          </h4>
          <ul className="space-y-2 max-h-[400px] overflow-y-auto">
            {quotationModalItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="font-medium text-gray-500 min-w-[24px]">{idx + 1}.</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-end mt-6">
            <Button size="sm" variant="outline" onClick={() => setIsQuotationModalOpen(false)}>
              ปิด
            </Button>
          </div>
        </div>
      </Modal>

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
              ทะเบียน: {activeCustomerRow?.xVehicleID_c || '-'}
            </p>
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
              ข้อมูลรถ: {activeCustomerRow?.EquipDescription || '-'} /{' '}
              {activeCustomerRow?.Brand || '-'} / {activeCustomerRow?.xBrand_c || '-'}
            </p>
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
