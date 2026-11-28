'use client';
import React, { useState, useCallback, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import type { SweetAlertResult } from 'sweetalert2';
import Label from '@/components/form/Label';
import Input from '@/components/form/input/InputField';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import StatusBadge from '@/components/ui/badges/StatusBadge';
import callApi, { API_BASE_URL } from '@/services/api';
import { usePermissions } from '@/context/PermissionContext';
import Select2 from '@/components/ui/select/Select2Api';
import { formatNumThousand } from '@/utils/numberUtils';
import { decodeHtmlEntities } from '@/utils/helper';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPaperclip } from '@fortawesome/free-solid-svg-icons';
export interface DeviceList {
  id: number;
  InActive: number;
  Equipments_id: string;
  EquipID: string;
  Description: string;
  SerialNum: string;
  xVehicleID_c: string;
  xBrand_c: string;
  Model: string;
  Brand: string;
  StatusID: string;
  user_prefix_name: any;
  action_name: string;
  eq_equipType_code: string;
  eq_equipType_name: string;
  'StatusID-text': string;
  locName: string;
}
interface Search {
  search: string;
  equipType_code: string;
  repair_type: string;
  company_id: string;
  locID: string;
}

interface SelectOption {
  value: string;
  label: string;
}

interface DeviceTypeApiResponseItem {
  id: string;
  code: string;
  text: string;
}

interface RepairTypeApiResponseItem {
  id: string;
  code: string;
  text: string;
}
interface CountList {
  all_count: number;
  active: number;
  inActive: number;
  status_normal: number;
  status_repair: number;
  status_cancel: number;
}

