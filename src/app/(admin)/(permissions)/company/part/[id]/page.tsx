"use client";
import React, { useState, useEffect, useCallback } from "react";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { useParams, useRouter } from "next/navigation";
import Swal from "sweetalert2";
import type { SweetAlertResult } from "sweetalert2";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import StatusBadge from "@/components/ui/badges/StatusBadge";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import { Modal } from "@/components/ui/modal";
import { useModal } from "@/hooks/useModal";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import Radio from "@/components/form/input/Radio";
import callApi, { API_BASE_URL } from "@/services/api";
import { usePermissions } from "@/context/PermissionContext";
import { useAuth } from "@/context/auth/AuthContext";

interface PartFormData {
  company_id?: string;
  id?: string;
  part_code: string;
  part_name: string;
  status: number;
}

export interface ResponsePart {
  data: Part[];
  total: number;
  perPage: number;
  page: string;
}

export interface Part {
  id: number;
  running_no: number;
  part_id: string;
  company_id: string;
  part_code: string;
  part_name: string;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
  ref_OrgUnitID: any;
}

interface Company {
  parent_company_id: string;
  company_code: string;
  company_name: string;
  tax_id: string;
  contact_name: string;
  email: string;
  phone: string;
  fax: string;
  address: string;
  province_id: string;
  district_id: string;
  subdistrict_id: string;
  zipcode: string | null;
  status: number;
  is_mainCompany: number;
}

