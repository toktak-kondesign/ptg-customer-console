"use client";
import React, { useState, useCallback, useEffect, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import type { SweetAlertResult } from "sweetalert2";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import TableActions from "@/components/ui/table/TableActions";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import { encryptId, decryptId } from "@/utils/idEncryption";
import callApi, { API_BASE_URL } from "@/services/api";
import { usePermissions } from "@/context/PermissionContext";
import Select2 from "@/components/ui/select/Select2Api";
export interface DeviceList {
  id: number;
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
  "StatusID-text": string;
}

interface Search {
  search: string;
  equipType_code: string;
}

interface DeviceType {
  text: string;
  code: string;
}

interface SelectOption {
  value: string;
  label: string;
}

interface DeviceTypeApiResponseItem {
  id: string;
  text: string;
}

export default function DeviceListPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [deviceListData, setDeviceListData] = useState<DeviceList[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState<Search>({
    search: "",
    equipType_code: "",
  });
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [deviceType, setDeviceType] = useState<DeviceType[]>([]);

  const fetchDeviceTypeData = async (
    query: string
  ): Promise<SelectOption[]> => {
    try {
      const res = await callApi<DeviceTypeApiResponseItem[]>(
        `${API_BASE_URL}/v1/select/equipType`,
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
        console.error("Device Type data not found (404).");
      } else {
        console.error("Failed to fetch DeviceType:", error);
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
        order: sortColumn || "running_no",
        sort: sortDirection,
        StatusID: statusFilter,
        ...search,
      });
      try {
        const response = await callApi<{
          data: DeviceList[];
          total: number;
        }>(`${API_BASE_URL}/v1/devicelist/list?${query.toString()}`);

        const enrichedData = response.data.map(
          (deviceList: DeviceList, index: number) => ({
            ...deviceList,
            id: (page - 1) * pageSize + index + 1,
          })
        );

        setDeviceListData(enrichedData);
        setTotalCount(response.total);
      } catch (error) {
        Swal.fire(
          "เกิดข้อผิดพลาด",
          "ไม่สามารถโหลดข้อมูล Supplier ได้",
          "error"
        );
      } finally {
        setLoading(false);
      }
    },
    [refetchTrigger]
  );

  const handleDelete = (id: number | string) => {
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบรายการอุปกรณ์นี้ใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "ใช่, ลบเลย!",
      cancelButtonText: "ยกเลิก",
    }).then(async (result: SweetAlertResult) => {
      if (result.isConfirmed) {
        setLoading(true);
        try {
          await callApi(`${API_BASE_URL}/v1/devicelist/delete/${id}`, "DELETE");
          setRefetchTrigger((prev) => prev + 1);
          Swal.fire({
            title: "ลบแล้ว!",
            text: `รายการอุปกรณ์ถูกลบเรียบร้อยแล้ว`,
            icon: "success",
            showConfirmButton: false,
            timer: 1500,
          });
        } catch {
          Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถลบรายการอุปกรณ์ ได้", "error");
        } finally {
          setLoading(false);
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
        pageTitle="รายการอุปกรณ์"
        pageName={["ตั้งค่าข้อมูลพื้นฐาน", "ข้อมูลอุปกรณ์", "รายการอุปกรณ์"]}
        paths={["", ""]}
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
                name="search"
                placeholder="ชื่อรถ/เครื่องจักร/อุปกรณ์ หรือ ทะเบียน"
                type="text"
                onChange={handleInputChange}
              />
            </div>
            <div className="w-4/12">
              <Label>ประเภทอุปกรณ์</Label>
              <Select2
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
            <div className="w-4/12">
              <label>สถานะ</label>
              <select
                id="StatusID-text"
                name="StatusID-text"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary"
              >
                <option value="">ทั้งหมด</option>
                <option value="PTG1">สถานะปกติ</option>
                <option value="PTG2">อยู่ระหว่างซ่อมแซม</option>
                <option value="PTG3">ยกเลิกการใช้งาน</option>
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
          </div>
        </form>
        {/* Search and Filter */}

        <div className="flex justify-end">
          <div style={{ marginRight: 5 }}>
            {add_p === 1 && (
              <Button
                size="sm"
                variant="secondary"
                className="mt-6"
                onClick={() => router.push("/device-list/form/new")}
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
                id: "id",
                label: "ลำดับ",
                align: "center",
                sortable: true,
                sortField: "Id",
              },
              {
                id: "EquipID",
                label: "EquioID",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "Description",
                label: "ชื่อรถ/เครื่องจักร/อุปกรณ์",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "carInformation",
                label: "ข้อมูลรถ",
                align: "left",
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
                id: "xVehicleID_c",
                label: "ทะเบียนรถ",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "emp_action_name",
                label: "ผู้รับผิดชอบ",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "StatusID-text",
                label: "สถานะ",
                align: "center",
                sortable: true,
                nowrap: true,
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
                renderCell: (_, row: RowData) => (
                  <TableActions
                    id={row.Equipments_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? "/device-list/form" : undefined}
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
          />
        </div>
      </div>
    </div>
  );
}
