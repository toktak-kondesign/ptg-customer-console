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

interface SubDepartmentFormData {
  department_id?: string;
  id?: number;
  subdepartment_code: string;
  subdepartment_name: string;
  status: number;
}
interface Company {
  company_id: string;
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

interface Part {
  part_id: string;
  company_id?: string;
  id?: string;
  part_code: string;
  part_name: string;
  status: number;
}

interface Department {
  id: number;
  running_no: number;
  department_id: string;
  part_id: string;
  department_code: string;
  department_name: string;
  status: number;
  create_date: any;
  create_by: any;
  update_date: any;
  update_by: any;
}

interface ResponseSubDepartment {
  data: SubDepartment[];
  total: number;
  perPage: number;
  page: string;
}
interface SubDepartment {
  id: number;
  running_no: number;
  subdepartment_id: string;
  department_id: string;
  subdepartment_code: string;
  subdepartment_name: string;
  status: number;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by: any;
}

export default function SubDepartmentPage() {
  const { add_p, update_p, delete_p } = usePermissions();
  const { user } = useAuth();
  //const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { isOpen, openModal, closeModal } = useModal();
  const [loading, setLoading] = useState(false);
  const [isEditMode, setIsEditMode] = React.useState(false);
  const [partData, setPartData] = useState<Part>();
  const [companyData, setCompanyData] = useState<Company>();
  const [departmentData, setDepartmentData] = useState<Department>();
  const [subDepartmentData, setSubDepartmentData] = useState<SubDepartment[]>(
    []
  );
  const [totalCount, setTotalCount] = useState<number>(0);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [formData, setFormData] = React.useState<SubDepartmentFormData>({
    department_id: id,
    subdepartment_code: "",
    subdepartment_name: "",
    status: 0,
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;

    // Protect prefix for subdepartment_code
    const companyPrefix =
      user?.is_CompanyByPTG !== "PTG" ? `${user?.company_code}-` : "";

    if (name === "subdepartment_code" && companyPrefix) {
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

  useEffect(() => {
    const fetchCompanyData = async (company_id: string) => {
      try {
        setLoading(true);
        const responseCompanyData = await callApi<Company>(
          `${API_BASE_URL}/v1/companys/view/${company_id}`,
          "GET"
        );
        setLoading(false);
        setCompanyData(responseCompanyData);
      } catch (error) {
        console.error("Error loading user data:", error);
      }
    };

    const fetchPartData = async (part_id: string) => {
      try {
        setLoading(true);
        const responsePartData = await callApi<Part>(
          `${API_BASE_URL}/v1/parts/view/${part_id}`,
          "GET"
        );
        setPartData(responsePartData);
        if (responsePartData.company_id) {
          fetchCompanyData(responsePartData.company_id);
        }
        setLoading(false);
      } catch (error) {
        console.error("Error loading user data:", error);
        // router.push('/users');
      }
    };

    const fetchDepartmentData = async () => {
      try {
        setLoading(true);
        const responseDepartmentData = await callApi<Department>(
          `${API_BASE_URL}/v1/departments/view/${id}`,
          "GET"
        );
        setDepartmentData(responseDepartmentData);
        if (responseDepartmentData.part_id) {
          fetchPartData(responseDepartmentData.part_id);
        }
        setLoading(false);
      } catch (error) {
        console.error("Error loading user data:", error);
        // router.push('/users');
      }
    };

    fetchDepartmentData();
  }, [id, isEditMode, router]);

  const handleStatusChange = (status: number) => {
    setFormData((prev) => ({ ...prev, status }));
  };

  const handleOpenModal = (data?: RowData) => {
    if (data) {
      setFormData({
        id: data.subdepartment_id as number,
        department_id: id as string,
        subdepartment_code: data.subdepartment_code as string,
        subdepartment_name: data.subdepartment_name as string,
        status: data.status as number,
      });
      setIsEditMode(true);
    } else {
      const prefix =
        user?.is_CompanyByPTG !== "PTG" && user?.company_code
          ? `${user.company_code}-`
          : "";
      setFormData({
        department_id: id,
        subdepartment_code: prefix,
        subdepartment_name: "",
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
      ? `${API_BASE_URL}/v1/subdepartment/update/${formData.id}`
      : `${API_BASE_URL}/v1/subdepartment/insert`;
    try {
      const response = await callApi(url, method, formData);
      console.log("response", response);
      // For demo purposes, just log and navigate back
      if (response) {
        setLoading(false);
        closeModal();
        Swal.fire({
          title: "สำเร็จ!",
          text: `${isEditMode ? "แก้ไข" : "เพิ่ม"}ข้อมูลหน่วยงานเรียบร้อยแล้ว`,
          icon: "success",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
        }).then(() => {
          setRefetchTrigger((prev) => prev + 1);
        });
      }
    } catch (error: any) {
      console.log(error);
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
      text: "คุณต้องการลบข้อมูลหน่วยงานนี้ใช่หรือไม่?",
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
            `${API_BASE_URL}/v1/subdepartment/delete/${id}`,
            "DELETE"
          );
          if (responseDeleteData) {
            setLoading(false);
            Swal.fire({
              title: "ลบแล้ว!",
              text: `ข้อมูลหน่วยงานถูกลบเรียบร้อยแล้ว`,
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
        department_id: id,
      });

      const response = await callApi<ResponseSubDepartment>(
        `${API_BASE_URL}/v1/subdepartment/list?${query.toString()}`
      );
      const enrichedData = response.data.map((department, index) => ({
        ...department,
        id: (page - 1) * pageSize + index + 1,
      }));

      setSubDepartmentData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    []
  );

  return (
    <div className="w-full p-4">
      <PageBreadCrumb
        pageTitle="ข้อมูลหน่วยงาน"
        pageName={[
          "จัดการผู้ใช้งาน",
          "ข้อมูลบริษัท",
          "ข้อมูลฝ่าย",
          "ข้อมูลแผนก",
          "ข้อมูลหน่วยงาน",
        ]}
        paths={[
          "",
          "/company",
          `/company/part/${companyData?.company_id}`,
          `/company/department/${partData?.part_id}`,
          "/company/sub-department",
        ]}
      />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
        <div className="flex justify-between mb-2 mt-6 gap-2">
          <div>
            <h1 className="text-lg font-semibold">
              {companyData?.company_name}
            </h1>
            <h1 className="text-sm ">
              {partData?.part_code} : {partData?.part_name} | แผนก :
              {departmentData?.department_name}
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
          className="text-sm"
          columns={[
            {
              id: "id",
              label: "ลำดับ",
              align: "center",
              sortable: true,
              sortField: "running_no",
            },
            {
              id: "subdepartment_code",
              label: "รหัสหน่วยงาน",
              align: "left",
              nowrap: true,
              sortable: true,
            },
            {
              id: "subdepartment_name",
              label: "ชื่อหน่วยงาน",
              align: "left",
              sortable: true,
            },
            {
              id: "status",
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
                        onClick={() => handleDelete(row.subdepartment_id)}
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
          data={subDepartmentData}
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
            {isEditMode ? "แก้ไขข้อมูลหน่วยงาน" : "เพิ่มข้อมูลหน่วยงาน"}
          </h4>

          <h1 className="mb-4 text-base font-semibold text-gray-700">
            บริษัท พีทีจี เอ็นเนอร์ยี จำกัด (มหาชน)
          </h1>

          <div className="grid grid-cols-1 gap-x-6 gap-y-5">
            <div className="col-span-1">
              <Label>
                รหัสหน่วยงาน <span className="text-red-500">*</span>
              </Label>
              <Input
                type="text"
                name="subdepartment_code"
                defaultValue={formData.subdepartment_code as string}
                onChange={handleInputChange}
                placeholder="รหัสหน่วยงาน"
                required
              />
            </div>

            <div className="col-span-1">
              <Label>
                ชื่อหน่วยงาน <span className="text-red-500">*</span>
              </Label>
              <Input
                type="text"
                name="subdepartment_name"
                defaultValue={formData.subdepartment_name as string}
                onChange={handleInputChange}
                placeholder="ชื่อหน่วยงาน"
                required
              />
            </div>

            <div className="col-span-1">
              <Label>สถานะ</Label>
              <div className="flex gap-6 mt-2">
                <Radio
                  id="status-active"
                  name="status"
                  value="0"
                  label="เปิด"
                  checked={formData.status === 0}
                  onChange={() => handleStatusChange(0)}
                />
                <Radio
                  id="status-inactive"
                  name="status"
                  value="1"
                  label="ปิด"
                  checked={formData.status === 1}
                  onChange={() => handleStatusChange(1)}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end w-full gap-3 mt-6">
            <Button size="sm" type="submit">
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
