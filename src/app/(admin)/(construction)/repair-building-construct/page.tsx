"use client";
import * as React from "react";
import { useState, useCallback, ChangeEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperclip } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import DataTable, { RowData } from "@/components/ui/table/DataTableApi";
import TableActions from "@/components/ui/table/TableActions";
import { Modal } from "@/components/ui/modal";
import StatusServiceBadge from "@/components/ui/badges/StatusServiceBadge";
import callApi, { API_BASE_URL } from "@/services/api";
import Input from "@/components/form/input/InputField";
import AsyncSelect from "react-select/async";
import { SingleValue } from "react-select";
import DatepickerSearch from "@/components/form/DatepickerSearch";
import dayjs from "dayjs";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import { usePermissions } from "@/context/PermissionContext";

export interface ResponseRepairRecords {
  total: number;
  perPage: string;
  page: string;
  data: ServiceRecords[];
}

export interface ServiceRecords {
  id: number;
  running_no: number;
  serviceReq_id: string;
  create_date: string;
  create_by: number;
  ticket_no: string;
  serviceReq_date: string;
  serviceStatus_id: number;
  user_phone: string;
  department_name: string;
  status: string;
  action_name: string;
  serviceReqList: ServiceReqList[];
}

export interface ServiceReqList {
  running_no: number;
  serviceReqList_id: string;
  EquipID: string;
  EquipDescription: string;
  xVehicleID_c: string;
  EquipEmpCode?: string;
  repair_list_id: string;
  problem_detail: string;
  repair_type_id: string;
  serviceReq_id: string;
  create_date: string;
  create_by: number;
  update_date?: string;
  update_by: any;
  FileData: FileDaum[];
  repair_list: RepairList[];
  empName: string;
  empPhone: string;
}

export interface FileDaum {
  file_id: number;
  serviceReqList_id: string;
  file_name: string;
  create_date?: string;
  create_by: any;
  update_date?: string;
  update_by: any;
  file_type: string;
  file_size?: number;
  linkFile: string;
}

export interface RepairList {
  running_no: number;
  repair_list_id: string;
  repair_type_id: string;
  repair_list_name: string;
  image_name: string;
  hour: number;
  minute: number;
  status: number;
  create_date: string;
  create_by: number;
  update_date: string;
  update_by?: number;
  is_delete: number;
  delete_date: any;
  delete_by: any;
}

interface ReactSelectOption {
  value: string;
  label: string;
}

interface Search {
  search: string;
  project_id: string | null;
  status: string | null;
  start_date: string;
  end_date: string;
}

