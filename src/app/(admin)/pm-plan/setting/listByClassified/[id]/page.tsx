'use client';
import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import Image from 'next/image';
import Button from '@/components/ui/button/Button';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import TableActions from '@/components/ui/table/TableActions';
import Select, { SingleValue } from 'react-select';
import { useRouter, useSearchParams, useParams } from 'next/navigation';
import SelectComponent from '@/components/form/Select';
import Label from '@/components/form/Label';
import callApi, { API_BASE_URL } from '@/services/api';
import { numberFormat } from 'highcharts';
import Select2 from '@/components/ui/select/Select2Api';
import { set } from 'zod';
export interface ResponseDataTable {
  data: dataApi[];
  statusCount: datastatusCount[];
  total: number;
  perPage: number;
  page: string;
}
export interface dataApi {
  Id: number;
  by_distance: number;
  by_timePeriodDays: number;
  latest_serviceDate: string;
  next_appointment_mileage: number;
  next_appointmentDate: string;
  Description: string;
  xVehicleID_c: string;
  repair_list_name: string;
  image_name: string;
  staff_prefix_name: string;
  staff_firstName_th: string;
  staff_lastName_th: string;
  action_name: string;
  chauffeur_name: string;
  pm_status: number;
  pm_status_name: number;
  hash: string;
  serviceReqRunning_no: number;
}
interface CategoryOption {
  company_id: string;
  typeCode: string;
  label: string;
  value: number;
}
export interface datastatusCount {
  pm_status: number;
  pm_status_name: string;
  count: number;
}

