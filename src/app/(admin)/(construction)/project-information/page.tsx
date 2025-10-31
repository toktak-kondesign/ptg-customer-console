"use client";
import * as React from "react";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import type { SweetAlertResult } from "sweetalert2";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import TableActions from "@/components/ui/table/TableActions";
// import StatusBadge from '@/components/ui/badges/StatusBadge';
import { encryptId, decryptId } from "@/utils/idEncryption";
import { usePermissions } from "@/context/PermissionContext";
import callApi, { API_BASE_URL } from "@/services/api";
export interface ResponseProjectInfo {
  data: ProjectInfo[];
  total: number;
  perPage: number;
  page: string;
}

export interface ProjectInfo {
  id: number;
  running_no: number;
  project_id: string;
  project_code: string;
  ref_project_name: string;
  project_name: string;
  address: string;
  create_date: string;
  user_prefix_name: string;
  action_name: string;
  parentprojectName?: string; // เผื่อ API ส่งมา หรือไม่มีค่ายังไม่ error
}
type Search = {
  searchCode: string;
  searchName: string;
};

// แถวจริงที่ส่งเข้า DataTable (ต้องมี id สำหรับลำดับแถว)
type TableRow = ProjectInfo & { id: number };

export default function ProjectInformationPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [projectInfoData, setProjectInfoData] = useState<ProjectInfo[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [searchCode, setSearchCode] = useState("");
  const [searchName, setSearchName] = useState("");
  const [resetKey, setResetKey] = useState(0);
  // State for search filters
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter] = useState<string>("");
  const [search, setSearch] = useState<Search>({
    searchCode: "",
    searchName: "",
  });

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
        project_code: searchCode,
        project_name: searchName,
      });

      const response = await callApi<ResponseProjectInfo>(
        `${API_BASE_URL}/v1/project-information/list?${query.toString()}`
      );
      console.log(response);
      const enrichedData = response.data.map((projectinfo, index) => ({
        ...projectinfo,
        id: (page - 1) * pageSize + index + 1,
      }));
      setProjectInfoData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  // Handler for deleting user groups
  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบโครงการนี้ใช่หรือไม่?",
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
          `${API_BASE_URL}/v1/project-information/delete/${id}`,
          "DELETE"
        );
        if (responseDeleteData) {
          setLoading(false);
          Swal.fire("ลบแล้ว!", "ข้อมูลโครงการถูกลบเรียบร้อยแล้ว", "success");
          setRefetchTrigger((prev) => prev + 1); // Triggers re-fetch
        }
      }
    });
  };

  const handleResetForm = () => {
    setSearchCode("");
    setSearchName("");
    setSearch({ searchCode: "", searchName: "" });
    setResetKey((prev) => prev + 1);
    setRefetchTrigger((prev) => prev + 1);
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ข้อมูลโครงการ"
        pageName={["งานซ่อมอาคารและก่อสร้าง", "ข้อมูลโครงการ"]}
        paths={["", ""]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* Search and Filter */}
        <form
          onSubmit={(e) => {
            e.preventDefault(); // ป้องกันการ reload หน้า
            setRefetchTrigger((prev) => prev + 1); // ทำงานค้นหา
          }}
        >
          <div className="flex justify-evenly space-y-6 gap-4 px-6 py-2 border bg-gray-50 border-gray-100 rounded-lg dark:bg-gray-800">
            <div className="relative w-6/12">
              <Label>เลขที่โครงการ</Label>
              <Input
                placeholder=""
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
              />
            </div>
            <div className="relative w-6/12">
              <Label>ชื่อโครงการ</Label>
              <Input
                placeholder=""
                type="text"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
              />
            </div>
            <div className="w-2/12">
              <Button
                size="sm"
                type="submit" // ★ เปลี่ยนเป็น submit
                className="w-full mt-6 primary-root"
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
            <div className="w-auto">
              <Button
                size="sm"
                type="button"
                className="mt-6  w-full bg-orange-500 text-white hover:bg-orange-600"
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
        </form>
        {/* Search and Filter */}

        <div className="flex justify-end">
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              onClick={() => router.push("/project-information/form/new")}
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
          <div className="mt-3">
            <DataTable
              key={refetchTrigger}
              defaultSortColumn="create_date" // ★ ใช้วันที่บันทึกเป็นหลัก
              defaultSortDirection="desc" // ★ จากใหม่ไปเก่า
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
                  id: "project_code",
                  label: "รหัสโครงการ",
                  align: "left",
                  nowrap: true,
                  sortable: true,
                },
                {
                  id: "project_name",
                  label: "ชื่อโครงการ",
                  align: "left",
                  nowrap: true,
                  sortable: true,
                },
                {
                  id: "ref_project_name",
                  label: "โครงการหลัก",
                  align: "left",
                  nowrap: true,
                  sortable: true,
                },
                {
                  id: "address",
                  label: "ที่ตั้งโครงการ",
                  align: "left",
                  nowrap: true,
                  sortable: true,
                },
                {
                  id: "action_name",
                  label: "ผู้บันทึก",
                  align: "left",
                  nowrap: true,
                  sortable: true,
                },
                {
                  id: "create_date",
                  label: "วันที่บันทึก",
                  align: "left",
                  nowrap: true,
                  sortable: true,
                },
                {
                  id: "actions",
                  label: "ดำเนินการ",
                  align: "center",
                  nowrap: true,
                  sortable: false,
                  renderCell: (_val, row) => (
                    <TableActions
                      // ★ ตอนนี้ row ถูก type เป็น TableRow แล้ว ไม่ใช่ ReactNode
                      id={row.project_id}
                      editHref={
                        update_p ? "/project-information/form" : undefined
                      }
                      onDelete={delete_p ? (id) => handleDelete(id) : undefined}
                    />
                  ),
                },
              ]}
              data={projectInfoData}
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
  );
}