export default function RepairBuildingConstructPage() {
  const { read_p, add_p, update_p } = usePermissions();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isOpenCancel, setIsOpenCancel] = useState<boolean>(false);
  const [refetchTrigger, setRefetchTrigger] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [comment, setComment] = useState("");
  const [data, setData] = useState<RowData[]>([]);
  const [serviceReccords, setServiceReccords] = useState<ServiceRecords[]>([]);
  const [selectedOptionProject, setSelectedOptionProject] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [selectedOptionRepairStatus, setSelectedOptionRepairStatus] =
    useState<SingleValue<ReactSelectOption>>(null);
  const [search, setSearch] = useState<Search>({
    search: "",
    status: "",
    project_id: "",
    start_date: "",
    end_date: "",
  });

  const handleResetForm = () => {
    setSearch({
      search: "",
      status: "",
      project_id: "",
      start_date: "",
      end_date: "",
    });

    setSelectedOptionProject(null);
    setSelectedOptionRepairStatus(null);
    setResetKey((prev) => prev + 1); // บังคับให้ DatepickerSearch re-render
    setRefetchTrigger((prev) => prev + 1);
  };

  // Original data from API (with numeric IDs)
  // const originalData = [
  //   {
  //     id: 1,
  //     service_no: "JR6803300001",
  //     service_items: 1,
  //     service_date: "30/03/2568 10:25:51",
  //     service_contact:
  //       'นายผาสุข เลิศบัวบาน<br/>ตำแหน่ง xxx<br /><span style="color:#858585">แผนก xxxx<span><br /><span style="color:#858585">โทร. 0000</span>',
  //     problem: (
  //       <div className="text-start">
  //         <span
  //           className="text-cyan-600"
  //           style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
  //         >
  //           MT630601124 | อาคารโรงโม่ 3 <FaPaperclip />
  //         </span>
  //         <div className="text-gray-700">โครงการ : ติดตั้งระบบความปลอดภัย</div>
  //         <Tooltip
  //           content={
  //             <div className="text-sm">
  //               Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc
  //               auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices
  //               volutpat. Pellentesque dignissim magna quis nisl lacinia
  //               lobortis.
  //             </div>
  //           }
  //           side="top"
  //         >
  //           <p
  //             className="max-w-sm text-sm text-gray-400 line-clamp-3 text-start overflow-hidden cursor-help"
  //             style={{ wordBreak: "break-word" }}
  //           >
  //             Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc
  //             auctor accumsan laoreet. Vivamus nec eros vitae nulla ultrices
  //             volutpat. Pellentesque dignissim magna quis nisl lacinia lobortis.
  //           </p>
  //         </Tooltip>
  //       </div>
  //     ),
  //     repair_location: "อาคารโรงโม่ 3 นาพรุ",
  //     status: "รออนุมัติเปิดใบแจ้งซ่อม",
  //   },
  // ];
  // Use original data with numeric IDs for display

  // const repairBuildingConstruct: RowData[] = originalData;

  // Handler for print
  const handlePrint = (id: string | number) => {
    if (typeof window !== "undefined") {
      window.print();
    } else {
      console.error("window is undefined, cannot print.");
    }
    console.log("HANDLE PRINT CLICKED :::", id);
  };

  // Handler for rating
  const handleRate = (id: string | number) => {
    setIsOpen(true);
  };

  // Handler for deleting
  const handleCancel = (id: string | number) => {
    setIsOpenCancel(true);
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
        search: search.search ?? "",
        project_id: search.project_id ?? "",
        serviceStatus_id: search.status ?? "",
        start_date: search.start_date ?? "",
        end_date: search.end_date ?? "",
      });

      const response = await callApi<ResponseRepairRecords>(
        `${API_BASE_URL}/v1/repair-building-construct/list?${query.toString()}`
      );
      const enrichedData = response.data.map((serviceRecords, index) => ({
        ...serviceRecords,
        id: (page - 1) * pageSize + index + 1,
      }));
      setServiceReccords(enrichedData);
      setData(enrichedData);
      setTotalCount(response.total);
      setLoading(false);
    },
    [refetchTrigger]
  );

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setSearch((prevData) => ({
      ...prevData,
      [name]:
        type === "radio"
          ? parseInt(value)
          : type === "checkbox"
          ? checked
            ? 1
            : 0
          : value,
    }));
  };

  const loadProjectOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/project-information`,
      "POST",
      {
        search: inputValue,
      }
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  const loadRepairStatusOptions = (
    inputValue: string,
    callback: (options: ReactSelectOption[]) => void
  ) => {
    callApi<ReactSelectOption[]>(
      `${API_BASE_URL}/v1/select/serviceStatus`,
      "POST",
      {
        search: inputValue,
        status: "1,2,3,4,5,8,10,13,14,15",
      }
    ).then((data) => {
      const options = data.map((item: any) => ({
        value: item.id,
        label: item.text,
      }));
      callback(options);
    });
  };

  const formatDateToGregorian = (date: dayjs.Dayjs) => {
    return date.format("YYYY-MM-DD");
  };

  return (
    <div className="p-4">
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ประเมินความพึงพอใจ
        </h4>
        {/* ดาวให้คะแนน */}
        <div className="mb-4 flex items-center justify-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              className="focus:outline-none"
            >
              <svg
                className={`h-8 w-8 transition-colors ${
                  (hover || rating) >= star
                    ? "text-yellow-400"
                    : "text-gray-300"
                }`}
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.176 3.617a1 1 0 00.95.69h3.8c.969 0 1.371 1.24.588 1.81l-3.073 2.234a1 1 0 00-.364 1.118l1.176 3.617c.3.921-.755 1.688-1.54 1.118l-3.073-2.234a1 1 0 00-1.176 0l-3.073 2.234c-.784.57-1.838-.197-1.539-1.118l1.175-3.617a1 1 0 00-.364-1.118L2.535 9.044c-.783-.57-.38-1.81.588-1.81h3.8a1 1 0 00.95-.69l1.176-3.617z" />
              </svg>
            </button>
          ))}
        </div>
        {/* กล่องความเห็น */}
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ความเห็นของผู้บริหาร..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => setIsOpen(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={isOpenCancel}
        onClose={() => setIsOpenCancel(false)}
        className="max-w-[584px] p-5 lg:p-8"
      >
        <h4 className="mb-6 text-lg font-medium text-gray-800 dark:text-white/90">
          ยกเลิก
        </h4>
        <p>เลขที่แจ้งซ่อม : JR6810080001</p>
        <p>วันที่แจ้ง : 08/10/2568 17:44</p>
        <p>ผู้ขอรับบริการ : นายคุปติกร ดำเนิน</p>
        <p>ตำแหน่ง : เจ้าหน้าที่</p>
        <p>แผนก : แผนก IT Development</p>
        <p>โทร : 0653911466</p>
        <br />
        {/* กล่องความเห็น */}
        <textarea
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2"
          rows={4}
          placeholder="ระบุเหตุผลที่ต้องการยกเลิก..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* ปุ่ม action */}
        <div className="flex justify-end gap-2">
          <button
            type="submit"
            onClick={() => setIsOpenCancel(false)}
            className="primary-root flex items-center rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 focus:outline-none"
          >
            บันทึก
          </button>
          <button
            type="button"
            onClick={() => setIsOpenCancel(false)}
            className="flex items-center rounded-lg border border-gray-300 bg-red-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
          >
            ยกเลิก
          </button>
        </div>
      </Modal>
      <PageBreadCrumb
        pageTitle="แจ้งซ่อมอาคารและก่อสร้าง"
        pageName={["งานซ่อมอาคารและก่อสร้าง", "แจ้งซ่อมอาคารและก่อสร้าง"]}
        paths={["", ""]}
      />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        {/* Search and Filter */}
        <div className="px-6 py-2 rounded-lg border shadow-sm bg-gray-50 border-gray-100 dark:bg-gray-800 text-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault(); // ป้องกันการ reload หน้า
              setRefetchTrigger((prev) => prev + 1); // ทำงานเหมือนปุ่มค้นหา
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label>ค้นหา</label>
                <Input
                  placeholder="ระบุเลขที่แจ้งซ่อม"
                  type="text"
                  name="search"
                  className="bg-white"
                  defaultValue={search.search || undefined}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label>โครงการ</label>
                <AsyncSelect<ReactSelectOption, false>
                  instanceId="repair-type-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadProjectOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      project_id: option?.value ?? null, // ใช้ null แทน undefined
                    }));
                    setSelectedOptionProject(option);
                  }}
                  value={selectedOptionProject}
                  placeholder="ทั้งหมด"
                  isClearable={true}
                  menuPortalTarget={
                    typeof window !== "undefined" ? document.body : null
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>
              <div>
                <label>สถานะ</label>
                <AsyncSelect<ReactSelectOption, false>
                  instanceId="repair-status-select"
                  cacheOptions
                  defaultOptions
                  loadOptions={loadRepairStatusOptions}
                  onChange={(option) => {
                    setSearch((prevParams) => ({
                      ...prevParams,
                      status: option?.value ?? null,
                    }));
                    setSelectedOptionRepairStatus(option);
                  }}
                  value={selectedOptionRepairStatus}
                  placeholder="ทั้งหมด"
                  isClearable={true}
                  menuPortalTarget={
                    typeof window !== "undefined" ? document.body : null
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              <DatepickerSearch
                key={`start-${resetKey}`}
                label="จากวันที่"
                defaultDate={search.start_date}
                formatCallback={formatDateToGregorian}
                onDateChange={(date) => {
                  setSearch((prevData) => ({
                    ...prevData,
                    start_date: date,
                  }));
                }}
                // autoComplete="off"
              />
              <DatepickerSearch
                key={`end-${resetKey}`}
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
              <div className="flex justify-end">
                <Button
                  size="sm"
                  type="submit"
                  className="mt-5 mr-2  primary-root"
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
                  className="mt-5 bg-orange-500 text-white hover:bg-orange-600"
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
        </div>
        {/* Search and Filter */}
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            onClick={() => router.push("/repair-building-construct/form/new")}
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
            เพิ่มรายการแจ้งซ่อม
          </Button>
        </div>
        รายการแจ้งซ่อม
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
                id: "ticket_no",
                label: "เลขที่แจ้งซ่อม",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value, row: RowData) => (
                  <a
                    href={`/repair-building-construct/view/${row.serviceReq_id}?mode=view&no=`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#0d6efd", textDecoration: "underline" }}
                  >
                    {value}
                  </a>
                ),
              },
              {
                id: "create_date",
                label: "วันที่แจ้งซ่อม",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (value) => <p>{value && `${value} น.`}</p>,
              },
              {
                id: "service_contact",
                label: "ผู้ขอรับบริการ",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (_, row: RowData) => {
                  const text = `${row.action_name}<br/>
                                        ตำแหน่ง ${row.positions || "-"}<br />
                                        <span style="color:#858585">แผนก ${
                                          row.department_name || "-"
                                        }</span><br />
                                        <span style="color:#858585">โทร. ${
                                          row.user_phone || "-"
                                        }</span>`;
                  return <div dangerouslySetInnerHTML={{ __html: text }} />;
                },
              },
              {
                id: "problem",
                label: "ปัญหาที่แจ้งซ่อม",
                align: "left",
                width: "200px",
                sortable: true,
                renderCell: (_, row) => {
                  const assignList = row.serviceReqList;

                  if (!Array.isArray(assignList) || assignList.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                    <div
                      style={{ minWidth: 200, maxWidth: 360, width: 360 }}
                      className="whitespace-normal break-words text-start"
                    >
                      {assignList.map((assign: ServiceReqList, idx: number) => {
                        const hasFiles =
                          Array.isArray(assign.FileData) &&
                          assign.FileData.length > 0;
                        const detailText = assign.problem_detail ?? "";

                        return (
                          <div key={idx} className="mb-2">
                            {/* บรรทัดแรก: รหัส | อุปกรณ์ + คลิปถ้ามีไฟล์ */}
                            <span
                              className="text-cyan-600"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              {assign.xVehicleID_c} | {assign.EquipDescription}
                              {hasFiles ? (
                                <FontAwesomeIcon
                                  icon={faPaperclip}
                                  className="w-4 h-4"
                                />
                              ) : null}
                            </span>

                            {/* บรรทัดสอง: แผนก : <department_name> (ใช้ข้อมูลจาก row) */}
                            {row.department_name && (
                              <div className="text-gray-700">
                                แผนก : {row.department_name}
                              </div>
                            )}

                            {/* รายละเอียดปัญหา แบบ tooltip + line-clamp-3 */}
                            {detailText ? (
                              <Tooltip
                                side="top"
                                content={
                                  <div className="text-sm">{detailText}</div>
                                }
                              >
                                <p
                                  className="max-w-sm text-sm text-gray-400 line-clamp-3 text-start overflow-hidden cursor-help"
                                  style={{ wordBreak: "break-word" }}
                                >
                                  {detailText}
                                </p>
                              </Tooltip>
                            ) : (
                              <p className="text-sm text-gray-400">-</p>
                            )}

                            {/* คั่นรายการ เมื่อไม่ใช่อันสุดท้าย */}
                            {idx < assignList.length - 1 && (
                              <hr className="my-2 border-t border-gray-200" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                },
              },
              {
                id: "repair_location",
                label: "สถานที่",
                align: "center",
                sortable: true,
                renderCell: (_, row) => {
                  const assignList = row.serviceReqList;

                  if (!Array.isArray(assignList) || assignList.length === 0) {
                    return <span>-</span>;
                  }

                  return (
                    <div
                      style={{ minWidth: 50, maxWidth: 200, width: 100 }}
                      className="whitespace-normal break-words text-center"
                    >
                      {assignList.map((assign: ServiceReqList, idx: number) => (
                        <div key={idx} className="mb-1">
                          {assign.EquipDescription ?? "-"}
                        </div>
                      ))}
                    </div>
                  );
                },
              },
              {
                id: "status",
                label: "สถานะ",
                align: "center",
                sortable: true,
                renderCell: (value) => (
                  <StatusServiceBadge status={value as string} />
                ),
              },
              {
                id: "actions",
                label: "ดำเนินการ",
                align: "center",
                nowrap: true,
                sortable: false,
                renderCell: (_, row) =>
                  row.status === "ดำเนินการเสร็จแล้ว" ? (
                    <TableActions
                      id={row.serviceReq_id} // Encrypt the ID for security in URLs
                      viewHref={
                        read_p ? "/repair-service-records/view" : undefined
                      }
                      onPrint={update_p ? (id) => handlePrint(id) : undefined}
                      onRate={update_p ? (id) => handleRate(id) : undefined}
                    />
                  ) : (
                    <TableActions
                      id={row.serviceReq_id} // Encrypt the ID for security in URLs
                      viewHref={
                        read_p ? "/repair-building-construct/view" : undefined
                      }
                      editHref={
                        update_p ? "/repair-building-construct/form" : undefined
                      }
                      onPrint={update_p ? (id) => handlePrint(id) : undefined}
                      onCancel={update_p ? (id) => handleCancel(id) : undefined}
                    />
                  ),
              },
            ]}
            data={serviceReccords}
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