export default function ListByClassified() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const label = searchParams?.get('label') || 'รายการ';
  const repair_type_id = (params?.id as string) || '';
  // console.log(`params repair_type_id: ${repair_type_id}`);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [dataList, setdataList] = useState<dataApi[]>([]);
  const [statusCount, setstatusCount] = useState<datastatusCount[]>([]);
  const [search, setSearch] = useState<string>('');
  const [pmstatus, setPmstatus] = useState<string>('');
  const [selectedRepairList, setSelectedRepairList] = useState<string>('');
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const handleHistoryBack = () => {
    router.back();
  };
  const handleGoBackToList = () => {
    router.push('/repair-service-waiting/');
  };
  const handleResetFormSearch = () => {
    setSelectedRepairList('');
    setPmstatus('');
    setSearch('');
    setRefetchTrigger((prev) => prev + 1);
  };

  const fetchCategories = useCallback(async () => {
    try {
      setLoadingCategories(true);
      const response = await callApi<
        Array<{
          company_id: string;
          image_name: string;
          repair_type_id: string;
          type_name: string;
          count: number;
        }>
      >(`${API_BASE_URL}/v1/pm-plan-setting/dashboard`);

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

  const handleCategoryChange = (selectedOption: SingleValue<{ value: string; label: string }>) => {
    if (selectedOption) {
      router.push(
        `/pm-plan/setting/listByClassified/${selectedOption.value}?label=${encodeURIComponent(
          selectedOption.label,
        )}`,
      );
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
        order: sortColumn || '',
        sort: sortDirection,
        search: search,
        pm_status: pmstatus,
        repair_type_id: repair_type_id,
        repair_list_id: selectedRepairList,
      });

      const response = await callApi<ResponseDataTable>(
        `${API_BASE_URL}/v1/pm-plan-setting/datatableDashboard?${query.toString()}`,
      );
      console.log(`response`, response);

      const enrichedData = response.data.map((dataApi, index) => ({
        ...dataApi,
        id: (page - 1) * pageSize + index + 1,
      }));
      setdataList(enrichedData);
      setTotalCount(response.total);
      setstatusCount(response.statusCount);
      setLoading(false);
    },
    [refetchTrigger, search, pmstatus, repair_type_id, selectedRepairList],
  );
  const fetchRepairList = async (query: string) => {
    const response = await callApi<{ id: string; text: string }[]>(
      `${API_BASE_URL}/v1/select/repairListByRepairType/${repair_type_id}`,
      'POST',
      {
        search: query || '',
        length: '10',
        pmType: 1, //1 คือ ยานพาหนะ
      },
    );
    return response.map((item) => ({
      value: item.id,
      label: item.text,
    }));
  };
  // repairListByRepairType
  const getStatusConfig = (pmStatus: number) => {
    const configs: Record<
      number,
      { bgColor: string; borderColor: string; textColor: string; icon: string; label: string }
    > = {
      1: {
        bgColor: 'bg-emerald-50',
        borderColor: 'border-emerald-300',
        textColor: 'text-emerald-700',
        icon: '✓',
        label: 'ปกติ',
      },
      2: {
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-300',
        textColor: 'text-amber-700',
        icon: '⚠',
        label: 'เตือน',
      },
      3: {
        bgColor: 'bg-red-50',
        borderColor: 'border-red-300',
        textColor: 'text-red-700',
        icon: '!',
        label: 'ฉุกเฉิน',
      },
    };
    return configs[pmStatus] || configs[1];
  };

  const columns: Column[] = [
    { id: 'id', label: 'ลำดับ', align: 'center', width: '70px', sortable: true },
    {
      id: 'registrationNumber',
      label: 'เลขที่/ชื่ออุปกรณ์',
      align: 'left',
      sortable: true,
      renderCell: (value, row: RowData) => {
        return (
          <div>
            <div>{row.xVehicleID_c}</div>
            <div className="text-xs text-blue-500">{row.Description}</div>
          </div>
        );
      },
    },
    { id: 'chauffeur_name', label: 'พนักงาน', align: 'left', sortable: true },
    {
      id: 'maintenanceItem',
      label: 'รายการ',
      align: 'left',
      sortable: true,
      renderCell: (value, row: RowData) => {
        let notiBadge =
          'bg-gray-100 border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
        switch (row.pm_status) {
          case 1:
            notiBadge =
              'bg-[#b8feb4] border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
            break;
          case 2:
            notiBadge =
              'bg-[#fcee21] border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
            break;
          case 3:
            notiBadge =
              'bg-[#ff9f9f] border border-gray-200 px-2 py-0 rounded-sm mt-4 mb-4 me-4 justify-center items-center';
            break;
        }

        return (
          <div className="flex items-start">
            {row.pm_status === 1 && (
              <div className="me-2 w-20 justify-center items-center">
                <Image src="/images/no-change.svg" alt="Maintenance" width={64} height={64} />{' '}
              </div>
            )}
            {row.pm_status === 2 && (
              <div className="me-2 w-20 justify-center items-center">
                <Image src="/images/close-change.svg" alt="Maintenance" width={64} height={64} />{' '}
              </div>
            )}
            {row.pm_status === 3 && (
              <div className="me-2 w-20 justify-center items-center">
                <Image src="/images/must-change.svg" alt="Maintenance" width={64} height={64} />{' '}
              </div>
            )}

            <div>
              <div className="font-medium">
                <p className="mb-1 me-4 justify-center items-center">{row.repair_list_name} </p>
                <span className={`${notiBadge}`}> {row.pm_status_name} </span>
              </div>
              <div className="mt-2 row">
                <span className="text-xs text-blue-500 mt-2 -mb-2">
                  บริการล่าสุด : {row.latest_serviceDate ?? 'ไม่มี'}{' '}
                </span>
                <div className="text-xs text-yellow-600">
                  นัดหมายครั้งถัดไป : {row.next_appointmentDate ?? 'ไม่มี'}
                  {row.next_appointment_mileage && (
                    <>
                      {' | '}
                      <span className="text-lg text-gray-400 ">
                        {numberFormat(row.next_appointment_mileage, 0)} กม.
                      </span>
                    </>
                  )}
                </div>
              </div>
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
      renderCell: (_, row: RowData) =>
        row.serviceReqRunning_no > 0 ?
          null
          : (
            <Button
              size="sm"
              className="primary-root text-xs font-medium"
              onClick={() =>
                router.push(`/repair-service-records/formPM/ST-${row.hash}/`)
              }
            >
              เปิดใบแจ้งซ่อม
            </Button>
          ),
    }
  ];

  return (
    <>
      <div>
        <PageBreadCrumb
          pageTitle="รายการตามกำหนดบำรุงรักษา"
          pageName={['วางแผนการบำรุงรักษา', 'รายการรอเปิดใบแจ้งซ่อม', 'รายการตามกำหนดบำรุงรักษา']}
          paths={['', '', '']}
        />
      </div>

      <div className="mt-6">
        <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
          <h1 className="flex items-center text-lg dark:text-white/90 border-b pb-4">
            <div className="flex-1 flex items-center gap-4">
              <span className="font-medium">รายการ ::</span>
              <div className="min-w-[300px]">
                <Select
                  value={
                    categories.find((cat) => cat.typeCode === repair_type_id)
                      ? {
                        value: repair_type_id,
                        label: label,
                      }
                      : null
                  }
                  onChange={handleCategoryChange}
                  options={categories.map((cat) => ({
                    value: cat.typeCode,
                    label: `${cat.label}`,
                  }))}
                  isLoading={loadingCategories}
                  placeholder="เลือกหมวดหมู่..."
                  classNamePrefix="select"
                  className="text-sm"
                  styles={{
                    control: (base) => ({
                      ...base,
                      minHeight: '38px',
                      borderColor: '#3b82f6',
                    }),
                    singleValue: (base) => ({
                      ...base,
                      color: '#3b82f6',
                      fontWeight: '500',
                    }),
                  }}
                />
              </div>
            </div>
            <Button
              className="ml-2 -mt-4 mb-2"
              variant="outline"
              size="sm"
              onClick={handleGoBackToList}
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
                  d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
                />
              </svg>
              ย้อนกลับ
            </Button>
          </h1>
          <div className="mt-6">
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* คำค้น - ขยายให้กว้างขึ้น */}
                <div className="md:col-span-3">
                  <Label className="block text-sm font-medium mb-2">คำค้น</Label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="ค้นหาจากเลขที่/ชื่ออุปกรณ์"
                      onChange={(e) => setSearch(e.target.value)}
                      className="placeholder:italic placeholder:text-slate-400 block bg-white w-full rounded-md border border-gray-300 py-3 pl-2 pr-2 text-sm"
                    />
                  </div>
                </div>
                {/* หมวดหมู่รายการ */}
                <div className="md:col-span-3">
                  <Label className="block text-sm font-medium mb-2">หมวดหมู่รายการ</Label>
                  <Select2
                    value={selectedRepairList}
                    onChange={(value) => setSelectedRepairList(value)}
                    fetchOptions={fetchRepairList}
                    isSearchable={true}
                    placeholder="เลือกหมวดหมู่"
                    required={false}
                    className="!h-11"
                  />
                </div>
                <div className="md:col-span-3">
                  <Label className="block text-sm font-medium mb-2">สถานะ</Label>
                  <div className="relative">
                    <select
                      value={pmstatus}
                      onChange={(e) => setPmstatus(e.target.value)}
                      className="placeholder:italic placeholder:text-slate-400 block bg-white w-full rounded-md border border-gray-300 py-3 pl-2 pr-2 text-sm"
                    >
                      <option value="">ทั้งหมด</option>
                      <option value="1">ยังไม่มีรายการเปลี่ยน</option>
                      <option value="2">ใกล้ถึงกำหนดเปลี่ยน</option>
                      <option value="3">ถึงกำหนดเปลี่ยน</option>
                    </select>
                  </div>
                </div>

                {/* ปุ่มค้นหา - ลดขนาดลง */}
                {/* <div className="md:col-span-2 flex items-end">
                  <Button
                    variant="outline"
                    size="sm"
                    className="primary-root text-white w-full h-[45px]"
                    onClick={() => setRefetchTrigger((prev) => prev + 1)}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="size-5 mr-1"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                      />
                    </svg>
                    ค้นหา
                  </Button>
                </div> */}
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
          </div>
          {/* statusCount */}
          {statusCount.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2 justify-end">
              {statusCount.map((status) => {
                const config = getStatusConfig(status.pm_status);
                return (
                  <div
                    key={status.pm_status}
                    className={`${config.bgColor} ${config.borderColor} border-2 rounded-lg px-3 py-2 shadow-md hover:shadow-lg transition-all duration-300 flex items-center gap-2 cursor-pointer group`}
                  >
                    <div
                      className={`${config.textColor} text-xl font-bold group-hover:scale-110 transition-transform duration-300`}
                    >
                      {config.icon}
                    </div>
                    <div className={`${config.textColor} text-xs font-medium`}>
                      {status.pm_status_name}
                    </div>
                    <div className={`${config.textColor} text-lg font-bold`}>{status.count}</div>
                    <div className={`${config.textColor} text-xs opacity-70`}>รายการ</div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6">
            {/* ตารางรายการ */}
            <div className="card">
              <div className="card-body text-sm">
                <DataTable
                  key={refetchTrigger}
                  className="w-full text-sm"
                  id="user-groups-table"
                  columns={columns}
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
        </div>
      </div>
    </>
  );
}
