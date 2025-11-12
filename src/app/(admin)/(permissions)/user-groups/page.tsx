"use client";
import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Swal, { SweetAlertResult } from "sweetalert2";
import { useAuth } from "@/context/auth/AuthContext";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import TableActions from "@/components/ui/table/TableActions";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import callApi, { API_BASE_URL } from "@/services/api";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { usePermissions } from "@/context/PermissionContext";
export interface ResponseUserGroup {
  data: UserGroup[];
  total: number;
  perPage: number;
  page: string;
}

export interface UserGroup {
  id: number;
  running_no: number;
  group_id: string;
  group_name: string;
  groups_desc: any;
  is_status: number;
  is_delete: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  delete_date: any;
  delete_by: any;
  company_id: string;
  is_admin: any;
  user_prefix_name: any;
  user_firstName_th: any;
  user_lastName_th: any;
  action_name: string;
}

export default function UserGroupPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const { user } = useAuth();
  const [userGroupData, setUserGroupData] = useState<UserGroup[]>([]);
  const [search, setSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  // Use original data with numeric IDs for display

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
      if (!user?.company_id) return;
      setLoading(true);
      try {
        const query = new URLSearchParams({
          page: page.toString(),
          perPage: pageSize.toString(),
          order: sortColumn || "running_no",
          sort: sortDirection,
          search: search,
          company_id: !user.is_admin ? user.company_id : "",
          is_status: statusFilter || "", // include filter
        });
        const response = await callApi<ResponseUserGroup>(
          `${API_BASE_URL}/v1/user_group/list?${query.toString()}`
        );
        const enrichedData = response.data.map((devicetype, index) => ({
          ...devicetype,
          id: (page - 1) * pageSize + index + 1,
        }));
        setUserGroupData(enrichedData);
        setTotalCount(response.total);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching user groups:", err);
        Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถโหลดข้อมูลได้", "error");
      } finally {
        setLoading(false);
      }
    },
    [user, refetchTrigger]
  );

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบกลุ่มผู้ใช้นี้ใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "ใช่, ลบเลย!",
      cancelButtonText: "ยกเลิก",
    }).then(async (result: SweetAlertResult) => {
      if (result.isConfirmed) {
        // Delete logic here
        setLoading(true);
        const responseDeleteData = await callApi(
          `${API_BASE_URL}/v1/user_group/delete/${id}`,
          "DELETE"
        );
        if (responseDeleteData) {
          setLoading(false);
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
          Swal.fire({
            title: "ลบแล้ว!",
            text: `กลุ่มผู้ใช้ถูกลบเรียบร้อยแล้ว`,
            icon: "success",
            showConfirmButton: false,
            timer: 1500,
            timerProgressBar: true,
          });
        }
      }
    });
  };

  const handleResetForm = () => {
    setSearch(""); // รีเซตช่องค้นหา
    setStatusFilter(""); // รีเซตฟิลเตอร์สถานะ
    setPage(1); // รีเซตหน้าแรก
    // หากมี pageSize หรืออื่น ๆ ที่ต้องรีเซตก็ใส่ด้วย

    // เรียก fetchData ใหม่ โดยใช้ค่าพื้นฐาน
    fetchData({
      page: 1,
      pageSize,
      sortColumn: null,
      sortDirection: "asc",
    });
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="กลุ่มผู้เข้าใช้งาน"
        pageName={["จัดการผู้ใช้งาน", "กลุ่มผู้เข้าใช้งาน"]}
        paths={["/user-groups"]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* Search and Filter */}
        <form
          onSubmit={(e) => {
            e.preventDefault(); // ป้องกันการ reload หน้า
            setRefetchTrigger((prev) => prev + 1);
          }}
        >
          <div className="flex justify-evenly space-y-6 gap-4 px-6 py-2 border bg-gray-50 border-gray-100 rounded-lg dark:bg-gray-800">
            <div className="relative w-6/12">
              <Label>ค้นหา</Label>
              <Input
                placeholder="ชื่อกลุ่ม"
                type="text"
                defaultValue={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-4/12">
              <Label>สถานะ</Label>
              <select
                id="seach_status"
                name="seach_status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
              >
                <option value="">ทั้งหมด</option>
                <option value="0">ใช้งาน</option>
                <option value="1">ปิด</option>
              </select>
            </div>
            <div className="w-2/12">
              <Button
                size="sm"
                className="w-full mt-6 primary-root"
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
            </div>
            <div className="w-1/12">
              <Button
                size="sm"
                className="w-full mt-6 bg-orange-500 text-white hover:bg-orange-600"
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
                    strokeWidth={1.5}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
                <span className="text-sm whitespace-nowrap">ล้างค่า</span>
              </Button>
            </div>
          </div>
        </form>
        {/* Search and Filter */}

        <div className="flex justify-end">
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              onClick={() => router.push("/user-groups/form/new")}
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

        <div className="mt-3">
          <DataTable
            className="w-full text-sm"
            id="user-groups-table"
            columns={[
              {
                id: "id",
                label: "ลำดับ",
                align: "center",
                sortable: true,
                sortField: "running_no",
              },
              {
                id: "group_name",
                label: "ชื่อกลุ่ม",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "group_name",
              },
              {
                id: "company_name",
                label: "บริษัท",
                align: "left",
                nowrap: true,
                sortable: true,
                sortField: "company_name",
              },
              {
                id: "permissions",
                label: "กำหนดสิทธิ์การใช้งาน",
                align: "center",
                sortable: false,
                renderCell: (_, row) => (
                  <TableActions
                    id={row.group_id} // Encrypt the ID for security in URLs
                    permissionsHref={
                      user?.is_admin === 1 || row.is_admin === 0
                        ? "/user-groups/settings"
                        : undefined
                    }
                  />
                ),
              },
              {
                id: "is_status",
                label: "สถานะ",
                align: "center",
                sortable: true,
                sortField: "is_status",
                renderCell: (value: string | number) => (
                  <StatusBadge status={value.toString()} />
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
                renderCell: (_, row) => (
                  <TableActions
                    id={row.group_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? "/user-groups/form" : undefined}
                    onDelete={
                      delete_p ? () => handleDelete(row.group_id) : undefined
                    }
                  />
                ),
              },
            ]}
            data={userGroupData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id"
            defaultSortDirection="desc"
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>
    </div>
  );
}
