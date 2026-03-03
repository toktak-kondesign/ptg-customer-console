"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/modal";
import DataTable, { type Column, type RowData } from "@/components/ui/table/DataTableApi";
import { numberFormat } from "highcharts";
import {
    buildCSAlertCustomerFromRow,
    buildCSAlertVehicleFromRow,
} from "@/components/customerService/cs_alert/csAlertDescriptionMock";
import { fetchCSAlertDetail, type CSAlertDetailResponse } from "@/services/csAlertDetailApi";
import { fetchVehicleReceiptHistoryList } from "@/services/csAlertHistoryApi";
import Button from "@/components/ui/button/Button";

type CSAlertDescriptionModalProps = {
    isOpen: boolean;
    onClose: () => void;
    row: RowData | null;
    runningNo: number | null;
};

type VehicleViewModel = {
    vehicleId: string;
    equipmentDescription: string;
    brand?: string;
    model?: string;
    carType?: string;
    fuelType?: string;
    color?: string;
    equipId?: string;
    equipTypeCode?: string;
    currentMileage?: number;
    nextMileage?: number;
    lastServiceDate?: string;
    nextServiceDate?: string;
};

type CustomerViewModel = {
    customerName: string;
    customerCode?: string;
    customerPhone?: string;
    customerEmail?: string;
};

const Field: React.FC<{ label: string; value?: React.ReactNode }> = ({ label, value }) => (
    <div className="rounded-lg border border-gray-100 bg-gray-50/60 px-2.5 py-1.5 dark:border-gray-800 dark:bg-gray-800/20">
        <div className="text-[10px] font-medium tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
        <div className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-gray-100">{value ?? "-"}</div>
    </div>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="text-sm font-semibold tracking-tight text-gray-900 dark:text-gray-100">{children}</div>
);

function formatMileage(mileage?: number) {
    if (typeof mileage !== "number") return "-";
    return `${numberFormat(mileage, 0)} กม.`;
}

