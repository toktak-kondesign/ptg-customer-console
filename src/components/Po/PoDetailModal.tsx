"use client";

import React from "react";
import { Button, Empty, Input, Modal, QRCode, Spin, Table, Tag, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  BankOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CloseOutlined,
  DeleteOutlined,
  DollarOutlined,
  EyeOutlined,
  FileTextOutlined,
  PrinterOutlined,
  ShoppingCartOutlined,
  UserOutlined,
} from "@ant-design/icons";
import type { PtgPoDetail, PtgPoDetailItem } from "@/types/erp";
import { COMPANIES } from "@/constants/companies";
import { useAuth } from "@/context/auth/AuthContext";
import {
  cancelAdminPoRequestService,
  getPtgPoDetailService,
} from "@/services/poService";
import {
  PurchaseOrderPrintPreviewModal,
  type PurchaseOrderPaperSize,
} from "@/components/Po/PurchaseOrderPrintPreviewModal";
import { RelatedPoDocuments } from "@/components/Po/RelatedPoDocuments";
import { formatPoItemClass, getPoStockTag, getPurchaseReasonLabel } from "@/utils/poItemDisplayUtils";

interface PoDetailModalProps {
  open: boolean;
  poRequestId?: string | null;
  poNumber: string | null;
  onCancelled?: (releasedItemIds: number[]) => void;
  onClose: () => void;
}

interface StatusMeta {
  color: "gold" | "green" | "red";
  label: string;
}

type TimelineState = "complete" | "current" | "pending";

interface PurchaseTimelineItem {
  title: string;
  date: string;
  details: string[];
  state: TimelineState;
}

interface AdminCancellationActor {
  personCode: string;
  personName: string;
}

const tableHeaderStyle: React.CSSProperties = {
  background: "#020617",
  borderBottom: 0,
  color: "#f8fafc",
  fontSize: 12,
  fontWeight: 800,
  whiteSpace: "nowrap",
};

