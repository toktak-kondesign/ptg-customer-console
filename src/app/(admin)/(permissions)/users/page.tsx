"use client";
import React, { useState, useCallback, ChangeEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import Swal, { SweetAlertResult } from "sweetalert2";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import TableActions from "@/components/ui/table/TableActions";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import callApi, { API_BASE_URL } from "@/services/api";
import DatepickerSearch from "@/components/form/DatepickerSearch";
import { usePermissions } from "@/context/PermissionContext";
import Label from "@/components/form/Label";
import { useAuth } from "@/context/auth/AuthContext";
import Select2 from "@/components/ui/select/Select2Api";

export interface ResponseUsers {
  data: Users[];
  total: number;
  perPage: number;
  page: string;
}

interface SelectOption {
  value: string;
  label: string;
}

interface CompanyApiResponseItem {
  id: string;
  text: string;
}
export interface Users {
  id: number;
  running_no: number;
  user_id: string;
  prefix_id: string;
  prefix_name: string;
  firstName_th: string;
  lastName_th: string;
  firstName_en: string;
  lastName_en: string;
  fullName_th: string;
  fullName_en: string;
  company_id: string;
  company_code: string;
  company_name: string;
  is_mainCompany: number;
  department_id: string | null;
  department_name: string | null;
  subdepartment_id: string | null;
  subdepartment_name: string | null;
  positions: string | null;
  phone: string | null;
  email: string;
  password: string;
  username: string | null;
  group_id: string;
  group_name: string;
  hascode: string | null;
  status: number;
  last_visit_date: string;
  create_date: string | null;
  create_by: string | null;
  createByfullName: string | null;
  update_date: string | null;
  update_by: string | null;
  electronic_signature: string | null;
  action_name: string | null;
  positionCode: string | null;
}
interface Search {
  search: string;
  group_id: string;
  part_id: string;
  department_id: string;
  subdepartment_id: string;
  company_id: string;
  last_visit_date: string;
  last_visit_date_end: string;
  status: string;
}
interface Option {
  text: string;
  id: string;
}

export default function UserStaffPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const { user } = useAuth();
  const [usersData, setUsersData] = useState<Users[]>([]);
  const [groupData, setGroupData] = useState<Option[]>([]);
  const [partOptions, setPartOptions] = useState<Option[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<Option[]>([]);
  const [subdepartmentOptions, setSubdepartmentOptions] = useState<Option[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [search, setSearch] = useState<Search>({
    search: "",
    group_id: "",
    part_id: "",
    department_id: "",
    subdepartment_id: "",
    company_id: "",
    last_visit_date: "",
    last_visit_date_end: "",
    status: "",
  });

  const fetchCompaniesData = async (query: string): Promise<SelectOption[]> => {
    try {
      const res = await callApi<CompanyApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/${user?.is_admin || user?.hasSuperAdminAccess ? "company" : "companysByLogin"
        }`,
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
      sortDirection: "asc" | "desc";
    }) => {
      setLoading(true);
      const query = new URLSearchParams({
        page: page.toString(),
        perPage: pageSize.toString(),
        order: sortColumn || "",
        sort: sortDirection,
        ...search,
      });

      const response = await callApi<ResponseUsers>(
        `${API_BASE_URL}/v1/users/list?${query.toString()}`
      );
      const enrichedData = response.data.map((user, index) => ({
        ...user,
        id: (page - 1) * pageSize + index + 1,
      }));
      setUsersData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  const handleDelete = (id: string | number) => {
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบรายชื่อผู้เข้าใช้งานนี้ใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "ใช่, ลบเลย!",
      cancelButtonText: "ยกเลิก",
    }).then(async (result: SweetAlertResult) => {
      if (result.isConfirmed) {
        setLoading(true);
        const responseDeleteData = await callApi(
          `${API_BASE_URL}/v1/users/delete/${id}`,
          "DELETE"
        );

        if (responseDeleteData) {
          setLoading(false);
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
          Swal.fire({
            title: "ลบแล้ว!",
            text: `รายชื่อผู้เข้าใช้งานถูกลบเรียบร้อยแล้ว`,
            icon: "success",
            showConfirmButton: false,
            timer: 1500,
            timerProgressBar: true,
          });
        }
      }
    });
  };

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format("YYYY-MM-DD");
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSearch((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const fetchPartData = async (company_id: string) => {
    if (!company_id) {
      setPartOptions([]); // reset if company is not selected
      return;
    }
    try {
      const responsePart = await callApi<Option>(
        `${API_BASE_URL}/v1/select/partsBycompany/${company_id}`,
        "POST"
      );

      if (Array.isArray(responsePart)) {
        setPartOptions(responsePart); // ✅ if already Option[]
      }
    } catch (error: any) {
      console.error(
        "Error loading subdepartment data :::: ",
        error.response.data
      );
    }
  };

  const fetchDepartmentData = async (part_id: string) => {
    if (!part_id) {
      setDepartmentOptions([]); // reset if company is not selected
      return;
    }
    try {
      const responseDepartment = await callApi<Option>(
        `${API_BASE_URL}/v1/select/departmentsBypart/${part_id}`,
        "POST"
      );

      if (Array.isArray(responseDepartment)) {
        setDepartmentOptions(responseDepartment); // ✅ if already Option[]
      }
    } catch (error: any) {
      console.error(
        "Error loading subdepartment data :::: ",
        error.response.data
      );
      if (error.response.data.status === 404) {
        setSearch((prevData) => ({
          ...prevData,
          department_id: "",
        }));
      }
    }
  };

  const fetchSubdepartmentData = async (department_id: string) => {
    if (!department_id) {
      setSubdepartmentOptions([]); // reset if company is not selected
      return;
    }
    try {
      const responseSubdepartment = await callApi<Option>(
        `${API_BASE_URL}/v1/select/subdepartmentsBydepartment/${department_id}`,
        "POST"
      );
      if (Array.isArray(responseSubdepartment)) {
        setSubdepartmentOptions(responseSubdepartment);
      }
    } catch (error: any) {
      console.error(
        "Error loading subdepartment data :::: ",
        error.response.data
      );
      if (error.response.data.status === 404) {
        setSearch((prevData) => ({
          ...prevData,
          subdepartment_id: "",
        }));
      }
    }
  };

  const handleSelectInputChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === "company_id") {
      fetchPartData(value);
      setSearch((prevParams) => ({
        ...prevParams,
        part_id: "",
      }));
    }

    if (name === "part_id") {
      fetchDepartmentData(value);
      setSearch((prevParams) => ({
        ...prevParams,
        department_id: "",
      }));
    }

    if (name === "department_id") {
      fetchSubdepartmentData(value);
      setSearch((prevParams) => ({
        ...prevParams,
        subdepartment_id: "",
      }));
    }

    setSearch((prevParams) => ({
      ...prevParams,
      [name]: value,
    }));
  };

  const handleResetForm = () => {
    setSearch({
      search: "",
      group_id: "",
      part_id: "",
      department_id: "",
      subdepartment_id: "",
      company_id: "",
      last_visit_date: "",
      last_visit_date_end: "",
      status: "",
    });
    setGroupData([]);
    setPartOptions([]);
    setDepartmentOptions([]);
    setSubdepartmentOptions([]);
    setRefetchTrigger((prev) => prev + 1);
  };

  const fetchGroupDataByCompany = async (company_id: string) => {
    console.log("group", company_id);
    if (!company_id) {
      setGroupData([]); // reset if company is not selected
      return;
    }
    try {
      const responseGroup = await callApi<Option[]>(
        `${API_BASE_URL}/v1/select/groupsByCompany`,
        "POST",
        {
          search: "",
          company_id: company_id,
        }
      );

      console.log("responseGroup", responseGroup);
      setGroupData(responseGroup ?? []);
    } catch (error: any) {
      console.error("Error fetching group data:", error);

      if (error?.response?.status === 404) {
        setGroupData([]); // reset on 404
      }

      // Optionally handle or rethrow
    }
  };

  return (
    <div className="p-2">
      <PageBreadCrumb
        pageTitle="รายชื่อผู้เข้าใช้งาน"
        pageName={["จัดการผู้ใช้งาน", "รายชื่อผู้เข้าใช้งาน"]}
        paths={["", "/user-groups"]}
      />

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault(); // กัน reload หน้า
              setRefetchTrigger((prev) => prev + 1); // ทำงานเหมือนปุ่มค้นหา
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputName"
                >
                  ค้นหา
                </label>
                <input
                  id="search"
                  name="search"
                  className="w-full p-2 border rounded-md bg-white"
                  value={search.search}
                  placeholder="รหัสพนักงาน หรือ ชื่อ-นามสกุล"
                  onChange={handleInputChange}
                />
              </div>
              <DatepickerSearch
                label="วันที่เข้าใช้งาน"
                key={search.last_visit_date || "start"}
                defaultDate={search.last_visit_date}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    last_visit_date: date,
                  }));
                }}
              />
              <DatepickerSearch
                label="ถึงวันที่"
                key={search.last_visit_date_end || "end"}
                defaultDate={search.last_visit_date_end}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    last_visit_date_end: date,
                  }));
                }}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              <div>
                <Label>สถานะ</Label>
                <select
                  id="status"
                  name="status"
                  value={search.status}
                  onChange={handleSelectInputChange}
                  className="w-full bg-white rounded-lg border border-stroke bg-transparent py-2 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
                >
                  <option value="">ทั้งหมด</option>
                  <option value="0">ใช้งาน</option>
                  <option value="1">ปิด</option>
                </select>
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputStatus"
                >
                  บริษัท
                </label>
                <Select2
                  value={search.company_id}
                  onChange={(value) => {
                    setSearch((prevData) => ({
                      ...prevData,
                      company_id: value,
                      part_id: "",
                    }));
                    fetchPartData(value);
                    fetchGroupDataByCompany(value);
                  }}
                  className="w-full p-2"
                  fetchOptions={fetchCompaniesData}
                  isSearchable={true}
                  placeholder="เลือกบริษัท"
                />
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputType"
                >
                  กลุ่มผู้ใช้งานระบบ
                </label>
                <select
                  id="group_id"
                  name="group_id"
                  value={search.group_id}
                  onChange={handleSelectInputChange}
                  className="w-full p-2 border rounded-md bg-white"
                >
                  <option value="">ทั้งหมด</option>
                  {groupData &&
                    groupData.map((group: Option) => {
                      return (
                        <option key={group.id} value={group.id}>
                          {group.text}
                        </option>
                      );
                    })}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputStatus"
                >
                  ฝ่าย
                </label>
                <select
                  className="w-full p-2 border rounded-md bg-white"
                  name="part_id"
                  value={search.part_id}
                  onChange={handleSelectInputChange}
                >
                  <option value="">ทั้งหมด</option>
                  {partOptions &&
                    partOptions.map((part: Option, index: number) => (
                      <option key={index} value={part.id}>
                        {part.text}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputName"
                >
                  แผนก
                </label>
                <select
                  className="w-full p-2 border rounded-md bg-white"
                  name="department_id"
                  value={search.department_id}
                  onChange={handleSelectInputChange}
                >
                  <option value="">ทั้งหมด</option>
                  {departmentOptions &&
                    departmentOptions.map(
                      (department: Option, index: number) => (
                        <option key={index} value={department.id}>
                          {department.text}
                        </option>
                      )
                    )}
                </select>
              </div>
              <div>
                <label
                  className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400"
                  htmlFor="inputName"
                >
                  หน่วยงาน
                </label>
                <select
                  className="w-full p-2 border rounded-md bg-white"
                  name="subdepartment_id"
                  value={search.subdepartment_id}
                  onChange={handleSelectInputChange}
                >
                  <option value="">ทั้งหมด</option>
                  {subdepartmentOptions &&
                    subdepartmentOptions.map(
                      (subdepartment: Option, index: number) => (
                        <option key={index} value={subdepartment.id}>
                          {subdepartment.text}
                        </option>
                      )
                    )}
                </select>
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
                className=" bg-orange-500 text-white hover:bg-orange-600"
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

        <div className="mt-3">
          <div className="flex justify-end mb-3">
            {add_p === 1 && (
              <Button
                size="sm"
                variant="secondary"
                className="mt-4"
                onClick={() => router.push("/users/form/new")}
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
                เพิ่มข้อมูล
              </Button>
            )}
          </div>
          <DataTable
            key={refetchTrigger}
            className="text-sm"
            id="users-table"
            columns={[
              {
                id: "id",
                label: "ลำดับ",
                align: "center",
                sortable: true,
                sortField: "running_no",
              },
              {
                id: "empCode",
                label: "รหัสพนักงาน",
                align: "center",
                nowrap: true,
                sortable: true,
                sortField: "empCode",
              },
              {
                id: "fullName_th",
                label: "ชื่อ-นามสกุล",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "firstName_th",
                renderCell: (_: unknown, row: RowData) => (
                  <>
                    <p>{row.fullName_th}</p>
                    <p>
                      <small className="text-red-500">
                        {row.positionCode ?? "-"}
                      </small>
                    </p>
                  </>
                ),
              },
              {
                id: "company_name",
                label: "บริษัท",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "company_id",
              },
              {
                id: "part_name",
                label: "ฝ่าย",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "part_id",
              },
              {
                id: "department_name",
                label: "แผนก",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "department_id",
              },
              {
                id: "subdepartment_name",
                label: "หน่วยงาน",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "subdepartment_id",
              },
              {
                id: "email",
                label: "อีเมล",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "email",
              },
              {
                id: "group_name",
                label: "กลุ่มผู้ใช้งานระบบ",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "group_name",
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center" as const,
                sortable: true,
                nowrap: true,
                renderCell: (value: string | number) => (
                  <StatusBadge status={value.toString()} />
                ),
              },
              {
                id: "last_visit_date",
                label: "เข้าใช้งานล่าสุด",
                align: "center",
                nowrap: true,
                sortable: true,
                sortField: "last_visit_date",
                renderCell: (_: unknown, row: RowData) => (
                  <p>{row.last_visit_date && `${row.last_visit_date} น.`}</p>
                ),
              },
              {
                id: "action_name",
                label: "ผู้บันทึกรายการ",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "create_by",
              },
              {
                id: "create_date",
                label: "วันที่ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: true,
                sortField: "create_date",
                renderCell: (_: unknown, row: RowData) => (
                  <p>{row.create_date && `${row.create_date} น.`}</p>
                ),
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: false,
                renderCell: (_: unknown, row: RowData) => (
                  <TableActions
                    id={row.user_id} // Encrypt the ID for security in URLs
                    editHref={
                      update_p && (user?.is_admin === 1 || row.is_admin === 0)
                        ? "/users/form"
                        : undefined
                    }
                    onDelete={
                      delete_p && (user?.is_admin === 1 || row.is_admin === 0)
                        ? () => handleDelete(row.user_id)
                        : undefined
                    }
                  />
                ),
              },
            ]}
            data={usersData}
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