export default function PartPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const { user } = useAuth();
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { isOpen, openModal, closeModal } = useModal();
  const [loading, setLoading] = useState(false);
  const [isEditMode, setIsEditMode] = React.useState(false);
  const [partData, setPartData] = useState<Part[]>([]);
  const [companyData, setCompanyData] = useState<Company>();
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [formData, setFormData] = React.useState<PartFormData>({
    company_id: id,
    part_code: "",
    part_name: "",
    status: 0,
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
        company_id: id,
      });

      const response = await callApi<ResponsePart>(
        `${API_BASE_URL}/v1/parts/list?${query.toString()}`
      );
      const enrichedData = response.data.map((part, index) => ({
        ...part,
        id: (page - 1) * pageSize + index + 1,
      }));
      setPartData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    const fetchCompanyData = async () => {
      try {
        const responseEditData = await callApi<Company>(
          `${API_BASE_URL}/v1/companys/view/${id}`,
          "GET"
        );
        setCompanyData(responseEditData);
      } catch (error) {
        console.error("Error loading user data:", error);
        // router.push('/users');
      }
    };

    fetchCompanyData();
  }, [id, isEditMode, router]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;

    // Protect prefix for part_code
    const companyPrefix =
      user?.is_CompanyByPTG !== "PTG" ? `${user?.company_code}-` : "";

    if (name === "part_code" && companyPrefix) {
      if (value.startsWith(companyPrefix)) {
        setFormData((prev) => ({ ...prev, [name]: value }));
      } else if (companyPrefix.startsWith(value)) {
        setFormData((prev) => ({ ...prev, [name]: companyPrefix }));
      } else {
        setFormData((prev) => ({
          ...prev,
          [name]: `${companyPrefix}${value}`,
        }));
      }
    } else if (type === "radio") {
      setFormData((prev) => ({ ...prev, [name]: value }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleStatusChange = (status: number) => {
    setFormData((prev) => ({ ...prev, status }));
  };

  const handleOpenModal = (data?: RowData) => {
    if (data) {
      setFormData({
        id: data.part_id as string,
        company_id: data.company_id as string,
        part_code: data.part_code as string,
        part_name: data.part_name as string,
        status: data.status as number,
      });
      setIsEditMode(true);
    } else {
      const prefix =
        user?.is_CompanyByPTG !== "PTG" && user?.company_code
          ? `${user.company_code}-`
          : "";
      setFormData({
        company_id: id,
        part_code: prefix,
        part_name: "",
        status: 0,
      });
      setIsEditMode(false);
    }
    openModal();
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    // Here you would implement the logic to save the form data
    console.log("Saving department data:", formData);
    setLoading(true);
    const method = isEditMode ? "PUT" : "POST";
    const url = isEditMode
      ? `${API_BASE_URL}/v1/parts/update/${formData.id}`
      : `${API_BASE_URL}/v1/parts/insert`;
    try {
      const response = await callApi(url, method, formData);
      console.log("response", response);
      // For demo purposes, just log and navigate back
      if (response) {
        setLoading(false);
        closeModal();
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}ข้อมูลฝ่ายเรียบร้อยแล้ว`,
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => {
          setRefetchTrigger((prev) => prev + 1);
        });
      }
    } catch (error: any) {
      console.log(error.response.data.messages.error);
      closeModal();
      Swal.fire({
        title: "เกิดข้อผิดพลาด",
        text:
          error.code != "ERR_NETWORK" &&
            error.response.data.messages.error === "Duplicate"
            ? "มีข้อมูลอยู่แล้วในระบบ"
            : JSON.stringify(error.code),
        icon: "error",
      }).then(() => openModal());
    }
    // Show success message
  };

  const handleDelete = (id: string | number) => {
    // Show confirmation dialog with SweetAlert2
    Swal.fire({
      title: "คุณแน่ใจหรือไม่?",
      text: "คุณต้องการลบข้อมูลฝ่ายนี้ใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "ใช่, ลบเลย!",
      cancelButtonText: "ยกเลิก",
    }).then(async (result: SweetAlertResult) => {
      if (result.isConfirmed) {
        // Delete logic here
        try {
          setLoading(true);
          const responseDeleteData = await callApi(
            `${API_BASE_URL}/v1/parts/delete/${id}`,
            "DELETE"
          );
          if (responseDeleteData) {
            setLoading(false);
            Swal.fire({
              title: "ลบแล้ว!",
              text: `ข้อมูลฝ่ายถูกลบเรียบร้อยแล้ว`,
              icon: "success",
              showConfirmButton: false,
              timer: 1500,
              timerProgressBar: true,
            }).then(() => setRefetchTrigger((prev) => prev + 1));
          }
        } catch (error: any) {
          Swal.fire({
            title: "เกิดข้อผิดพลาด",
            text:
              error.code != "ERR_NETWORK" &&
                error.response.data.messages.error === "Duplicate"
                ? "มีข้อมูลอยู่แล้วในระบบ"
                : JSON.stringify(error.code),
            icon: "error",
          }).then(() => setRefetchTrigger((prev) => prev + 1));
        }
      }
    });
  };

  return (
    <div className="w-full p-4">
      <PageBreadCrumb
        pageTitle="ข้อมูลฝ่าย"
        pageName={["จัดการผู้ใช้งาน", "ข้อมูลบริษัท", "ข้อมูลฝ่าย"]}
        paths={["", "/company", "/part"]}
      />
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
        <div className="flex justify-between mb-2 mt-6 gap-2">
          <div>
            <h1 className="text-lg font-semibold">
              {companyData?.company_name}
            </h1>
          </div>
          {add_p === 1 && (
            <Button
              size="sm"
              variant="secondary"
              className="primary-root text-white"
              onClick={() => handleOpenModal()}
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
          className="w-full text-sm"
          id="part-table"
          columns={[
            {
              id: "id",
              label: "ลำดับ",
              align: "center",
              sortable: true,
              sortField: "running_no",
            },
            {
              id: "part_code",
              label: "รหัสฝ่าย",
              align: "left" as const,
              nowrap: true,
              sortable: true,
            },
            {
              id: "part_name",
              label: "ชื่อฝ่าย",
              align: "left",
              sortable: true,
            },
            {
              id: "party_id",
              label: "แผนก",
              align: "center" as const,
              renderCell: (value: string | number, row: RowData) => (
                <Tooltip content="จัดการข้อมูลแผนก">
                  <button
                    onClick={() =>
                      router.push(`/company/department/${row.part_id}`)
                    }
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="1.5"
                      stroke="currentColor"
                      className="size-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"
                      />
                    </svg>
                  </button>
                </Tooltip>
              ),
              sortable: false,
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
              id: "actions",
              label: "ดำเนินการ",
              align: "center" as const,
              width: "100px",
              renderCell: (value: string | number, row: RowData) => (
                <div className="flex gap-2 justify-center">
                  {update_p === 1 && (
                    <Tooltip content="แก้ไข">
                      <button
                        onClick={() => handleOpenModal(row)}
                        className="inline-flex items-center justify-center font-medium rounded-lg transition mb-2 p-1 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 hover:text-white"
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
                            d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                          />
                        </svg>
                      </button>
                    </Tooltip>
                  )}

                  {delete_p === 1 && (
                    <Tooltip content="ลบ">
                      <button
                        onClick={() => handleDelete(row.part_id)}
                        className="inline-flex items-center justify-center font-medium rounded-lg transition mb-2 p-1 hover:text-white hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700"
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
                            d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                          />
                        </svg>
                      </button>
                    </Tooltip>
                  )}
                </div>
              ),
              nowrap: true,
              sortable: false,
            },
          ]}
          data={partData}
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

      {/* Department Form Modal */}
      <Modal
        isOpen={isOpen}
        onClose={closeModal}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <form onSubmit={handleSaveForm}>
          <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
            {isEditMode ? "แก้ไขข้อมูลฝ่าย" : "เพิ่มข้อมูลฝ่าย"}
          </h4>
          <h1 className="mb-4 text-base font-semibold text-gray-700">
            {companyData?.company_name}
          </h1>

          <div className="grid grid-cols-1 gap-x-6 gap-y-5">
            <div className="col-span-1">
              <Label>
                รหัสฝ่าย <span className="text-red-500">*</span>
              </Label>
              <Input
                type="text"
                name="part_code"
                required
                defaultValue={formData.part_code as string}
                onChange={handleInputChange}
                placeholder="รหัสฝ่าย"
              />
            </div>

            <div className="col-span-1">
              <Label>
                ชื่อฝ่าย <span className="text-red-500">*</span>
              </Label>
              <Input
                type="text"
                name="part_name"
                required
                defaultValue={formData.part_name as string}
                onChange={handleInputChange}
                placeholder="ชื่อฝ่าย"
              />
            </div>

            <div className="col-span-1">
              <Label>สถานะ</Label>
              <div className="flex gap-6 mt-2">
                <Radio
                  id="status-active"
                  name="status"
                  value="ใช้งาน"
                  label="เปิด"
                  checked={formData.status === 0}
                  onChange={() => handleStatusChange(0)}
                />
                <Radio
                  id="status-inactive"
                  name="status"
                  value="ไม่ใช้งาน"
                  label="ปิด"
                  checked={formData.status === 1}
                  onChange={() => handleStatusChange(1)}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end w-full gap-3 mt-6">
            <Button type="submit" size="sm">
              {isEditMode ? "บันทึกการแก้ไข" : "บันทึกข้อมูล"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={closeModal}
            >
              ยกเลิก
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
