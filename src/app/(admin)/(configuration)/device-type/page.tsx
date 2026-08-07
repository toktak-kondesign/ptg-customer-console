"use client";

import React, { useState, useCallback, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Swal, { SweetAlertResult } from "sweetalert2";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import TableActions from "@/components/ui/table/TableActions";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import callApi, { API_BASE_URL } from "@/services/api";
import Input from "@/components/form/input/InputField";
import { usePermissions } from "@/context/PermissionContext";
import Select2 from "@/components/ui/select/Select2Api";
import Label from "@/components/form/Label";
export interface ResponseDeviceType {
  data: DeviceType[];
  total: number;
  perPage: number;
  page: string;
}

interface Search {
  search: string;
  repair_type: string;
}

interface SelectOption {
  value: string;
  label: string;
}

interface RepairTypeApiResponseItem {
  id: string;
  code: string;
  text: string;
}

export interface DeviceType {
  id: number;
  running_no: number;
  count_equipments: number;
  equipType_id: string;
  equipType_code: string;
  equipType_name: string;
  type_name: string;
  status: number;
  StatusID: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  company_id: string;
  repair_type: string;
  user_prefix_name: any;
  user_firstName_th: any;
  user_lastName_th: any;
  action_name: string;
}

export default function DeviceTypePage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [deviceTypeData, setDeviceTypeData] = useState<DeviceType[]>([]);
  const [search, setSearch] = useState<Search>({
    search: "",
    repair_type: "",
  });
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [resetPageOnMount, setResetPageOnMount] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("");
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  // Fetch deviceType data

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
        order: sortColumn || "running_no",
        sort: sortDirection,
        StatusID: statusFilter,
        ...search,
      });

      const response = await callApi<ResponseDeviceType>(
        `${API_BASE_URL}/v1/devicetype/list?${query.toString()}`
      );
      const enrichedData = response.data.map((devicetype, index) => ({
        ...devicetype,
        id: (page - 1) * pageSize + index + 1,
      }));
      setDeviceTypeData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  const fetchRepairTypeData = async (
    query: string
  ): Promise<SelectOption[]> => {
    try {
      const res = await callApi<RepairTypeApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/repair_type`,
        "POST",
        { length: "-1", search: query }
      );

      if (!Array.isArray(res)) {
        console.warn("Unexpected API response format.");
        return [];
      }

      return res.map((item) => ({
        value: item.id,
        label: ` ${item.text}`,
      }));
    } catch (error: any) {
      if (error?.response?.status === 404) {
        console.error("Repair Type data not found (404).");
      } else {
        console.error("Failed to fetch RepairType:", error);
      }
      return [];
    }
  };

  const handleResetForm = () => {
    setSearch({
      search: "",
      repair_type: "",
    });

    refetchData(true);
  };

  const refetchData = (resetPage = false) => {
    setResetPageOnMount(resetPage);
    setRefetchTrigger((prev) => prev + 1);
  };

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบประเภทอุปกรณ์นี้ใช่หรือไม่?",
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
          `${API_BASE_URL}/v1/devicetype/delete/${id}`,
          "DELETE"
        );
        if (responseDeleteData) {
          setLoading(false);
          Swal.fire(
            "ลบแล้ว!",
            "ข้อมูลประเภทอุปกรณ์ถูกลบเรียบร้อยแล้ว",
            "success"
          );
          refetchData();
        }
      }
    });
  };

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setSearch((prev) => ({ ...prev, [name]: value }));
  };
  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ประเภทอุปกรณ์"
        pageName={["ตั้งค่าข้อมูลพื้นฐาน", "ข้อมูลอุปกรณ์", "ประเภทอุปกรณ์"]}
        paths={["", ""]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {/* Search and Filter */}
        <form
          onSubmit={(e) => {
            e.preventDefault(); // ป้องกันการ reload หน้า
            refetchData(true);
          }}
        >
          <div className="flex justify-evenly space-y-6 gap-4 px-6 py-2 border bg-gray-50 border-gray-100 rounded-lg dark:bg-gray-800">
            <div className="relative w-6/12">
              <label>ค้นหา</label>
              <Input
                placeholder="ระบุประเภทอุปกรณ์"
                type="text"
                name="search"
                value={search.search}
                onChange={handleInputChange}
                className="!h-auto !py-2"
              />
            </div>
            <div className="w-4/12">
              <Label>ประเภทงานซ่อม</Label>
              <Select2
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
            <div className="w-2/12 text-sm">
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                สถานะ
              </label>
              <select
                id="StatusID"
                name="StatusID"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-stroke bg-transparent py-2 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
              >
                <option value="">ทั้งหมด</option>
                <option value="0">ใช้งาน</option>
                <option value="1">ปิด</option>
              </select>
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <Button
                size="sm"
                className="primary-root flex items-center gap-1"
                onClick={() => refetchData(true)}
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
                className="bg-orange-500 text-white hover:bg-orange-600 flex items-center gap-1"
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
              onClick={() => router.push("/device-type/form/new")}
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
            key={refetchTrigger}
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
                id: "equipType_code",
                label: "รหัสประเภทอุปกรณ์",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "equipType_name",
                label: "ชื่อประเภทอุปกรณ์",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "type_name",
                label: "ประเภทงานซ่อม",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "count_equipments",
                label: "จำนวนอุปกรณ์",
                align: "right",
                nowrap: true,
                sortable: true,
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center",
                sortable: true,
                renderCell: (value: string | number) => (
                  <StatusBadge status={value.toString()} />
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
                    id={row.equipType_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? "/device-type/form" : undefined}
                    onDelete={delete_p ? (id) => handleDelete(id) : undefined}
                  />
                ),
              },
            ]}
            data={deviceTypeData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            pageSizeOptions={[10, 25, 50, 100]}
            defaultSortColumn="id"
            defaultSortDirection="desc"
            stateSave={true}
            stateDuration={0}
            resetPageOnMount={resetPageOnMount}
          />
        </div>
      </div>
    </div>
  );
}
