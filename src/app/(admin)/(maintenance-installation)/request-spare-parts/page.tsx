'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
// import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
// import { Modal } from '@/components/ui/modal';
import StatusServiceBadge from '@/components/ui/badges/StatusServiceBadge';
import { encryptId, decryptId } from '@/utils/idEncryption';
import SearchForm from './searchForm';
import Button from '@/components/ui/button/Button';
import callApi, { API_BASE_URL } from '@/services/api';
import Swal from 'sweetalert2';
import dayjs from 'dayjs';
import buddhistEra from 'dayjs/plugin/buddhistEra';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/th';

export default function AssignTaskPage() {
  const router = useRouter();
  const [data, setData] = useState<RowData[]>([]);
  const [filters, setFilters] = useState<any>({});
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [search, setSearch] = useState<string>('');
  const [isViewModalOpen, setIsViewModalOpen] = useState<boolean>(false);
  const [viewData, setViewData] = useState<any>(null);
  const [materialList, setMaterialList] = useState<any>([]);


  dayjs.extend(buddhistEra);
  dayjs.extend(customParseFormat);
  dayjs.locale('th');

  function parseThaiDate(thaiDateString: string, isEndDate = false): string {
    const date = dayjs(thaiDateString, 'D MMMM BBBB', 'th');
    if (!date.isValid()) return '';
    return date.format(`YYYY-MM-DD ${isEndDate ? '23:59:59' : '00:00:00'}`);
  }

  // Original data from API (with numeric IDs)
  const originalData = [
    {
      id: 1,
      request_no: 'PTG2504-00264',
      equ: '82-0145 นศ |<br/>A2-1:รถสิบล้อปากโม่<br /><a href=""><span style="color:#0000FF">JR6806240002-2</span></a>',
      treasury: 'xxxxxxxxx',
      for: 'เพื่อซ่อม',
      name: 'มะลิ แสนดี',
      date: '30/03/2568 10:25:51',
      status: 'รออนุมัติ',
    }
  ];

  const fetchData = useCallback
    (
      async ({
        page = 1,
        pageSize = 10,
        sortColumn = 'create_date',
        sortDirection = 'desc',
        ...extraFilters
      }: {
        page: number;
        pageSize?: number;
        sortColumn?: string | null;
        sortDirection?: 'asc' | 'desc';
        [key: string]: any;
      }) => {
        setLoading(true);
        try {
          const merged = { ...filters, ...extraFilters };
          if (sortColumn === 'date') {
            sortColumn = 'create_date'
          }
          const query = new URLSearchParams({
            page: page.toString(),
            perPage: pageSize.toString(),
            order: sortColumn || '',
            sort: sortDirection,
            search: search,
            ...(merged.searchTerm && { search: merged.searchTerm }),
            ...(merged.statusFilter != '0' && (merged.statusFilter != null) && { status: merged.statusFilter }),
            ...(merged.serviceTypeFilter && { equipment: merged.serviceTypeFilter }),
            ...(merged.startDate && {
              create_date_start: parseThaiDate(merged.startDate),
            }),
            ...(merged.endDate && {
              create_date_end: parseThaiDate(merged.endDate, true), // <-- ส่ง true เพื่อใช้เวลา 23:59:59
            }),
          });

          const response = await callApi<{
            data: any[];
            total: number;
          }>(
            `${API_BASE_URL}/v1/material/list?${query.toString()}`,
          );
          const enrichedData = response.data.map((item, idx) => {
            let equ = '';
            // console.log('item', item.Equipments)
            if (item?.Equipments) {
              // equ: '82-0145 นศ |<br/>A2-1:รถสิบล้อปากโม่<br /><a href=""><span style="color:#0000FF">JR6806240002-2</span></a>',
              let equList = item.Equipments
              equ = `${equList?.xVehicleID_c} |<br/>${equList?.Description} <br /><a href="#"><span style="color:#0000FF">${item?.ticket_no_assign}</span></a>`
            }
            let status = '';
            if (item?.status_id === 1) {
              status = 'รออนุมัติ'
            } else if (item?.status_id === 2) {
              status = 'ได้รับการอนุมัติแล้ว'
            } else if (item?.status_id === 3) {
              status = 'ไม่อนุมัติ'
            } else if (item?.status_id === 4) {
              status = 'ยกเลิก'
            }
            return {
              ...item,
              id: (page - 1) * pageSize + idx + 1,
              request_no: item.serviceReqMaterial_no,
              equ: equ,
              // treasury: item.ObjectiveDesc,
              for: item.ObjectiveDesc,
              name: item.create_by_name,
              date: item.create_date,
              status: status,
            }
          })
          setData(enrichedData);
          setTotalCount(response.total);
        } catch (error) {
          console.error('เกิดข้อผิดพลาดในการโหลดข้อมูล', error);
        } finally {
          setLoading(false);
        }
      }, []
    );
  // Use original data with numeric IDs for display

  const onView = async (id: string | number) => {
    // console.log(id);
    // ไม่เปลี่ยนหน้า - แสดงข้อมูลใน modal แทน
    const record = data.find(item => item.serviceReqMaterial_id === id);
    if (record) {
      console.log('record', record)
      setViewData(record);
      fetchMaterialList(record?.serviceReqMaterial_id)
      setIsViewModalOpen(true);
    }
  };

  const fetchMaterialList = async (id: string | number) => {
    const response: any = await callApi(`${API_BASE_URL}/v1/material/view/${id}`, 'GET');
    if (response.MaterialList) {
      const materialListWithOrder = (response.MaterialList || []).map((item: any, idx: any) => ({
        ...item,
        id: item.id || `${item.PartNum}-${idx}`, // ใช้ id ที่มีอยู่หรือสร้างจาก PartNum + index
        order: idx + 1,
      }));
      // console.log('response', response.MaterialList)
      setMaterialList(materialListWithOrder);
    }

  }
  const onApprove = (id: string | number) => {
    // console.log(id);
    // If id is an encrypted string, decrypt it to get the original numeric ID
    router.push('/');
  };

  const handleSearch = (newFilters: any) => {
    setFilters(newFilters);
    setRefetchTrigger((prev) => prev + 1);
    // ไม่ต้อง fetchData ตรงนี้
  };

  useEffect(() => {
    fetchData({ page: 1, pageSize: 10, ...filters });
  }, [filters]);

  const handleCancel = async (id: string | number, row: any) => {
    console.log('id', id)
    console.log('data', row)
    // const found = row.find((item) => item.id === Number(id));
    // console.log('found', found)
    Swal.fire({
      title: 'ยืนยันการยกเลิก',
      text: `คุณต้องการยกเลิกคำขอเบิกอะไหล่เลขที่ ${row?.serviceReqMaterial_no} หรือไม่`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ยืนยัน',
    }).then(async (result) => {
      if (result.isConfirmed) {
        console.log('ยกเลิกคำขอเบิกอะไหล่นี้แล้ว');
        const response = await callApi(`${API_BASE_URL}/v1/material/update-status-cancel/${row.serviceReqMaterial_id}`, 'PUT', {})
        filters.sortColumn = 'create_date'
        filters.sortDirection = 'desc'
        fetchData({ page: 1, pageSize: 10, ...filters });
      }
    });
    // setSelectedRecord(found || null);

    setIsOpenCancel(true);
  };



  return (
    console.log('isViewModalOpen', viewData),
    <>
      {/* Custom Modal */}

      {isViewModalOpen && viewData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '1024px',
            maxHeight: '90vh',
            overflowY: 'auto',
            borderRadius: '8px',
            backgroundColor: 'white',
            padding: '20px 32px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
          }}>
            <div className="flex items-center justify-between border-b border-gray-200 pb-4 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                รายละเอียดคำขอเบิกอะไหล่ [เลขที่แจ้งซ่อม : {viewData?.ticket_no_assign}]
              </h2>
              <button
                onClick={() => setIsViewModalOpen(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className='flex flex-row gap-4 mt-4'>
              <div className="flex flex-col gap-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  เลขที่ขอเบิก : {viewData?.serviceReqMaterial_no}
                </label>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Equipment :
                  {viewData?.Equipments?.xVehicleID_c} | {viewData?.Equipments?.Description} <a href="#"><span style={{ color: '#0000FF' }}></span></a>
                </label>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">เหตุผลการเบิก : {viewData.PersonName}</label>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">เพื่อ : {viewData.ObjectiveDesc}</label>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">ผู้บันทึก : {viewData.create_by_name}</label>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">วันที่บันทึก : {viewData.create_date}</label>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">สถานะ : <StatusServiceBadge status={viewData.status as string} /></label>

              </div>
              <div className="flex flex-row gap-4">
                <div className="md:col-span-2">

                </div>
              </div>
            </div>

            <div className="mt-6">
              <DataTable
                className="w-full text-sm"
                id="material-list-table"
                columns={[
                  {
                    id: 'order',
                    label: 'ลำดับ',
                    align: 'center',
                    sortable: false,
                  },
                  {
                    id: 'PartNum',
                    label: 'ชื่ออุปกรณ์',
                    align: 'left',
                    sortable: true,
                    renderCell: (value, row) => {
                      if (row.PartDescription) {
                        return (
                          <div key={`${row.PartNum}-${row.order}`}>
                            <div>{row.PartNum}</div>
                            <div className="text-gray-500">{row.PartDescription}</div>
                          </div>
                        );
                      }
                      return (
                        <div key={`${row.PartNum}-${row.order}`}>
                          <div>{row.PartNum}</div>
                        </div>
                      );
                    },
                  },
                  {
                    id: 'Qty',
                    label: 'จำนวน',
                    align: 'left',
                    sortable: false,
                  },
                  {
                    id: 'IUM',
                    label: 'หน่วยนับ',
                    align: 'left',
                    sortable: true,
                  },
                ]}
                data={materialList}
                hasPagination={false}
                initialPageSize={10}
                pageSizeOptions={[10, 25, 50, 100]}
                stateSave={true}
                stateDuration={0}
              />
            </div>
          </div>
        </div>
      )}
      <div className="p-4">
        {/* View Modal */}

        <PageBreadCrumb
          pageTitle="บันทึกเบิกอะไหล่"
          pageName={['แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์', 'บันทึกเบิกอะไหล่']}
          paths={['', '']}
        />
        <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
          {/* Search and Filter */}
          <SearchForm onSearch={handleSearch} />
          {/* Search and Filter */}
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              onClick={() => router.push('/request-spare-parts/form/new')}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-6"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              สร้างคำขอเบิก
            </Button>
          </div>
          <div className="mt-5">
            <DataTable
              className="w-full text-sm"
              id="user-groups-table"
              columns={[
                { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
                {
                  id: 'request_no',
                  label: 'เลขที่ขอเบิก',
                  align: 'left',
                  nowrap: true,
                  sortable: true,
                },
                {
                  id: 'equ',
                  label: 'ใช้งานกับ Equipment',
                  align: 'left',
                  nowrap: true,
                  sortable: true,
                  renderCell: (value) => <div dangerouslySetInnerHTML={{ __html: String(value) }} />,
                },
                {
                  id: 'for',
                  label: 'เพื่อ',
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
                  id: 'name',
                  label: 'ผู้บันทึก',
                  align: 'center',
                  nowrap: true,
                  sortable: true,
                },
                {
                  id: 'date',
                  label: 'วันที่บันทึกเบิก',
                  align: 'center',
                  nowrap: true,
                  sortable: true,
                },
                {
                  id: 'actions',
                  label: 'ดำเนินการ',
                  align: 'center',
                  nowrap: true,
                  sortable: false,
                  renderCell: (_, row) => {
                    const raw = String(row.ticket_no_assign ?? '');
                    return (
                      <TableActions
                        id={row.serviceReqMaterial_id}
                        // viewHref="#"
                        // viewType={{
                        //   type: Array.isArray(row.supplier_list) && row.supplier_list.length > 0 ? 'external' : 'internal',
                        // }}
                        onView={(id) => {
                          console.log('id', id)
                          onView(id);
                        }}
                        // viewNo={raw}
                        onCancel={
                          row.status === 'รออนุมัติ'
                            ? (id) => handleCancel(id, row)
                            : undefined
                        }
                      />
                    )
                  }
                  // serviceReqMaterial_id
                  // renderCell: (_, row) =>{
                  //   row.status === 'รออนุมัติ' ? (

                  //     <TableActions
                  //       id={row.id} // Encrypt the ID for security in URLs
                  //       onCancel={(id) => handleCancel(id, row)}
                  //     />
                  //   ) : (
                  //     <TableActions
                  //       id={encryptId(row.id)} // Encrypt the ID for security in URLs
                  //       viewHref="/"
                  //     />
                  //   ),}
                },
              ]}
              data={data}
              hasPagination={true}
              totalCount={totalCount}
              isLoading={loading}
              initialPageSize={10}
              pageSizeOptions={[10, 25, 50, 100]}
              onFetchData={fetchData}
              defaultSortColumn="create_date"
              defaultSortDirection="desc"
              stateSave={true}
              stateDuration={0}
            />
          </div>
        </div>


      </div>
    </>
  );
}