function formatDateTime(value: string | null, hoursOffset = 0): string {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  if (hoursOffset !== 0) {
    date.setHours(date.getHours() + hoursOffset);
  }

  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDate(value: string | null): string {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("th-TH", { dateStyle: "long" }).format(date);
}

function formatAmount(value: number | null): string {
  return typeof value === "number"
    ? value.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "0.00";
}

function formatQuantity(value: number | null): string {
  return typeof value === "number" ? value.toLocaleString("th-TH") : "-";
}

function getCompanyName(companyCode: string | null): string {
  const normalizedCompanyCode = companyCode?.trim().toUpperCase();
  if (!normalizedCompanyCode) return "-";

  return COMPANIES.find((company) => company.code.toUpperCase() === normalizedCompanyCode)?.nameTh
    ?? companyCode
    ?? "-";
}

function getStatusMeta(statusId: number | null): StatusMeta {
  if ([2, 4, 7, 8].includes(statusId ?? -1)) return { color: "red", label: "ยกเลิก" };
  if (statusId === 5) return { color: "green", label: "อนุมัติแล้ว" };
  return { color: "gold", label: "รอ ผจก.ฝ่ายอนุมัติ" };
}

function HeaderStat({
  icon,
  label,
  value,
  className = "",
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex min-h-24 items-center gap-3 rounded-md border border-white/15 bg-white/10 px-4 py-3 text-white ${className}`}>
      <div className="flex-shrink-0 text-2xl text-emerald-300">{icon}</div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-300">{label}</div>
        <div className="mt-1 text-base font-black leading-tight text-white">{value}</div>
      </div>
    </div>
  );
}

function DetailField({
  icon,
  label,
  value,
  accentClassName,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accentClassName: string;
}) {
  return (
    <div className="flex min-w-0 gap-3">
      <div className={`pt-0.5 text-xl ${accentClassName}`}>{icon}</div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-400">{label}</div>
        <div className="mt-1 break-words text-base font-black text-slate-800">{value}</div>
      </div>
    </div>
  );
}

function PurchaseTimeline({ poDetail }: { poDetail: PtgPoDetail }) {
  const isCancelled = [2, 4, 7, 8].includes(poDetail.status_id ?? -1);
  const approverLabel =
    poDetail.reportTo_positionName?.trim() ||
    (poDetail.orgUnitName ? `ผู้จัดการ${poDetail.orgUnitName}` : "ผู้จัดการฝ่าย");
  const rawTimeline: Array<Omit<PurchaseTimelineItem, "state"> & { completed: boolean }> = [
    {
      title: "สร้างใบจัดซื้อเรียบร้อย",
      date: formatDateTime(poDetail.create_date, -7),
      details: [
        `โดย: ${poDetail.create_personName ?? "-"}`,
      ],
      completed: Boolean(poDetail.create_date),
    },
    {
      title: Boolean(poDetail.approve_date) ? `${approverLabel}อนุมัติ` : `รอ${approverLabel}อนุมัติ`,
      date: formatDateTime(poDetail.approve_date),
      details: [`ผู้อนุมัติ: ${poDetail.approve_by_personName ?? "-"}`],
      completed: Boolean(poDetail.approve_date),
    },
    {
      title: Boolean(poDetail.approve_date2) ? "MD อนุมัติ" : "รอ MD อนุมัติ",
      date: formatDateTime(poDetail.approve_date2),
      details: [`ผู้อนุมัติ: ${poDetail.approve_by_personName2 ?? "-"}`],
      completed: Boolean(poDetail.approve_date2),
    },
    {
      title: "สร้าง PO (ใน Epicor)",
      date: formatDateTime(poDetail.approve_date3),
      details: [
        `เลขที่ PO: ${poDetail.refPoNumber_Epicor ?? "-"}`,
        `ผู้ทำรายการ: ${poDetail.approve_by_personName3 ?? "-"}`,
      ],
      completed: Boolean(poDetail.approve_date3),
    },
    {
      title: "สโตร์รับสินค้าแล้ว",
      date: formatDateTime(poDetail.approve_date4),
      details: [`ผู้รับสินค้า: ${poDetail.approve_by_personName4 ?? "-"}`],
      completed: Boolean(poDetail.approve_date4),
    },
    {
      title: "Post บัญชีแล้ว",
      date: formatDateTime(poDetail.approve_date5),
      details: [`ผู้ดำเนินการ: ${poDetail.approve_by_personName5 ?? "-"}`],
      completed: Boolean(poDetail.approve_date5),
    },
    {
      title: "ส่งใบโอนเงินแล้ว",
      date: formatDateTime(poDetail.approve_date6),
      details: [`ผู้ดำเนินการ: ${poDetail.approve_by_personName6 ?? "-"}`],
      completed: Boolean(poDetail.approve_date6),
    },
  ];
  const currentTimelineIndex = isCancelled
    ? -1
    : rawTimeline.findIndex(item => !item.completed);
  const timeline: PurchaseTimelineItem[] = rawTimeline.map((item, index) => ({
    title: item.title,
    date: item.date,
    details: item.details,
    state: item.completed ? "complete" : index === currentTimelineIndex ? "current" : "pending",
  }));

  return (
    <section className="mt-6 border-t border-slate-200 pt-6" aria-labelledby="po-timeline-title">
      <div className="mb-5 flex items-center gap-2 text-lg font-black text-[#17365d]">
        <ClockCircleOutlined />
        <h3 id="po-timeline-title" className="m-0 text-lg font-black">สถานะการดำเนินการ</h3>
      </div>

      <div className="overflow-x-auto pb-2">
        <ol className="m-0 flex min-w-[1200px] list-none items-start p-0">
          {timeline.map((item, index) => {
            const isLast = index === timeline.length - 1;
            const stateClasses: Record<TimelineState, { node: string; iconColor: string; title: string; line: string }> = {
              complete: {
                node: "border-emerald-600 bg-emerald-50",
                iconColor: "#047857",
                title: "text-emerald-800",
                line: "bg-emerald-600",
              },
              current: {
                node: "border-yellow-500 bg-yellow-50",
                iconColor: "#a16207",
                title: "text-yellow-700",
                line: "bg-slate-200",
              },
              pending: {
                node: "border-slate-300 bg-white",
                iconColor: "#94a3b8",
                title: "text-slate-600",
                line: "bg-slate-200",
              },
            };
            const state = stateClasses[item.state];

            return (
              <li key={item.title} className="relative min-w-0 flex-1 px-2 first:pl-0 last:pr-0">
                {!isLast && <span aria-hidden className={`absolute left-1/2 top-[17px] -right-1/2 h-0.5 ${state.line}`} />}
                <span className={`relative z-10 mx-auto flex h-9 w-9 items-center justify-center rounded-full border-2 ${state.node}`}>
                  {item.state === "complete"
                    ? <CheckCircleFilled className="text-base" style={{ color: state.iconColor }} />
                    : <ClockCircleOutlined className="text-base" style={{ color: state.iconColor }} />}
                </span>
                <div className="min-w-0 pt-3 text-center">
                  <div className="text-xs font-semibold text-slate-500">{item.date}</div>
                  <div className={`mt-1 text-base font-black ${state.title}`}>{item.title}</div>
                  <div className="mt-1.5 space-y-1 text-sm text-slate-500">
                    {item.details.map(detail => <span key={detail}>{detail}</span>)}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

const itemColumns: ColumnsType<PtgPoDetailItem> = [
  {
    title: "ลำดับ",
    dataIndex: "CreateLine",
    width: 54,
    align: "center",
    onHeaderCell: () => ({ style: tableHeaderStyle }),
    render: (value: number | null, _record, index: number) => (
      <span className="font-bold">
        {value ?? index + 1}
      </span>
    ),
  },
  {
    title: "รายการสินค้า",
    key: "product",
    width: 270,
    onHeaderCell: () => ({ style: tableHeaderStyle }),
    render: (_value, item) => (
      <div className="min-w-0">
        <div className="font-mono text-xs font-black text-slate-700">{item.partNum}</div>
        <div className="mt-1 break-words text-sm font-bold text-slate-900">{item.partDescription}</div>
        {item.remark && <div className="mt-1 line-clamp-1 text-xs text-slate-400">หมายเหตุ: {item.remark}</div>}
      </div>
    ),
  },
  {
    title: "ผู้ขาย",
    key: "supplier",
    width: 210,
    onHeaderCell: () => ({ style: tableHeaderStyle }),
    render: (_value, item) => (
      <div className="min-w-0">
        <div className="truncate text-sm font-bold text-slate-800">{item.supplierName ?? "-"}</div>
        {item.supplierId && <div className="mt-0.5 font-mono text-xs text-slate-500">{item.supplierId}</div>}
      </div>
    ),
  },
  {
    title: "ประเภท",
    key: "reason",
    width: 140,
    onHeaderCell: () => ({ style: tableHeaderStyle }),
    render: (_value, item) => {
      const stockTag = getPoStockTag(item.reason, item.POType);

      return (
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-800">{getPurchaseReasonLabel(item.reason)}</div>
          {stockTag && (
            <Tag color={stockTag.isStock ? "green" : "orange"} className="mt-1 text-xs">
              {stockTag.label}
            </Tag>
          )}
        </div>
      );
    },
  },
  {
    title: "จำนวน",
    dataIndex: "poQty",
    width: 104,
    align: "right",
    onHeaderCell: () => ({ style: tableHeaderStyle }),
    render: (value: number | null) => <span className="font-black text-slate-800">{formatQuantity(value)}</span>,
  },
  {
    title: "หน่วย",
    key: "unit",
    width: 125,
    align: "center",
    onHeaderCell: () => ({ style: tableHeaderStyle }),
    render: (_value, item) => <span className="text-xs font-semibold text-slate-600">{item.uomDesc ?? item.poUnit ?? "-"}</span>,
  },
  {
    title: "ราคา/หน่วย",
    dataIndex: "poPrice",
    width: 125,
    align: "right",
    onHeaderCell: () => ({ style: tableHeaderStyle }),
    render: (value: number | null) => <span className="font-semibold text-slate-700">{formatAmount(value)}</span>,
  },
  {
    title: "ราคารวม",
    dataIndex: "poTotal",
    width: 125,
    align: "right",
    onHeaderCell: () => ({ style: tableHeaderStyle }),
    render: (value: number | null) => <span className="font-black text-blue-700">{formatAmount(value)}</span>,
  },
  {
    title: "Class",
    key: "class",
    width: 180,
    onHeaderCell: () => ({ style: tableHeaderStyle }),
    render: (_value, item) => (
      <span className="break-words text-xs font-semibold text-slate-600">
        {formatPoItemClass(item.classID, item.className)}
      </span>
    ),
  },
  {
    title: "คลังสินค้า",
    key: "warehouse",
    width: 200,
    onHeaderCell: () => ({
      className: "forceLastThBg",
      style: { ...tableHeaderStyle, "--force-bg": "#020617" } as React.CSSProperties,
    }),
    render: (_value, item) => (
      <div className="min-w-0 text-xs">
        <div className="truncate font-bold text-slate-700">
          คลังหลัก: {item.wareHouseName ?? item.wareHouseCode ?? "-"}
        </div>
        {(item.subWarehouseName || item.subWarehouse) && (
          <div className="mt-0.5 truncate text-slate-500">
            คลังย่อย: {item.subWarehouseName ?? item.subWarehouse}
          </div>
        )}
      </div>
    ),
  },
];

export function PoDetailModal({ open, poRequestId, poNumber, onCancelled, onClose }: PoDetailModalProps) {
  const { user } = useAuth();
  const [poDetail, setPoDetail] = React.useState<PtgPoDetail | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [printPreviewSize, setPrintPreviewSize] = React.useState<PurchaseOrderPaperSize | null>(null);
  const [cancelConfirmOpen, setCancelConfirmOpen] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");
  const [cancelReasonError, setCancelReasonError] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const loadPoDetail = React.useCallback(async () => {
    const targetPoNumber = poNumber?.trim();
    if (!targetPoNumber) return;

    setLoading(true);
    setError(null);
    setPoDetail(null);

    const result = await getPtgPoDetailService(targetPoNumber);
    if (result.success && result.data) {
      setPoDetail(result.data);
    } else {
      setError(result.error ?? "ไม่สามารถโหลดรายละเอียด PO ได้");
    }

    setLoading(false);
  }, [poNumber]);

  React.useEffect(() => {
    if (!open) {
      setPoDetail(null);
      setError(null);
      return;
    }

    if (!poNumber?.trim()) return;

    const timer = window.setTimeout(() => {
      void loadPoDetail();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadPoDetail, open, poNumber]);

  const pendingItems = poDetail?.items.filter(item => item.status_approve === 2) ?? [];
  const readyItems = poDetail?.items.filter(item => item.status_approve !== 2) ?? [];
  const pendingTotal = pendingItems.reduce((total, item) => total + (item.poTotal ?? 0), 0);
  const readyTotal = readyItems.reduce((total, item) => total + (item.poTotal ?? 0), 0);
  const status = getStatusMeta(poDetail?.status_id ?? null);
  const companyName = getCompanyName(poDetail?.company_code ?? null);
  const handlePrintPoDetail = (paperSize: PurchaseOrderPaperSize) => setPrintPreviewSize(paperSize);
  const canCancelPo = Boolean(
    poDetail
    && ![2, 4, 7, 8].includes(poDetail.status_id ?? -1)
    && poDetail.step_done !== null
    && poDetail.step_done < 5
  );

  const closeCancelConfirm = () => {
    if (cancelling) return;
    setCancelConfirmOpen(false);
    setCancelReason("");
    setCancelReasonError(false);
  };

  const handleCancelPo = async () => {
    if (!poDetail) return;

    const reason = cancelReason.trim();
    if (!reason) {
      setCancelReasonError(true);
      return;
    }

    const personCode = String(user?.username || user?.user_name || user?.user_id || "").trim();
    const personName = String(user?.name || user?.username || "").trim();
    if (!personCode || !personName) {
      messageApi.error("ไม่พบข้อมูลผู้ดูแลระบบ กรุณาเข้าสู่ระบบใหม่ก่อนยกเลิก PO");
      return;
    }

    setCancelling(true);
    const result = await cancelAdminPoRequestService({
      poRequestId: poDetail.poRequest_id,
      remarkCancel: reason,
      cancelBy: personCode,
      cancelByName: personName,
    });
    setCancelling(false);

    if (!result.success || !result.data) {
      messageApi.error(result.error ?? "ไม่สามารถยกเลิก PO ได้");
      return;
    }

    setCancelConfirmOpen(false);
    setCancelReason("");
    setCancelReasonError(false);
    onCancelled?.(result.releasedItemIds ?? []);
    if (result.data.statusId === 8) {
      messageApi.success(`ส่งคำขอยกเลิก PO ${result.data.poNumber ?? poDetail.poNumber} แล้ว รอระบบ PO ดำเนินการ`);
    } else {
      messageApi.success(`ยกเลิก PO ${result.data.poNumber ?? poDetail.poNumber} เรียบร้อยแล้ว`);
    }
    await loadPoDetail();
  };

  return (
    <>
      {contextHolder}
      <Modal
        open={open}
        zIndex={1200}
        onCancel={() => {
          setPrintPreviewSize(null);
          onClose();
        }}
        width="min(1750px, calc(100vw - 40px))"
        footer={(
          <div className="flex flex-wrap justify-center gap-3 border-t border-slate-200 px-2 pt-3">
            {/* {canCancelPo ? (
              <Button
                danger
                size="large"
                icon={<DeleteOutlined />}
                onClick={() => setCancelConfirmOpen(true)}
                title="ยกเลิก PO"
                aria-label="ยกเลิก PO"
                className="min-w-36 !border-red-200 !bg-red-50 font-bold !text-red-700 hover:!border-red-300 hover:!bg-red-100 hover:!text-red-700"
              >
                ยกเลิก PO
              </Button>
            ) : null} */}
            <Button type="primary" size="large" onClick={onClose} className="min-w-36">
              ปิดหน้าต่าง
            </Button>
          </div>
        )}
        closable={false}
        destroyOnHidden
        styles={{
          content: { padding: 0, overflow: "hidden" },
          body: { padding: 0 },
          footer: { padding: 16 }
        }}
      >
        <div className="overflow-hidden bg-slate-100">
          <div className="bg-[linear-gradient(112deg,#132d53_0%,#1e4679_65%,#2c69a8_100%)] px-7 pb-12 pt-5 text-white sm:px-9">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-amber-500 text-xl text-white shadow-sm">
                  <FileTextOutlined />
                </div>
                <div className="min-w-0">
                  <h2 className="m-0 truncate text-xl font-black text-white">สรุปรายการใบจัดซื้อ (PO)</h2>
                  <div className="mt-0.5 font-mono text-base font-bold text-slate-300">เลขที่ {poDetail?.poNumber ?? poNumber ?? "-"}</div>
                </div>
              </div>
              <div className="flex flex-shrink-0 items-center gap-3">
                {poDetail ? (
                  <Tag color={status.color} className="m-0 hidden h-8 items-center rounded-full px-3 py-1 text-xs font-black sm:inline-flex">
                    <ClockCircleOutlined className="mr-1" /> {poDetail.status_name || status.label}
                  </Tag>
                ) : null}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="ปิดรายละเอียด PO"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/50 text-white transition-colors hover:bg-white/15 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <CloseOutlined />
                </button>
              </div>
            </div>

            {poDetail && (
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <HeaderStat icon={<ShoppingCartOutlined />} label="รายการสินค้า" value={`${poDetail.items.length.toLocaleString("th-TH")} รายการ`} />
                <HeaderStat
                  icon={<QRCode value={poDetail.poNumber} size={66} bordered={false} color="#0f172a" bgColor="#ffffff" />}
                  label="QR Code"
                  value="เลขที่ใบจัดซื้อ (PO)"
                  className="[&>div:first-child]:rounded-md [&>div:first-child]:bg-white [&>div:first-child]:p-1"
                />
                <HeaderStat icon={<DollarOutlined />} label="ยอดรวมสุทธิ" value={`${formatAmount(poDetail.totals)} บาท`} />
                <div className="grid min-h-24 grid-cols-2 gap-2 rounded-md border border-white/30 p-2 text-[#17365d]">
                  {(["A4", "A5"] as const).map((paperSize) => (
                    <button
                      key={paperSize}
                      type="button"
                      onClick={() => handlePrintPoDetail(paperSize)}
                      className="flex min-w-0 flex-col items-center justify-center rounded-md bg-slate-50 px-2 py-3 text-center transition-colors hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17365d] cursor-pointer"
                      aria-label={`พรีวิวและพิมพ์ใบจัดซื้อ ${paperSize}`}
                    >
                      <PrinterOutlined className="text-lg text-[#1e4679]" />
                      <span className="mt-1 text-xs font-semibold text-slate-500">พิมพ์</span>
                      <span className="text-base font-black leading-tight">{paperSize}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="relative -mt-5 rounded-t-[16px] bg-white px-5 pb-6 pt-6 sm:px-7">
            {loading ? (
              <div className="flex min-h-96 items-center justify-center">
                <div className="flex flex-col items-center justify-center gap-3">
                  <Spin size="large" />
                  <span className="text-sm text-slate-500">กำลังโหลดรายละเอียด PO...</span>
                </div>
              </div>
            ) : error ? (
              <Empty className="py-16" description={<span className="text-slate-600">{error}</span>}>
                <Button type="primary" onClick={() => void loadPoDetail()}>ลองอีกครั้ง</Button>
              </Empty>
            ) : poDetail ? (
              <>
                <div className="mb-6 grid grid-cols-1 gap-x-7 gap-y-5 border-b border-slate-200 pb-6 sm:grid-cols-2 xl:grid-cols-4">
                  <DetailField icon={<CalendarOutlined />} label="วันที่ทำรายการ" value={formatDateTime(poDetail.create_date, -7)} accentClassName="text-blue-500" />
                  <DetailField icon={<UserOutlined />} label="ผู้ทำรายการ" value={poDetail.create_personName ?? "-"} accentClassName="text-violet-500" />
                  <DetailField icon={<BankOutlined />} label="บริษัท" value={companyName} accentClassName="text-emerald-600" />
                  <DetailField icon={<CalendarOutlined />} label="วันที่ต้องการสินค้า" value={formatDate(poDetail.requestDate)} accentClassName="text-amber-500" />
                </div>

                <div className="mb-3 flex items-center gap-2 text-lg font-black text-[#17365d]">
                  <ShoppingCartOutlined />
                  <span>รายการสินค้าที่จัดซื้อ</span>
                </div>

                <div className="notFixedColumn overflow-hidden rounded-md border border-slate-200">
                  <Table<PtgPoDetailItem>
                    rowKey="poRequestList_id"
                    columns={itemColumns}
                    dataSource={poDetail.items}
                    pagination={false}
                    size="middle"
                    scroll={{ x: 1503 }}
                  />
                </div>

                <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_0.95fr]">
                  <div className="space-y-4">
                    <div className="rounded-md border border-slate-200 bg-slate-50 px-5 py-4">
                      <div className="text-sm font-black text-slate-700">หมายเหตุ</div>
                      <div className="mt-2 text-sm text-slate-500">{poDetail.remark_po ?? "ไม่มีหมายเหตุ"}</div>
                    </div>
                    <div className="rounded-md border border-slate-200 bg-slate-50 px-5 py-4">
                      <div className="text-sm font-black text-slate-700">ข้อมูลการจัดซื้อ</div>
                      <div className="mt-2 text-sm text-slate-500">
                        หน่วยงาน: {poDetail.orgUnitName ?? poDetail.departName ?? "-"} · ภาษี: {poDetail.TaxRegionCode ?? "-"}
                      </div>
                      {poDetail.attachmentUrl && (
                        <a
                          href={poDetail.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={poDetail.filePdf ?? "ดูไฟล์แนบ PO"}
                          className="mt-3 inline-flex items-center gap-2 rounded-md border border-blue-200 bg-white px-3 py-2 text-sm font-bold text-[#1e4679] transition-colors hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17365d]"
                        >
                          <EyeOutlined />
                          ดูไฟล์แนบ
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-md border border-blue-200 bg-sky-50/60 p-5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-slate-500">ไม่ต้องขออนุมัติ ({readyItems.length} รายการ)</span>
                      <span className="font-black text-emerald-600">{formatAmount(readyTotal)} บาท</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                      <span className="text-slate-500">ต้องขออนุมัติ ({pendingItems.length} รายการ)</span>
                      <span className="font-black text-red-500">{formatAmount(pendingTotal)} บาท</span>
                    </div>
                    <div className="my-4 border-t border-slate-200" />
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between gap-4"><span className="text-slate-500">ราคาสินค้ารวม</span><span className="font-bold text-slate-800">{formatAmount(poDetail.sub_totals)} บาท</span></div>
                      <div className="flex justify-between gap-4"><span className="text-slate-500">ภาษีมูลค่าเพิ่ม</span><span className="font-bold text-slate-800">{formatAmount(poDetail.vat_totals)} บาท</span></div>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-4 rounded-md bg-[#1e4679] px-5 py-4 text-white">
                      <span className="text-base font-black">ยอดรวมสุทธิ</span>
                      <span className="text-xl font-black">{formatAmount(poDetail.totals)} บาท</span>
                    </div>
                  </div>
                </div>

                <RelatedPoDocuments poNumber={poDetail.poNumber} enabled={open} />
                <PurchaseTimeline poDetail={poDetail} />
              </>
            ) : null}
          </div>
        </div>
      </Modal>
      <PurchaseOrderPrintPreviewModal
        open={printPreviewSize !== null}
        paperSize={printPreviewSize}
        poDetail={poDetail}
        onClose={() => setPrintPreviewSize(null)}
      />
      <Modal
        open={cancelConfirmOpen && poDetail !== null}
        zIndex={1300}
        centered
        width={480}
        destroyOnHidden
        maskClosable={!cancelling}
        closable={!cancelling}
        okText="ยืนยันยกเลิก PO"
        cancelText="กลับ"
        confirmLoading={cancelling}
        okButtonProps={{
          danger: true,
          disabled: !cancelReason.trim(),
        }}
        cancelButtonProps={{ disabled: cancelling }}
        onOk={() => void handleCancelPo()}
        onCancel={closeCancelConfirm}
        title={
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-600">
              <DeleteOutlined />
            </span>
            <span>ยืนยันการยกเลิก PO?</span>
          </div>
        }
      >
        <p className="mb-0 mt-2 text-sm text-slate-600">
          คุณกำลังยกเลิก PO เลขที่ <span className="font-mono font-bold text-slate-700">{poDetail?.poNumber}</span>
        </p>
        <div className="mt-4 text-left">
          <label htmlFor="po-cancel-reason" className="text-sm font-bold text-slate-700">
            เหตุผลการยกเลิก <span className="text-red-600">*</span>
          </label>
          <Input.TextArea
            id="po-cancel-reason"
            value={cancelReason}
            onChange={event => {
              setCancelReason(event.target.value);
              if (event.target.value.trim()) setCancelReasonError(false);
            }}
            disabled={cancelling}
            maxLength={255}
            showCount
            autoSize={{ minRows: 3, maxRows: 5 }}
            status={cancelReasonError ? "error" : undefined}
            placeholder="ระบุเหตุผลการยกเลิก PO"
            className="mt-2"
          />
          {cancelReasonError && <p className="mb-0 mt-1 text-xs text-red-600">กรุณาระบุเหตุผลการยกเลิก</p>}
        </div>
      </Modal>
    </>
  );
}