function formatCurrency(amount: number) {
    if (Number.isNaN(amount)) return "-";
    return new Intl.NumberFormat("th-TH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

type ServiceStatus = 1 | 2 | 3 | 4 | 5;

const statusDisplayMap: Record<ServiceStatus, { label: string; className: string }> = {
    1: { label: "บันทึกร่าง", className: "bg-gray-100 text-gray-700" },
    2: { label: "รับรถ", className: "bg-blue-100 text-blue-700" },
    3: { label: "อนุมัติส่งซ่อม", className: "bg-amber-100 text-amber-700" },
    4: { label: "ปิดงาน", className: "bg-green-100 text-green-700" },
    5: { label: "ยกเลิก", className: "bg-red-100 text-red-600" },
};

function parseQuotationItems(quotation: string): string[] {
    if (!quotation) return [];
    try {
        const decoded = quotation.replace(/&quot;/g, '"');
        const json = JSON.parse(decoded);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return json.order_list?.filter((item: any) => item.checked).map((item: any) => item.label) || [];
    } catch {
        return [];
    }
}

export default function CSAlertDescriptionModal({
    isOpen,
    onClose,
    row,
    runningNo,
}: CSAlertDescriptionModalProps) {
    const fallbackVehicle = useMemo(() => (row ? buildCSAlertVehicleFromRow(row) : null), [row]);
    const fallbackCustomer = useMemo(() => (row ? buildCSAlertCustomerFromRow(row) : null), [row]);

    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState<string>("");
    const [detail, setDetail] = useState<CSAlertDetailResponse | null>(null);

    const [historyRows, setHistoryRows] = useState<RowData[]>([]);
    const [historyTotal, setHistoryTotal] = useState(0);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState<string>("");

    const [isQuotationModalOpen, setIsQuotationModalOpen] = useState(false);
    const [quotationModalItems, setQuotationModalItems] = useState<string[]>([]);

    const historyKey = useMemo(() => {
        if (!runningNo) return "cs-alert-history-none";
        return `cs-alert-history-${String(runningNo)}`;
    }, [runningNo]);

    useEffect(() => {
        if (!isOpen || !runningNo) {
            setDetail(null);
            setDetailError("");
            setDetailLoading(false);
            return;
        }

        let alive = true;
        setDetailLoading(true);
        setDetailError("");
        fetchCSAlertDetail(runningNo)
            .then((res) => {
                if (!alive) return;
                setDetail(res);
            })
            .catch((err) => {
                console.error("Error fetching cs alert detail:", err);
                if (!alive) return;
                setDetail(null);
                setDetailError("ไม่สามารถดึงข้อมูลรายละเอียดได้");
            })
            .finally(() => {
                if (!alive) return;
                setDetailLoading(false);
            });

        return () => {
            alive = false;
        };
    }, [isOpen, runningNo]);

    const vehicle: VehicleViewModel | null = useMemo(() => {
        if (detail?.Equipment) {
            return {
                vehicleId: detail.Equipment.xVehicleID_c || "-",
                equipmentDescription: detail.Equipment.Description || "-",
                brand: detail.Equipment.xBrand_c || detail.Equipment.Brand || "-",
                currentMileage: fallbackVehicle?.currentMileage,
                nextMileage: fallbackVehicle?.nextMileage,
                lastServiceDate: fallbackVehicle?.lastServiceDate,
                nextServiceDate: fallbackVehicle?.nextServiceDate,
                color: detail.Equipment.color_name,
                fuelType: detail.Equipment.type_name,
                carType: detail.Equipment.carType_name,
                model: detail.Equipment.Model,
                equipTypeCode: detail.Equipment.equipType_code,
                equipId: detail.Equipment.EquipID,
            };
        }

        if (!fallbackVehicle) return null;
        return {
            ...fallbackVehicle,
            color: "-",
            fuelType: "-",
            carType: "-",
            model: "-",
            equipTypeCode: "-",
            equipId: row?.EquipID ? String(row.EquipID) : "-",
        };
    }, [detail, fallbackVehicle, row]);

    const customer: CustomerViewModel | null = useMemo(() => {
        if (detail?.Customer) {
            return {
                customerName: detail.Customer.posCustomer_name || "-",
                customerCode: detail.Customer.posCustomer_code || "-",
                customerPhone: detail.Customer.posCustomer_phone || "-",
                customerEmail: detail.Customer.posCustomer_email || "-",
            };
        }
        return fallbackCustomer
            ? {
                customerName: fallbackCustomer.customerName,
                customerCode: fallbackCustomer.customerCode,
                customerPhone: fallbackCustomer.customerPhone,
                customerEmail: fallbackCustomer.customerEmail,
            }
            : null;
    }, [detail, fallbackCustomer]);

    const handleOpenQuotationModal = useCallback((items: string[]) => {
        setQuotationModalItems(items);
        setIsQuotationModalOpen(true);
    }, []);

    const historyColumns: Column[] = useMemo(
        () => [
            {
                id: "index",
                label: "ลำดับ",
                align: "center",
                width: "50px",
                renderCell: (_value, _row, rowNumber) => (
                    <span className="font-medium">{rowNumber ?? "-"}</span>
                ),
            },
            {
                id: "csTicket_no",
                label: "เลขที่ใบรับรถ",
                align: "left",
                nowrap: true,
                sortable: true,
                renderCell: (_value, row) => (
                    <div className="space-y-1">
                        <span className="font-semibold text-gray-900 dark:text-gray-100">{row.csTicket_no || "-"}</span>
                        {row.quotation_id != null && row.quotation_id !== "" && (
                            <div className="flex items-center gap-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-700">
                                    QT: {row.quotation_id}
                                </span>
                            </div>
                        )}
                    </div>
                ),
            },
            {
                id: "csServiceReq_date_th",
                sortField: "csServiceReq_date",
                label: "วันที่เข้ารับบริการ",
                align: "center",
                nowrap: true,
                sortable: true,
                renderCell: (value) => <span className="whitespace-nowrap">{value ?? "-"}</span>,
            },
            {
                id: "nextservicedate_th",
                label: "กำหนดครั้งถัดไป",
                align: "center",
                nowrap: true,
                sortable: true,
                renderCell: (value) => <span className="whitespace-nowrap">{value ?? "-"}</span>,
            },
            {
                id: "xVehicleID_c",
                label: "ข้อมูลรถ",
                align: "left",
                nowrap: true,
                renderCell: (_value, row) => (
                    <div className="space-y-0.5">
                        <div className="font-medium text-gray-900 dark:text-gray-100">{row.xVehicleID_c || "-"}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                            {row.EquipDescription || "-"} / {row.Brand || "-"} / {row.xBrand_c || "-"}
                        </div>
                    </div>
                ),
            },
            {
                id: "quotation",
                label: "ข้อมูลการสั่งซ่อม",
                align: "left",
                nowrap: true,
                renderCell: (value) => {
                    if (!value) return <div className="text-sm text-gray-700 dark:text-gray-300">-</div>;
                    const items = parseQuotationItems(value as string);
                    if (items.length === 0) return <div className="text-sm text-gray-700 dark:text-gray-300">-</div>;
                    const displayItems = items.slice(0, 3);
                    const hasMore = items.length > 3;
                    return (
                        <div className="text-sm text-gray-700 dark:text-gray-300">
                            {displayItems.map((item, idx) => (
                                <div key={idx}>• {item}</div>
                            ))}
                            {hasMore && (
                                <button
                                    type="button"
                                    className="text-blue-600 hover:text-blue-800 hover:underline text-xs mt-1 cursor-pointer"
                                    onClick={() => handleOpenQuotationModal(items)}
                                >
                                    ...ดูทั้งหมด ({items.length} รายการ)
                                </button>
                            )}
                        </div>
                    );
                },
            },
            {
                id: "total_amount",
                label: "จำนวนเงินรวม(บาท)",
                align: "right",
                nowrap: true,
                sortable: true,
                renderCell: (value) => (
                    <span className="font-semibold text-gray-900 dark:text-gray-100">{formatCurrency(Number(value))}</span>
                ),
            },
            {
                id: "serviceStatus_name",
                label: "สถานะ",
                align: "center",
                nowrap: true,
                renderCell: (value, row) => {
                    const config = statusDisplayMap[row.csServiceReqStatus_id as ServiceStatus] ?? {
                        label: String(value),
                        className: "bg-gray-100 text-gray-600",
                    };
                    return (
                        <>
                            {row.ticket_no != null && row.ticket_no !== "" && (
                                <div className="flex items-center gap-1 mb-1">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-700">
                                        {row.ticket_no}
                                    </span>
                                </div>
                            )}
                            <span
                                className={`px-2 py-1 rounded-full block text-xs font-semibold whitespace-nowrap ${config.className}`}
                            >
                                {config.label}
                            </span>
                        </>
                    );
                },
            },
            {
                id: "action_name",
                label: "ผู้ออกใบรับรถ",
                align: "left",
                nowrap: true,
                renderCell: (value) => <span className="text-sm text-gray-800 dark:text-gray-200">{value || "-"}</span>,
            },
        ],
        [handleOpenQuotationModal],
    );

    const fetchHistory = useCallback(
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
            if (!runningNo) {
                setHistoryRows([]);
                setHistoryTotal(0);
                return;
            }
            setHistoryLoading(true);
            setHistoryError("");
            try {
                const response = await fetchVehicleReceiptHistoryList({
                    running_no: runningNo,
                    page,
                    perPage: pageSize,
                    order: sortColumn ?? "running_no",
                    sort: sortDirection,
                });

                const enriched = (response.data ?? []).map((item, index) => ({
                    ...item,
                    id: (page - 1) * pageSize + index + 1,
                }));

                setHistoryRows(enriched);
                setHistoryTotal(response.total ?? enriched.length);
            } catch (error) {
                console.error("Error fetching cs alert service history:", error);
                setHistoryRows([]);
                setHistoryTotal(0);
                setHistoryError("ไม่สามารถดึงประวัติการเข้ารับบริการได้");
            } finally {
                setHistoryLoading(false);
            }
        },
        [runningNo],
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            className="max-w-[95vw] w-[calc(100%-2rem)] p-0 overflow-hidden shadow-2xl"
        >
            <div className="border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900 lg:px-8">
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <div className="text-lg font-semibold tracking-tight text-gray-900 dark:text-gray-100">
                            รายละเอียดการแจ้งเตือน
                        </div>
                        <div className="mt-1 truncate text-sm text-gray-600 dark:text-gray-300">
                            {vehicle ? (
                                <>
                                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                                        {vehicle.vehicleId}
                                    </span>
                                    <span className="mx-2 text-gray-300 dark:text-gray-700">|</span>
                                    <span>{vehicle.equipmentDescription}</span>
                                </>
                            ) : (
                                "-"
                            )}
                        </div>
                        {(detailLoading || detailError) && (
                            <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                {detailLoading ? "กำลังโหลดรายละเอียด..." : detailError}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="max-h-[calc(100vh-10rem)] overflow-y-auto space-y-3 bg-white px-5 py-4 dark:bg-gray-900 lg:px-8">
                <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                    <SectionTitle>ข้อมูลลูกค้า</SectionTitle>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <Field label="ชื่อลูกค้า" value={customer?.customerName} />
                        <Field label="รหัสลูกค้า" value={customer?.customerCode ?? "-"} />
                        <Field label="เบอร์โทร" value={customer?.customerPhone ?? "-"} />
                        <Field label="อีเมล" value={customer?.customerEmail ?? "-"} />
                    </div>
                </div>
                <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                    <SectionTitle>ข้อมูลรถ</SectionTitle>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                        <Field label="เลขรถ/ทะเบียน" value={vehicle?.vehicleId} />
                        <Field label="ยี่ห้อ" value={vehicle?.brand ?? "-"} />
                        <Field label="รุ่น" value={vehicle?.model ?? "-"} />
                        <Field label="ประเภท" value={vehicle?.carType ?? "-"} />
                        <Field label="เชื้อเพลิง" value={vehicle?.fuelType ?? "-"} />
                        <Field label="สี" value={vehicle?.color ?? "-"} />
                        <Field label="EquipID" value={vehicle?.equipId ?? "-"} />
                        <Field label="Equip Type" value={vehicle?.equipTypeCode ?? "-"} />
                        <Field label="เลขไมล์ปัจจุบัน" value={formatMileage(vehicle?.currentMileage)} />
                        <Field label="เลขไมล์นัดหมาย" value={formatMileage(vehicle?.nextMileage)} />
                        <Field label="บริการล่าสุด" value={vehicle?.lastServiceDate ?? "-"} />
                        <Field label="นัดหมายครั้งถัดไป" value={vehicle?.nextServiceDate ?? "-"} />
                    </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                    <SectionTitle>ประวัติการเข้ารับบริการ</SectionTitle>
                    <div className="mt-2 overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
                        <DataTable
                            key={historyKey}
                            id="cs-alert-history-table"
                            className="w-full text-sm"
                            columns={historyColumns}
                            data={historyRows}
                            hasPagination={true}
                            onFetchData={fetchHistory}
                            totalCount={historyTotal}
                            isLoading={historyLoading}
                            emptyMessage={historyError || "ไม่พบประวัติ"}
                            initialPageSize={5}
                            pageSizeOptions={[5, 10, 25]}
                            defaultSortColumn="csServiceReq_date_th"
                            defaultSortDirection="desc"
                            withBorders={true}
                            stateSave={false}
                        />
                    </div>
                </div>
            </div>

            {/* Quotation Modal */}
            <Modal
                isOpen={isQuotationModalOpen}
                onClose={() => setIsQuotationModalOpen(false)}
                className="max-w-[580px] m-4"
            >
                <div className="relative w-full bg-white no-scrollbar rounded-3xl dark:bg-gray-900 overflow-hidden">
                    {/* Header - Invoice style */}
                    <div className="relative bg-white dark:bg-gray-900 px-8 pt-6 pb-4">
                        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#1B3A5C] to-[#2E5A88]"></div>
                        <div className="flex items-start justify-between">
                            <div>
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1B3A5C]">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.049.58.025 1.194-.14 1.743" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h4 className="text-base font-bold text-[#1B3A5C] dark:text-blue-300 tracking-tight">รายการแจ้งซ่อม</h4>
                                        <p className="text-[10px] text-gray-400 dark:text-gray-500 font-medium tracking-widest uppercase">Service Order</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="mx-8">
                        <div className="h-px bg-gradient-to-r from-[#1B3A5C]/20 via-[#1B3A5C]/40 to-[#1B3A5C]/20"></div>
                    </div>

                    {/* Table */}
                    <div className="px-8 py-4">
                        {/* Table Header */}
                        <div className="grid grid-cols-[48px_1fr] bg-[#D6DFE8] dark:bg-gray-800 rounded-t-lg overflow-hidden">
                            <div className="px-3 py-2.5 text-center">
                                <span className="text-[11px] font-bold text-[#1B3A5C] dark:text-gray-300 uppercase tracking-wider">#</span>
                            </div>
                            <div className="px-4 py-2.5">
                                <span className="text-[11px] font-bold text-[#1B3A5C] dark:text-gray-300 uppercase tracking-wider">รายละเอียด</span>
                            </div>
                        </div>

                        {/* Table Body */}
                        <div className="max-h-[340px] overflow-y-auto border-x border-gray-200 dark:border-gray-700">
                            {quotationModalItems.map((item, idx) => (
                                <div
                                    key={idx}
                                    className={`grid grid-cols-[48px_1fr] items-center border-b border-gray-100 dark:border-gray-800 transition-colors hover:bg-blue-50/40 dark:hover:bg-gray-800/40 ${idx % 2 === 0
                                        ? "bg-white dark:bg-gray-900"
                                        : "bg-gray-50/60 dark:bg-gray-800/20"
                                        }`}
                                >
                                    <div className="px-3 py-3 text-center">
                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{idx + 1}</span>
                                    </div>
                                    <div className="px-4 py-3">
                                        <span className="text-sm text-gray-800 dark:text-gray-200">{item}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Table Footer - Total */}
                        <div className="grid grid-cols-[48px_1fr] bg-[#D6DFE8] dark:bg-gray-800 rounded-b-lg overflow-hidden">
                            <div className="px-3 py-2.5"></div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                                <span className="text-xs font-bold text-[#1B3A5C] dark:text-gray-300 uppercase tracking-wide">จำนวนทั้งหมด</span>
                                <span className="text-sm font-extrabold text-[#1B3A5C] dark:text-blue-300">{quotationModalItems.length} รายการ</span>
                            </div>
                        </div>
                    </div>

                    {/* Footer bar */}
                    <div className="mt-2 bg-[#1B3A5C] px-8 py-3 flex items-center justify-between">
                        <span className="text-[10px] text-blue-200/70 tracking-wide"></span>
                        <Button
                            size="sm"
                            className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs px-4"
                            onClick={() => setIsQuotationModalOpen(false)}
                        >
                            ปิด
                        </Button>
                    </div>
                </div>
            </Modal>
        </Modal>
    );
}
