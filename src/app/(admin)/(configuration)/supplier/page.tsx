// Refactored SupplierPage.tsx
"use client";
import React, { useState, useCallback, useEffect, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import type { SweetAlertResult } from "sweetalert2";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import TableActions from "@/components/ui/table/TableActions";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import callApi, { API_BASE_URL } from "@/services/api";
import { usePermissions } from "@/context/PermissionContext";

interface Province {
  text: string;
  id: number;
  ProvinceCode: string;
}

export interface SupplierCompany {
  id: number;
  running_no: number;
  supplier_id: string;
  supplier_code: string;
  supplier_name: string;
  group_code: any;
  supplier_type: string;
  tax_id: string;
  contact_name: string;
  email: string;
  phone: string;
  fax: string;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string;
  status: number;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
  is_delete: number;
  delete_date: any;
  delete_by: any;
  company_id: string;
  repair_type_id: string;
  user_prefix_name: string;
  user_firstName_th: string;
  user_lastName_th: string;
  action_name: string;
  SubDistrictName?: string;
  DistrictName?: string;
  province_name?: string;
}

interface Search {
  search: string;
  provinceCode: string;
  group_code: string;
}

interface OptionLocal {
  value: string;
  label: string;
}

const SUPPLIER_TYPES: OptionLocal[] = [
  { value: "", label: "ทั้งหมด" },
  { value: "S01", label: "บุคคลธรรมดา" },
  { value: "S02", label: "นิติบุคคล" },
  { value: "S03", label: "ราชการ" },
];

export default function SupplierPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [supplierCompanyData, setSupplierCompanyData] = useState<
    SupplierCompany[]
  >([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState<Search>({
    search: "",
    provinceCode: "",
    group_code: "",
  });
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [provinces, setProvinces] = useState<Province[]>([]);

  useEffect(() => {
    fetchProvincesData();
  }, []);

  const fetchProvincesData = async () => {
    const responseProvinces = await callApi<Province[]>(
      `${API_BASE_URL}/v1/select/province`,
      "POST",
      { length: "-1" }
    );
    if (Array.isArray(responseProvinces)) setProvinces(responseProvinces);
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
        ...search,
      });
      try {
        const response = await callApi<{
          data: SupplierCompany[];
          total: number;
        }>(`${API_BASE_URL}/v1/supplier/list?${query.toString()}`);

        const enrichedData = response.data.map(
          (supplierCompany: SupplierCompany, index: number) => ({
            ...supplierCompany,
            id: (page - 1) * pageSize + index + 1,
          })
        );

        setSupplierCompanyData(enrichedData);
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
      text: "คุณต้องการลบ Supplier นี้ใช่หรือไม่?",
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
          await callApi(`${API_BASE_URL}/v1/supplier/delete/${id}`, "DELETE");
          setRefetchTrigger((prev) => prev + 1);
          Swal.fire({
            title: "ลบแล้ว!",
            text: `Supplier ถูกลบเรียบร้อยแล้ว`,
            icon: "success",
            showConfirmButton: false,
            timer: 1500,
          });
        } catch {
          Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถลบ Supplier ได้", "error");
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
        pageTitle="Supplier"
        pageName={["ตั้งค่าข้อมูลพื้นฐาน", "Supplier"]}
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
                placeholder="ระบุชื่อ โทรศัพท์ หรือ อีเมล"
                type="text"
                name="search"
                defaultValue={search.search}
                onChange={handleInputChange}
              />
            </div>
            <div className="w-4/12">
              <Label>ประเภทบริษัท</Label>
              <select
                value={search.group_code}
                onChange={(e) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    group_code: e.target.value,
                  }));
                }}

                className="h-11 w-full appearance-none rounded-lg border border-gray-300 px-4 py-2.5 pr-11 text-sm shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 text-gray-800 dark:text-white/90"
              >
                {SUPPLIER_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-4/12">
              <Label>จังหวัด</Label>
              <select
                value={search.provinceCode}
                onChange={(e) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    provinceCode: e.target.value,
                  }));
                }}

                className="h-11 w-full appearance-none rounded-lg border border-gray-300 px-4 py-2.5 pr-11 text-sm shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 text-gray-800 dark:text-white/90"
              >
                <option value="">ทั้งหมด</option>
                {provinces.map((province) => (
                  <option
                    key={province.ProvinceCode}
                    value={province.ProvinceCode}
                  >
                    {province.text}
                  </option>
                ))}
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
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              onClick={() => router.push("/supplier/form/new")}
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
            id="supplier-table"
            columns={[
              {
                id: "id",
                label: "ลำดับ",
                align: "center",
                sortable: true,
                sortField: "running_no",
              },
              {
                id: "supplier_code",
                label: "รหัส",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "supplier_name",
                label: "ชื่อ Supplier",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "tax_id",
                label: "เลขประจำตัวผู้เสียภาษี",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "contact_name",
                label: "ผู้ประสานงาน",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "address",
                label: "ที่อยู่",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (_, row) => (
                  <p>
                    {row.address} {row.SubDistrictName} {row.DistrictName}{" "}
                    {row.province_name} {row.zipcode}
                  </p>
                ),
              },
              {
                id: "phone",
                label: "โทรศัพท์",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "fax",
                label: "โทรสาร",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "email",
                label: "อีเมล",
                align: "left",
                nowrap: true,
                sortable: true,
              },
               {
                id: "company_name",
                label: "บริษัท",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center",
                sortable: true,
                nowrap: true,
                renderCell: (value) => (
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
                    id={row.supplier_id} // Encrypt the ID for security in URLs
                    editHref={update_p ? "/supplier/form" : undefined}
                    onDelete={delete_p ? (id) => handleDelete(id) : undefined}
                  />
                ),
              },
            ]}
            data={supplierCompanyData}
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
