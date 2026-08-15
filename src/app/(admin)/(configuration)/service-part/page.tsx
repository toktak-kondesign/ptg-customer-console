"use client";

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";

import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import DataTable from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import callApi, { API_BASE_URL } from "@/services/api";
import Input from "@/components/form/input/InputField";
import { usePermissions } from "@/context/PermissionContext";
import { Modal } from "@/components/ui/modal";
import Swal, { SweetAlertResult } from "sweetalert2";
import TableActions from "@/components/ui/table/TableActions";
import { ImportDataModal } from "./components/ImportDataModal";

export interface ResponseServicePart {
  data: ServicePart[];
  total: number;
  perPage: number;
  page: string;
}

export interface ServicePart {
  id: number;
  servicePartID: number;
  part_SKU: string;
  part_name: string;
  part_price: number | string;
  part_unit: string;
  status: number;
  company_id: string;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  part_image: string | null;
}

export default function ServicePartPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const router = useRouter();
  const [servicePartData, setServicePartData] = useState<ServicePart[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [search, setSearch] = useState<string>("");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [partImage, setPartImage] = useState<File | null>(null);
  const [formData, setFormData] = useState<{
    servicePartID?: number | null;
    part_SKU: string;
    part_name: string;
    part_price: string;
    part_unit: string;
    status: number;
  }>({
    servicePartID: null,
    part_SKU: "",
    part_name: "",
    part_price: "",
    part_unit: "",
    status: 0,
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.part_SKU || !formData.part_name || !formData.part_price || !formData.part_unit) {
      Swal.fire({
        title: "กรุณากรอกข้อมูลให้ครบถ้วน",
        icon: "warning",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("part_SKU", formData.part_SKU);
      payload.append("part_name", formData.part_name);
      payload.append("part_price", formData.part_price.toString());
      payload.append("part_unit", formData.part_unit);
      payload.append("status", formData.status.toString());
      if (partImage) {
        payload.append("part_image", partImage);
      }

      const apiUrl = formData.servicePartID
        ? `${API_BASE_URL}/v1/service-parts/update/${formData.servicePartID}`
        : `${API_BASE_URL}/v1/service-parts/save`;

      await callApi(apiUrl, "POST", payload, {
        "Content-Type": "multipart/form-data",
      });

      Swal.fire({
        title: "บันทึกสำเร็จ",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });

      setIsAddModalOpen(false);
      setFormData({
        servicePartID: null,
        part_SKU: "",
        part_name: "",
        part_price: "",
        part_unit: "",
        status: 0,
      });
      setPartImage(null);
      setRefetchTrigger((prev) => prev + 1);
    } catch (error) {
      console.error("Error creating service part:", error);
      Swal.fire({
        title: "เกิดข้อผิดพลาด",
        text: "ไม่สามารถบันทึกข้อมูลได้",
        icon: "error",
      });
    } finally {
      setIsSubmitting(false);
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
        search: search,
      });

      try {
        // TODO(backend): ยังไม่มี endpoint นี้ในระบบ (ยังไม่ได้ประกาศ route ใน app/Config/Routes.php)
        // ตั้งชื่อไว้ตามรูปแบบเดียวกับ /v1/affiliate_company/list — ต้องสร้างฝั่ง API ก่อนถึงจะมีข้อมูลจริง
        const response = await callApi<ResponseServicePart>(
          `${API_BASE_URL}/v1/service-parts/list?${query.toString()}`
        );
        const records = Array.isArray(response?.data) ? response.data : [];
        const enrichedData = records.map((servicePart, index) => ({
          ...servicePart,
          id: (page - 1) * pageSize + index + 1,
        }));
        setServicePartData(enrichedData);
        setTotalCount(response?.total ?? 0);
      } catch (error) {
        // ระหว่างที่ backend ยังไม่พร้อม ให้แสดงตารางเปล่าแทนการพังทั้งหน้า
        console.error("Error fetching service part list:", error);
        setServicePartData([]);
        setTotalCount(0);
      } finally {
        setLoading(false);
      }
    },
    [refetchTrigger]
  );

  const handleEdit = (row: ServicePart) => {
    setFormData({
      servicePartID: row.servicePartID,
      part_SKU: row.part_SKU || "",
      part_name: row.part_name || "",
      part_price: row.part_price?.toString() || "",
      part_unit: row.part_unit || "",
      status: row.status || 0,
    });
    setPartImage(null);
    setIsAddModalOpen(true);
  };

  const handleDelete = (id: string | number) => {
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบข้อมูลนี้ใช่หรือไม่?",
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
          const responseDeleteData = await callApi(
            `${API_BASE_URL}/v1/service-parts/delete/${id}`,
            "DELETE"
          );
          if (responseDeleteData) {
            Swal.fire("ลบแล้ว!", "ข้อมูลถูกลบเรียบร้อยแล้ว", "success");
            setRefetchTrigger((prev) => prev + 1);
          }
        } catch (error) {
          console.error("Error deleting service part:", error);
          Swal.fire("เกิดข้อผิดพลาด", "ไม่สามารถลบข้อมูลได้", "error");
        } finally {
          setLoading(false);
        }
      }
    });
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="อะไหล่/สินค้าบริการ"
        pageName={["ตั้งค่าข้อมูลพื้นฐาน", "อะไหล่/สินค้าบริการ"]}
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
            <div className="relative flex-1 w-full">
              <label>คำค้น</label>
              <Input
                value={search}
                placeholder="ระบุรหัสสินค้า หรือ ชื่อสินค้า"
                type="text"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <Button
                size="sm"
                className="primary-root flex items-center gap-1"
                onClick={() => setRefetchTrigger((prev) => prev + 1)}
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
                type="button"
                className="bg-orange-500 text-white hover:bg-orange-600 flex items-center gap-1"
                onClick={() => {
                  setSearch("");
                  setTimeout(() => setRefetchTrigger((prev) => prev + 1), 0);
                }}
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

        <div className="flex justify-end gap-2">
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-6"
              // TODO: ผูก API ฝั่ง backend เพิ่มเติม
              onClick={() => setIsAddModalOpen(true)}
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

          {add_p === 1 && (
            <Button
              size="sm"
              variant="outline"
              className="mt-6"
              // TODO: ยังไม่ผูก action — รอ flow นำเข้าข้อมูลผ่านไฟล์ Excel
              onClick={() => setIsImportModalOpen(true)}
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
                  d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                />
              </svg>
              นำเข้าข้อมูล
            </Button>
          )}
        </div>

        <div className="mt-3">
          <DataTable
            key={refetchTrigger}
            className="w-full text-sm"
            id="service-part-table"
            columns={[
              { id: "id", label: "ลำดับ", align: "center", sortable: false },
              {
                id: "part_image",
                label: "รูปภาพ",
                align: "center",
                sortable: false,
                renderCell: (value: any) => {
                  const imageUrl = value as string;
                  const hasImage = Boolean(imageUrl);
                  return (
                    <div
                      className={hasImage ? "cursor-pointer hover:opacity-80 transition-opacity" : ""}
                      onClick={(e) => {
                        const target = e.currentTarget.querySelector("img");
                        if (target && !target.src.includes("no-image.png") && hasImage) {
                          Swal.fire({
                            imageUrl: imageUrl,
                            imageAlt: "รูปภาพอะไหล่",
                            showConfirmButton: false,
                            width: "auto",
                            customClass: {
                              image: "max-h-[80vh] object-contain rounded-lg",
                            },
                          });
                        }
                      }}
                    >
                      <img
                        src={value || "/images/no-image.png"}
                        alt="part"
                        className="w-10 h-10 object-cover rounded mx-auto border border-gray-200 dark:border-gray-700"
                        onError={(e) => {
                          e.currentTarget.src = "/images/no-image.png";
                        }}
                      />
                    </div>
                  );
                },
              },
              {
                id: "part_SKU",
                label: "รหัสสินค้า",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "part_name",
                label: "ชื่อสินค้า",
                align: "left",
                nowrap: true,
                sortable: true,
              },
              {
                id: "part_price",
                label: "ราคา",
                align: "right",
                nowrap: true,
                sortable: true,
                renderCell: (value: string | number) => {
                  const numericValue = Number(value);
                  return (
                    <span>
                      {value === null || value === undefined || value === "" || Number.isNaN(numericValue)
                        ? "-"
                        : numericValue.toLocaleString("th-TH", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                    </span>
                  );
                },
              },
              {
                id: "part_unit",
                label: "หน่วย",
                align: "center",
                nowrap: true,
                sortable: true,
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center",
                sortable: true,
                renderCell: (value: string | number) => (
                  <StatusBadge status={value?.toString() ?? ""} />
                ),
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                width: "250px",
                nowrap: true,
                sortable: false,
                renderCell: (_, row) => {
                  const servicePartRow = row as ServicePart;
                  return (
                    <TableActions
                      id={servicePartRow.servicePartID}
                      onEdit={update_p ? () => handleEdit(servicePartRow) : undefined}
                      onDelete={delete_p ? (id) => handleDelete(id) : undefined}
                    />
                  );
                },
              },
            ]}
            data={servicePartData}
            hasPagination={true}
            onFetchData={fetchData}
            totalCount={totalCount}
            isLoading={loading}
            emptyMessage="ไม่พบข้อมูลอะไหล่/สินค้าบริการ"
            pageSizeOptions={[10, 25, 50, 100]}
            stateSave={true}
            stateDuration={0}
          />
        </div>
      </div>

      {/* Add Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setFormData({
            servicePartID: null,
            part_SKU: "",
            part_name: "",
            part_price: "",
            part_unit: "",
            status: 0,
          });
          setPartImage(null);
        }}
        className="max-w-xl"
      >
        <div className="p-6">
          <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">
            {formData.servicePartID ? "แก้ไขข้อมูลอะไหล่/สินค้าบริการ" : "เพิ่มข้อมูลอะไหล่/สินค้าบริการ"}
          </h2>
          <form onSubmit={handleAddSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  รหัสสินค้า <span className="text-red-500">*</span>
                </label>
                <Input
                  name="part_SKU"
                  value={formData.part_SKU}
                  onChange={handleInputChange}
                  placeholder="ระบุรหัสสินค้า"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  ชื่อสินค้า <span className="text-red-500">*</span>
                </label>
                <Input
                  name="part_name"
                  value={formData.part_name}
                  onChange={handleInputChange}
                  placeholder="ระบุชื่อสินค้า"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  ราคา <span className="text-red-500">*</span>
                </label>
                <Input
                  name="part_price"
                  type="number"
                  value={formData.part_price}
                  onChange={handleInputChange}
                  placeholder="ระบุราคา"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  หน่วย <span className="text-red-500">*</span>
                </label>
                <Input
                  name="part_unit"
                  value={formData.part_unit}
                  onChange={handleInputChange}
                  placeholder="ระบุหน่วย (เช่น ชิ้น, ลิตร)"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  สถานะ
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-[10px] text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 transition-colors duration-200 ease-in-out shadow-sm"
                >
                  <option value={0}>ใช้งาน</option>
                  <option value={1}>ไม่ใช้งาน</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  รูปภาพอะไหล่
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPartImage(e.target.files?.[0] || null)}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-[6px] text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 transition-colors duration-200 ease-in-out shadow-sm"
                />
              </div>
            </div>
            
            <div className="mt-8 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddModalOpen(false)}
              >
                ยกเลิก
              </Button>
              <Button type="submit" className="primary-root" disabled={isSubmitting}>
                {isSubmitting ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      <ImportDataModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportSuccess={() => {
          setRefetchTrigger((prev) => prev + 1);
          setIsImportModalOpen(false);
        }}
      />
    </div>
  );
}
