'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { SingleValue } from 'react-select';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import Select2 from '@/components/ui/select/Select2Api';
import callApi, { API_BASE_URL } from '@/services/api';
import { formatNumThousand } from '@/utils/numberUtils';
import RepairServiceFormModal from './RepairServiceFormModal';

interface CategoryOption {
  company_id: string;
  typeCode: string;
  label: string;
  value: number;
}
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
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // State for search filters
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [selectedEquipmentType, setSelectedEquipmentType] = useState<string>('');
  const [equipmentListData, setEquipmentListData] = useState<
    Array<{
      id: string;
      code: string;
      repair_type: string;
      text: string;
      repair_list: Array<{
        running_no: number;
        repair_list_id: string;
        repair_list_name: string;
      }>;
    }>
  >([]);
  const [selectedEquipTypeCode, setSelectedEquipTypeCode] = useState<string>('');
  const [equipmentListOptions, setEquipmentListOptions] = useState<
    Array<{ value: string; label: string }>
  >([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('');
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      setLoadingCategories(true);
      const response = await callApi<Array<{
        company_id: string;
        image_name: string;
        repair_type_id: string;
        type_name: string;
        count: number;
      }>>(`${API_BASE_URL}/v1/pm-plan-setting/dashboard`);

      const transformedData = response.map((item) => ({
        company_id: item.company_id,
        typeCode: item.repair_type_id,
        label: item.type_name,
        value: item.count,
      }));
      setCategories(transformedData);
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);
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
        repair_list_id: selectedCategoryFilter ?? '',
        equipType_code: selectedEquipTypeCode ?? '',
        search: searchTerm,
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
  const fetchEquipmentOptions = React.useCallback(async (query: string) => {
    try {
      const url = `${API_BASE_URL}/v1/select/equipTypePM`;
      const response = await callApi<
        Array<{
          id: string;
          code: string;
          text: string;
          repair_type: string;
          repair_list: Array<{
            running_no: number;
            repair_list_id: string;
            repair_list_name: string;
          }>;
        }>
      >(
        url,
        'POST',
        {
          // pmType: 1, //1 คือ ยานพาหนะ
          search: query || '',
          length: '',
        },
        {
          'Content-Type': 'application/json',
        },
      );

      setEquipmentListData(response);

      return response.map((item) => ({
        value: item.id,
        label: `${item.code} - ${item.text}`,
      }));
    } catch (error) {
      console.error('Error fetching equipment types:', error);
      setEquipmentListData([]);
      return [];
    }
  }, []);


    const handleCategoryClick = (selectedOption: SingleValue<{ value: string; label: string }>) => {
      if (selectedOption) {
        router.push(`/pm-plan/setting/listByClassified/${selectedOption.value}?label=${encodeURIComponent(selectedOption.label)}`);
      }
    };
  const handleEquipmentSelect = (value: string) => {
    setSelectedEquipmentType(value);

    const selectedEquipment = equipmentListData.find((equipType) => equipType.id === value);
    setSelectedEquipTypeCode(selectedEquipment?.code ?? '');

    if (!value) {
      setEquipmentListOptions([]);
      return;
    }

    if (selectedEquipment && selectedEquipment.repair_list) {
      // Transform repair_list to options format
      const options = selectedEquipment.repair_list.map((equip) => ({
        value: equip.repair_list_id,
        label: ` - ${equip.repair_list_name}`,
      }));
      setEquipmentListOptions(options);
    } else {
      setEquipmentListOptions([]);
    }
  };
  const handleResetFormSearch = () => {
    setSearchTerm('');
    setSelectedEquipmentType('');
    setSelectedEquipTypeCode('');
    setSelectedCategoryFilter('');
    setEquipmentListOptions([]);
    setRefetchTrigger((prev) => prev + 1);
  };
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
         <div className="grid w-10/12 gap-6 md:grid-cols-3">
                        <button onClick={() => router.push('/repair-service-waiting')}
                            className={`inline-flex items-center justify-between w-full px-5 py-2 border rounded-lg cursor-pointer transition-all 
                              text-white bg-blue-600 border-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:border-blue-600`} >
                            <div className="block">
                                <div className={`w-full text-[11px] text-blue-100`}>
                                    คลิกเพื่อเลือก
                                </div>
                                <div className="w-full text-base">ดูรายการรอเปิดใบแจ้งซ่อม</div>
                            </div>
                            <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                        </button>

                        <button 
                            onClick={() => {
                                const firstCategory = categories[0];
                                if (firstCategory) {
                                    handleCategoryClick({ value: firstCategory.typeCode, label: firstCategory.label });
                                }
                            }} 
                            className="inline-flex items-center justify-between w-full px-5 py-2 border rounded-lg cursor-pointer transition-all bg-grey-600 border-grey-600 hover:border-blue-500 hover:bg-white-700 dark:bg-grey-600 dark:border-grey-600"
                            disabled={loadingCategories || categories.length === 0}
                        >
                            <div className="block">
                                <div className={`w-full text-[11px] text-grey-100`}>
                                    คลิกเพื่อเลือก
                                </div>
                                <div className="w-full text-base">ดูรายการตามกำหนดบำรุงรักษา</div>
                            </div>
                            <svg className="w-8 h-8 ms-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                        </button>
        </div>
        <div className=" p-4 ">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 -mx-4 bg-green-50 border-green-200">
            <div className="md:col-span-3">
              <Label>คำค้น</Label>
              <Input
                placeholder="ระบุเลขที่/ชื่ออุปกรณ์"
                type="text"
                onChange={(e) => setSearchTerm(e.target.value)}
                className='bg-white dark:bg-gray-700 !h-11'
                value={searchTerm}
              />
            </div>
            {/* ประเภทอุปกรณ์ */}
            <div className="md:col-span-3">
              <Label className="block text-sm font-medium mb-2">ประเภทอุปกรณ์</Label>
              <Select2
                value={selectedEquipmentType}
                onChange={handleEquipmentSelect}
                fetchOptions={fetchEquipmentOptions}
                isSearchable={true}
                placeholder="เลือกประเภทอุปกรณ์"
                required={false}
                className="!h-11"
              />
            </div>

            {/* หมวดหมู่รายการ */}
            <div className="md:col-span-3">
              <Label className="block text-sm font-medium mb-2">หมวดหมู่รายการ</Label>
              <Select2
                value={selectedCategoryFilter}
                onChange={(value) => setSelectedCategoryFilter(value)}
                options={equipmentListOptions}
                isSearchable={true}
                placeholder="เลือกหมวดหมู่"
                required={false}
                className="!h-11"
              />
            </div>

            {/* ปุ่มค้นหา */}
            <div className="md:col-span-1 flex items-end pb-1">
              <Button
                variant="outline"
                size="sm"
                className="primary-root text-white w-full h-[40px]"
                onClick={() => setRefetchTrigger((prev) => prev + 1)}
              >
                ค้นหา
              </Button>
            </div>
            <div className="md:col-span-1 flex items-end pb-1">
              <Button
                size="sm"
                className="bg-orange-500 text-white hover:bg-orange-600 flex items-center gap-1 w-full h-[40px]"
                onClick={handleResetFormSearch}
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
        </div>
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
                      <div>{row.EquipID}</div>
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
                renderCell: (value, row) => {
                  let pm_status_name = "";
                  let latestInfo = "";
                  let nextInfo = "";
                  if (row.pm_status == 1) {
                    pm_status_name = "<span class='px-2 -py-1 rounded-lg bg-gray-500 text-white me-1'>ยังไม่มีรายการเปลี่ยน</span>";
                  } else if (row.pm_status == 2) {
                    pm_status_name = "<span class='px-2 -py-1 rounded-lg bg-orange-500 text-white me-1'>ใกล้ถึงกำหนดเปลี่ยน</span>";
                  } else if (row.pm_status == 3) {
                    pm_status_name = "<span class='px-2 -py-1 rounded-lg bg-red-500 text-white me-1'>ถึงกำหนดเปลี่ยน</span>";
                  }
 if(row.latest_mileage!==null){
  latestInfo = `<div class="text-xs text-blue-500">บริการล่าสุด : ${row.latest_serviceDate} <span class="text-emerald-600">| ${formatNumThousand(row.latest_mileage)} กม.</span></div>`;
}else if(row.latest_working_hours){
  latestInfo = `<div class="text-xs text-blue-500">บริการล่าสุด : ${row.latest_serviceDate} <span class="text-emerald-600">| ${formatNumThousand(row.latest_working_hours)} ชั่วโมง.</span></div>`;
 }
 if(row.next_appointment_mileage!==null){
  nextInfo = `<div class="text-xs text-yellow-600">นัดหมายครั้งถัดไป : ${row.next_appointmentDate}<span class="text-xs text-gray-500 "> | ${formatNumThousand(row.next_appointment_mileage)} กม.</span></div>`;
}else if(row.next_appointment_hours){
  nextInfo = `<div class="text-xs text-yellow-600">นัดหมายครั้งถัดไป : ${row.next_appointmentDate}<span class="text-xs text-gray-500 "> | ${formatNumThousand(row.next_appointment_hours)} ชั่วโมง.</span></div>`;
 }
                  return (
                    <div className="flex items-start">
                      <div>
                        <div className="font-semibold">{row.repair_list_name}</div>
                        <div className="text-md mt-1" dangerouslySetInnerHTML={{ __html: pm_status_name }}></div>
                        <div className="text-md mt-1" dangerouslySetInnerHTML={{ __html:latestInfo }}></div>
                        <div className="text-md mt-1" dangerouslySetInnerHTML={{ __html:nextInfo }}></div>
                      </div>
                    </div>
                  );
                },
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
                    onClick={() => setSelectedEventId(String(row.event_id_hash))}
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
      {selectedEventId && (
        <RepairServiceFormModal
          key={selectedEventId}
          eventId={selectedEventId}
          isOpen={true}
          onClose={() => setSelectedEventId(null)}
          onSuccess={() => {
            setSelectedEventId(null);
            setRefetchTrigger((current) => current + 1);
          }}
        />
      )}
    </div>
  );
}