export default function DeviceListPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [deviceListData, setDeviceListData] = useState<DeviceList[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [countList, setCountList] = useState<CountList[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState<Search>({
    search: '',
    equipType_code: '',
    repair_type: '',
    company_id: '',
    locID: '',
  });
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [resetKey, setResetKey] = useState<number>(0);

  const handleResetForm = () => {
    setSearch({
      search: '',
      equipType_code: '',
      repair_type: '',
      company_id: '',
      locID: '',
    });
    setStatusFilter('');
    setResetKey((prev) => prev + 1);
    setRefetchTrigger((prev) => prev + 1);
  };

  interface CompanyApiResponseItem {
    id: string;
    text: string;
  }
  const fetchEquipmentsLocationData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/equipmentsLocation`,
        "POST",
        { length: "-1", search: query, isCompany: '1' }
      );

      if (!Array.isArray(res)) {
        console.warn("Unexpected API response format.");
        return [];
      }

      return res.map((item) => ({
        value: item.id,
        label: item.text,
      }));
    } catch (error: any) {
      if (error?.response?.status === 404) {
        console.error("Company data not found (404).");
      } else {
        console.error("Failed to fetch companies:", error);
      }

      return [];
    }
  };
  const fetchCompaniesData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/companysByLogin`,
        "POST",
        { length: "-1", search: query }
      );

      if (!Array.isArray(res)) {
        console.warn("Unexpected API response format.");
        return [];
      }

      return res.map((item) => ({
        value: item.id,
        label: item.text,
      }));
    } catch (error: any) {
      if (error?.response?.status === 404) {
        console.error("Company data not found (404).");
      } else {
        console.error("Failed to fetch companies:", error);
      }

      return [];
    }
  };
  // ฟังก์ชันเดิม
  const fetchDeviceTypeData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<DeviceTypeApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/equipType`,
        'POST',
        { length: '-1', search: query, repair_type: search.repair_type },
      );

      if (!Array.isArray(res)) {
        console.warn('Unexpected API response format.');
        return [];
      }

      return res.map((item) => ({
        value: item.code,
        label: `[${item.code}] ${item.text}`,
      }));
    } catch (error: any) {
      if (error?.response?.status === 404) {
        console.error('Device Type data not found (404).');
      } else {
        console.error('Failed to fetch DeviceType:', error);
      }
      return [];
    }
  };

  // 🆕 ฟังก์ชันใหม่สำหรับ repair_type
  const fetchRepairTypeData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<RepairTypeApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/repair_type`,
        'POST',
        { length: '-1', search: query },
      );

      if (!Array.isArray(res)) {
        console.warn('Unexpected API response format.');
        return [];
      }

      return res.map((item) => ({
        value: item.id,
        label: ` ${item.text}`,
      }));
    } catch (error: any) {
      if (error?.response?.status === 404) {
        console.error('Repair Type data not found (404).');
      } else {
        console.error('Failed to fetch RepairType:', error);
      }
      return [];
    }
  };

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
        order: sortColumn || 'running_no',
        sort: sortDirection,
        StatusID: statusFilter,
        ...search,
      });
      try {
        const response = await callApi<{
          data: DeviceList[];
          total: number;
          Count: CountList[];
        }>(`${API_BASE_URL}/v1/devicelist/list?${query.toString()}`);

        const enrichedData = response.data.map((deviceList: DeviceList, index: number) => ({
          ...deviceList,
          id: (page - 1) * pageSize + index + 1,
        }));

        setDeviceListData(enrichedData);
        setTotalCount(response.total);
        setCountList(response.Count);
      } catch (error) {
        Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูล Supplier ได้', 'error');
      } finally {
        setLoading(false);
      }
    },
    [refetchTrigger],
  );

  const handleDelete = (id: number | string) => {
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: 'คุณต้องการลบรายการอุปกรณ์นี้ใช่หรือไม่?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'ใช่, ลบเลย!',
      cancelButtonText: 'ยกเลิก',
    }).then(async (result: SweetAlertResult) => {
      if (result.isConfirmed) {
        setLoading(true);
        try {
          await callApi(`${API_BASE_URL}/v1/devicelist/delete/${id}`, 'DELETE');
          setRefetchTrigger((prev) => prev + 1);
          Swal.fire({
            title: 'ลบแล้ว!',
            text: `รายการอุปกรณ์ถูกลบเรียบร้อยแล้ว`,
            icon: 'success',
            showConfirmButton: false,
            timer: 1500,
          });
        } catch {
          Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถลบรายการอุปกรณ์ ได้', 'error');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setSearch((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="รายการอุปกรณ์"
        pageName={['ตั้งค่าข้อมูลพื้นฐาน', 'ข้อมูลอุปกรณ์', 'รายการอุปกรณ์']}
        paths={['', '']}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* Search and Filter */}
        <form
          onSubmit={(e) => {
            e.preventDefault(); // ป้องกันการ reload หน้า
            setRefetchTrigger((prev) => prev + 1);
          }}
        >
          <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
            {/* === แถวที่ 1 === */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <Label>ค้นหา</Label>
                <Input
                  key={`search-${resetKey}`}
                  name="search"
                  placeholder="ชื่อรถ/เครื่องจักร/อุปกรณ์ หรือ ทะเบียน"
                  type="text"
                  onChange={handleInputChange}
                  className="!h-auto !py-2"
                />
              </div>
              <div>
                <Label>ประเภทงานซ่อม</Label>
                <Select2
                  key={`repairType_${resetKey}`}
                  value={search.repair_type}
                  onChange={(value) => {
                    setSearch((prevData) => ({
                      ...prevData,
                      repair_type: value,
                    }));
                  }}
                  fetchOptions={fetchRepairTypeData}
                  isSearchable={true}
                  placeholder="ทั้งหมด"
                  required={false}
                />
              </div>
              <div>
                <Label>ประเภทอุปกรณ์</Label>
                <Select2
                  key={`equipType_${search.repair_type}_${resetKey}`}
                  value={search.equipType_code}
                  onChange={(value) => {
                    setSearch((prevData) => ({
                      ...prevData,
                      equipType_code: value,
                    }));
                  }}
                  fetchOptions={fetchDeviceTypeData}
                  isSearchable={true}
                  placeholder="ทั้งหมด"
                  required={false}
                />
              </div>
            </div>

            {/* === แถวที่ 2 === */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                  สถานะ
                </label>
                <select
                  id="StatusID-text"
                  name="StatusID-text"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full rounded-lg border border-stroke bg-transparent py-2 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                >
                  <option value="">ทั้งหมด</option>
                  <option value="PTG1">สถานะปกติ</option>
                  <option value="PTG2">อยู่ระหว่างซ่อมแซม</option>
                  <option value="PTG3">ยกเลิกการใช้งาน</option>
                </select>
              </div>
              <div>
                <Label>บริษัท</Label>
                <Select2
                  key={`company_${resetKey}`}
                  value={search.company_id}
                  onChange={(value) => {
                    setSearch((prevData) => ({
                      ...prevData,
                      company_id: value,
                    }));
                  }}
                  fetchOptions={fetchCompaniesData}
                  isSearchable={true}
                  placeholder="ทั้งหมด"
                  required={false}
                />
              </div>
              <div>
                <Label>สถานที่</Label>
                <Select2
                  key={`loc_${resetKey}`}
                  value={search.locID}
                  onChange={(value) => {
                    setSearch((prevData) => ({
                      ...prevData,
                      locID: value,
                    }));
                  }}
                  fetchOptions={fetchEquipmentsLocationData}
                  isSearchable={true}
                  placeholder="ทั้งหมด"
                  required={false}
                />
              </div>
              <div className="flex justify-end items-end gap-2">
                <Button
                  size="sm"
                  type="submit"
                  className="mt-5 primary-root"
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
                <Button
                  size="sm"
                  className="mt-5 bg-orange-500 text-white hover:bg-orange-600"
                  onClick={handleResetForm}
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
        </form>
        {/* Search and Filter */}

        <div className="flex justify-between items-end mt-4 mb-2">
          <div className="grid grid-cols-3 justify-start items-center gap-2">
            <div className="flex items-center bg-blue-50 border-blue-200 border dark:bg-blue-900/20 px-3 py-2 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-300 mr-2">จำนวนทั้งหมด:</span>
              <span className="text-lg font-semibold text-blue-700 dark:text-blue-300">
                {formatNumThousand(countList?.all_count || 0)}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">รายการ</span>
            </div>

            <div className="flex items-center bg-green-50 border-green-200 border dark:bg-green-900/20 px-3 py-2 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-300 mr-2">สถานะปกติ:</span>
              <span className="text-lg font-semibold text-green-700 dark:text-green-300">
                {formatNumThousand(countList?.status_normal || 0)}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">รายการ</span>
            </div>

            <div className="flex items-center bg-yellow-50 border-yellow-200 border dark:bg-yellow-900/20 px-3 py-2 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-300 mr-2">ซ่อมแซม:</span>
              <span className="text-lg font-semibold text-yellow-700 dark:text-yellow-300">
                {formatNumThousand(countList?.status_repair || 0)}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">รายการ</span>
            </div>

            <div className="flex items-center bg-red-50 border-red-200 border dark:bg-red-900/20 px-3 py-2 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-300 mr-2">ยกเลิกใช้งาน:</span>
              <span className="text-lg font-semibold text-red-700 dark:text-red-300">
                {formatNumThousand(countList?.status_cancel || 0)}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">รายการ</span>
            </div>

            <div className="flex items-center bg-emerald-50 border-emerald-200 border dark:bg-emerald-900/20 px-3 py-2 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-300 mr-2">Active:</span>
              <span className="text-lg font-semibold text-emerald-700 dark:text-emerald-300">
                {formatNumThousand(countList?.active || 0)}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">รายการ</span>
            </div>

            <div className="flex items-center bg-gray-50 border-gray-200 border dark:bg-gray-900/20 px-3 py-2 rounded-lg">
              <span className="text-sm text-gray-600 dark:text-gray-300 mr-2">Inactive:</span>
              <span className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                {formatNumThousand(countList?.inActive || 0)}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">รายการ</span>
            </div>
          </div>
          <div className="flex flex-1 justify-end" style={{ marginRight: 5, whiteSpace: 'nowrap' }}>
            {add_p === 1 && (
              <Button
                size="sm"
                variant="secondary"
                className="mt-6"
                onClick={() => router.push('/device-list/form/new')}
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
                เพิ่มข้อมูล
              </Button>
            )}
          </div>
          {/* <div>
            {add_p === 1 && (
              <Button
                size="sm"
                variant="secondary"
                className="mt-6"
                onClick={() => router.push("/")}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="size-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4.5v15m7.5-7.5h-15"
                  />
                </svg>
                Equipment
              </Button>
            )}
          </div> */}
        </div>

        <div className="mt-3">
          <DataTable
            key={refetchTrigger}
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              {
                id: 'id',
                label: 'ลำดับ',
                align: 'center',
                sortable: true,
                sortField: 'Id',
              },
              {
                id: 'EquipID',
                label: 'EquipID',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'Description',
                label: 'ชื่อรถ/เครื่องจักร/อุปกรณ์',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span>{decodeHtmlEntities(row.Description)}</span>

                      {row.flagImage > 0 && (
                        <FontAwesomeIcon icon={faPaperclip} className={`ml-2 w-5 h-5`} />
                      )}
                    </div>
                    {row.eq_equipType_code != '' && (
                      <div className="text-xs text-gray-500">
                        <span>
                          {row.eq_equipType_code}:{row.eq_equipType_name}
                        </span>
                      </div>
                    )}
                  </div>
                ),
              },
              {
                id: 'carInformation',
                label: 'ข้อมูลรถ',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <p>
                    เลขตัวถัง : {row.SerialNum} <br /> ยี่ห้อ : {row.Brand}
                    <br /> รุ่น : {row.xBrand_c}
                  </p>
                ),
              },
              {
                id: 'xVehicleID_c',
                label: 'ทะเบียนรถ',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'emp_action_name',
                label: 'ผู้รับผิดชอบ',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'locName',
                label: 'สถานที่',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'StatusID-text',
                label: 'สถานะ',
                align: 'center',
                sortable: true,
                nowrap: true,
                renderCell: (_, row) => (
                  <div className="flex flex-col items-center">
                    <StatusBadge status={row['StatusID-text']?.toString()} />
                    {row.InActive === 1 && (
                      <span className="text-xs text-red-500 mt-1">Inactive</span>
                    )}
                  </div>
                ),
              },
              {
                id: 'actions',
                label: 'ดำเนินการ',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row: RowData) => (
                  <TableActions
                    id={row.Equipments_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? '/device-list/form' : undefined}
                    onDelete={delete_p ? (id) => handleDelete(id) : undefined}
                  />
                ),
              },
            ]}
            data={deviceListData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id" // เรียงลำดับเริ่มต้นด้วยคอลัมน์ที่มี id เป็น "name"
            defaultSortDirection="desc" // เรียงลำดับแบบ descending
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
