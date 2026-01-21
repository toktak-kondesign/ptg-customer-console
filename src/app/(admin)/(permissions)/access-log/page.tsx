'use client';
import React, { useState, useEffect, useCallback, ChangeEvent } from 'react';
import PageBreadCrumb from '@/components/common/PageBreadCrumb';
import DataTable, { RowData } from '@/components/ui/table/DataTableApi';
import callApi, { API_BASE_URL } from '@/services/api';
import DatepickerSearch from '@/components/form/DatepickerSearch';
import dayjs from 'dayjs';
import Input from '@/components/form/input/InputField';
import { usePermissions } from '@/context/PermissionContext';
import Button from '@/components/ui/button/Button';
export interface ResponseAccessLog {
  data: AccessLog[];
  total: number;
  perPage: number;
  page: string;
}
interface AccessLog {
  id: number;
  log_id: number;
  system_id: number;
  module_id: number;
  actions: string;
  company_id: string;
  user_id: string;
  message: string;
  create_date: string;
  ip_address: string;
  system_name: string;
  module_name: string;
  company_name: string;
}

interface Search {
  keywords: string;
  system_id: string;
  module_id: string;
  company_id: string;
  user_name: string;
  start_date: string;
  end_date: string;
}

interface Option {
  text: string;
  id: string;
}

export interface module {
  text: string;
  id: number;
  is_dropdown: number;
  parant?: Parant[];
}

export interface Parant {
  text: string;
  id: number;
}

