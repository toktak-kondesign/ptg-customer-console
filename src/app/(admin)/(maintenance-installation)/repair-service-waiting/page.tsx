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
        <div className=" p-4 ">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3">
              <Label>คำค้น</Label>
              <Input
                placeholder="ระบุเลขที่/ชื่ออุปกรณ์"
                type="text"
                onChange={(e) => setSearchTerm(e.target.value)}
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