export default function UserAccessLogPage() {
  const { read_p, add_p, update_p, delete_p, error } = usePermissions();
  // States for date values
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const [loading, setLoading] = useState(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [accesslogData, setAccesslogData] = useState<AccessLog[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [systemData, setSystemData] = useState<Option[]>();
  const [moduleData, setModuleData] = useState<module[]>();
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10 });
  const [search, setSearch] = useState<Search>({
    keywords: '',
    system_id: '',
    module_id: '',
    company_id: '',
    user_name: '',
    start_date: dayjs().format('YYYY-MM-DD'),
    end_date: dayjs().format('YYYY-MM-DD'),
  });

  // Load data if in edit mode
  useEffect(() => {
    const fetchSearchData = async () => {
      try {
        const responseSystemData = await callApi<Option[]>(
          `${API_BASE_URL}/v1/select/system`,
          'POST',
        );
        setSystemData(responseSystemData);
      } catch (error) {
        console.error('Error loading user data:', error);
      }
    };

    fetchSearchData();
  }, []);

  const fetchPartData = async (id: string) => {
    const responsePart = await callApi<Option>(`${API_BASE_URL}/v1/select/system_module`, 'POST', {
      system_id: id,
    });

    if (Array.isArray(responsePart)) {
      setModuleData(responsePart); // ✅ if already Option[]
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
        order: sortColumn || 'create_date',
        sort: sortDirection,
        search: search.keywords,
        system_id: search.system_id,
        module_id: search.module_id,
        company_id: search.company_id,
        user_name: search.user_name,
        start_date: search.start_date,
        end_date: search.end_date,
      });

      const response = await callApi<ResponseAccessLog>(
        `${API_BASE_URL}/v1/accesslog/list?${query.toString()}`,
      );
      const enrichedData = response.data.map((company, index) => ({
        ...company,
        id: (page - 1) * pageSize + index + 1,
      }));
      setAccesslogData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger],
  );

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setSearch((prevData) => ({
      ...prevData,
      [name]: type === 'radio' ? parseInt(value) : type === 'checkbox' ? (checked ? 1 : 0) : value,
    }));
  };

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'system_id') {
      fetchPartData(value);
    }

    setSearch((prevParams) => ({
      ...prevParams,
      [name]: value,
    }));
  };

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format('YYYY-MM-DD');
  };

  const handleResetForm = () => {
    const today = dayjs().format('YYYY-MM-DD');

    setSearch({
      keywords: '',
      system_id: '',
      module_id: '',
      company_id: '',
      user_name: '',
      start_date: today,
      end_date: today,
    });

    setRefetchTrigger((prev) => prev + 1);
  };

  // Add: helpers for clearer option hierarchy (no reliance on optgroup styling)
  const INDENT = '\u00A0\u00A0\u00A0\u00A0'; // 4 NBSP
  const groupLabel = (text: string) => `หมวดเมนู: ${text}`;
  const parentLabel = (text: string) => `${INDENT}↳ ${text}`;
  const singleLabel = (text: string) => `• ${text}`;

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ประวัติการเข้าใช้งาน"
        pageName={['จัดการผู้ใช้งาน', 'ประวัติการเข้าใช้งาน']}
        paths={['', '/access-log']}
      />

      <div className="mt-3 bg-white p-8 rounded-md shadow-md text-sm dark:bg-gray-800 dark:text-white/90">
        <div className="bg-gray-50 border border-gray-100 rounded-md p-8 shadow-sm dark:bg-gray-700 dark:border-gray-600">
          <form
            onSubmit={(e) => {
              e.preventDefault(); // กัน reload หน้า
              setRefetchTrigger((prev) => prev + 1); // ทำงานเหมือนปุ่มค้นหา
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputSearch"
                >
                  หัวข้อ
                </label>
                <select
                  id="keywords"
                  name="keywords"
                  className="w-full p-2 border rounded-md"
                  value={search.keywords}
                  onChange={handleSelectInputChange}
                >
                  <option value="">ทั้งหมด</option>
                  <option value="login">Login</option>
                  <option value="insert">เพิ่ม</option>
                  <option value="update">แก้ไข</option>
                  <option value="delete">ลบ</option>
                </select>
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputSystem"
                >
                  ระบบงาน
                </label>
                <select
                  id="system_id"
                  name="system_id"
                  className="w-full p-2 border rounded-md"
                  value={search.system_id}
                  onChange={handleSelectInputChange}
                >
                  <option value="">ทั้งหมด</option>
                  {systemData &&
                    systemData.map((system: Option, index: number) => (
                      <option key={index} value={system.id}>
                        {system.text}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputMenu"
                >
                  เมนูการใช้งาน
                </label>
                <select
                  className="w-full p-2 border rounded-md"
                  id="module_id"
                  name="module_id"
                  value={search.module_id}
                  onChange={handleSelectInputChange}
                >
                  <option value="">ทั้งหมด</option>
                  {moduleData &&
                    moduleData.map((module: module) => (
                      <React.Fragment key={module.id}>
                        {module.is_dropdown === 1 ? (
                          <optgroup label={groupLabel(module.text)}>
                            {module.parant?.length ? (
                              module.parant.map((parant: Parant) => (
                                <option key={parant.id} value={String(parant.id)}>
                                  {parentLabel(parant.text)}
                                </option>
                              ))
                            ) : (
                              <option disabled value="">
                                {INDENT}(ไม่มีเมนูย่อย)
                              </option>
                            )}
                          </optgroup>
                        ) : (
                          <option value={String(module.id)}>{singleLabel(module.text)}</option>
                        )}
                      </React.Fragment>
                    ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <DatepickerSearch
                label="วันที่เริ่มต้น"
                defaultDate={search.start_date}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    start_date: date,
                  }));
                }}
              />
              <DatepickerSearch
                label="ถึงวันที่"
                defaultDate={search.end_date}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    end_date: date,
                  }));
                }}
              />
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputUsername"
                >
                  ชื่อผู้เข้าใช้งาน
                </label>
                <Input
                  type="text"
                  placeholder="ชื่อผู้เข้าใช้งาน"
                  className="w-full p-2 border rounded-md"
                  id="user_name"
                  name="user_name"
                  defaultValue={search.user_name}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button
                size="sm"
                className="mr-2 primary-root"
                type="submit"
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
                className="bg-orange-500 text-white hover:bg-orange-600"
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
          </form>
        </div>

        <div className="mt-6">
          <DataTable
            key={refetchTrigger}
            className="text-sm"
            id="access-log-table"
            columns={[
              { id: 'id', label: 'ลำดับ', align: 'center', sortable: true },
              {
                id: 'create_date',
                label: 'วันที่เข้าใช้งาน',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (_: unknown, row: RowData) => (
                  <p>{row.create_date && `${row.create_date} น.`}</p>
                ),
              },
              {
                id: 'action_name',
                label: 'ชื่อผู้เข้าใช้งานระบบ',
                align: 'left',
                nowrap: true,
                sortable: true,
                sortField: 'user_id',
              },
              {
                id: 'actions',
                label: 'หัวข้อ',
                align: 'center',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => {
                  switch (row.actions) {
                    case 'login':
                      return 'Login';
                    case 'insert':
                      return 'เพิ่ม';
                    case 'update':
                      return 'แก้ไข';
                    case 'delete':
                      return 'ลบ';
                    default:
                      return '-'; // Or some default rendering
                  }
                },
              },
              {
                id: 'system_name',
                label: 'ระบบงาน',
                align: 'left',
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <>
                    {row.actions !== 'login' ? (
                      <div>
                        <span>ระบบ : {row.system_name}</span>
                        <br />
                        <span>เมนู : {row.module_name}</span>
                      </div>
                    ) : (
                      <span>Login</span>
                    )}
                  </>
                ),
              },
              {
                id: 'ip_address',
                label: 'IP Address',
                align: 'left',
                nowrap: true,
                sortable: true,
              },
              {
                id: 'tools',
                label: 'รายละเอียด',
                align: 'center',
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => (
                  <a
                    href={`/access-log/${row.log_id}`}
                    className="px-2 py-1  rounded-md hover:bg-green-700 hover:text-white transition-colors inline-flex items-center justify-center"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  </a>
                ),
              },
            ]}
            data={accesslogData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="create_date" // เรียงลำดับเริ่มต้นด้วยคอลัมน์ที่มี id เป็น "name"
            defaultSortDirection="desc" // เรียงลำดับแบบ descending
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
