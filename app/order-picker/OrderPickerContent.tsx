"use client";
import LoadingSpinner from "@/components/LoadingSpinner";
import OtpConfirmModal from "@/components/OtpConfirmModal";

import { useEffect, useState, type ReactNode } from "react";
import { Modal, Tooltip } from "antd";
import type { CustomerAccountRow } from "@/interfaces/customer";
import type {
  OrderPickerProduct,
  PendingOrderSendRow,
} from "@/interfaces/order-picker";
import {
  CUSTOMER_SESSION_CHANGED_EVENT,
  getAuthUser,
  getCustomerInfoName,
  getSessionCustomerId,
  getViewedCustomerId,
  isStaffViewMode,
  setViewedCustomerId,
} from "@/lib/auth";
import { refreshCustomerSession } from "@/services/approve-link";
import { BASE_PATH } from "@/lib/env";
import { getCustomerAccountsService } from "@/services/customer/accounts";
import {
  cancelOrderSendService,
  getOrderPickerProductsService,
  getPendingOrderSendBillsService,
} from "@/services/customer/order-picker";

type IconName = "user" | "package" | "truck" | "layers" | "pin" | "trash";

const CANCELLABLE_SEND_STATUSES = new Set(["N", "Y", "R", "W"]);

const ACCOUNT_PREVIEW_COUNT = 6;
const PRODUCTS_PER_PAGE = 20;

const TYPE_SALE_LABELS: Record<string, string> = {
  "S-001": "ขายสด",
  "S-002": "ขายเชื่อ",
  "S-003": "บริการ",
  "S-004": "เก็บเงินปลายทาง",
  "S-005": "ขายเชื่อ(รับเช็ค)",
  "S-006": "ขายโอนหรือจ่ายเงินล่วงหน้า",
  "S-007": "ในเครือผาทอง",
  "S-008": "รายการสั่งผลิต",
  "S-009": "เงินสดจ่ายเงินล่วงหน้า",
};

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  const paths: Record<IconName, string> = {
    user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    package:
      "m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Zm0 9v9M3 7.5 12 12l9-4.5M7.5 5.25l9 4.5",
    truck:
      "M3 16V5h12v11H3Zm12-8h4l3 5v3h-7M8 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
    layers: "m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5",
    pin: "M12 21s-7-5.1-7-11a7 7 0 1 1 14 0c0 5.9-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
    trash:
      "M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14ZM10 11v6M14 11v6",
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`${className} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function TypeSaleBadge({ typeSale }: { typeSale: string }) {
  const code = (typeSale || "").trim().toUpperCase();
  const label = TYPE_SALE_LABELS[code] || typeSale || "-";
  return (
    <span
      title={code ? `${code} : ${label}` : label}
      className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700"
    >
      {label}
    </span>
  );
}

interface PickupLocationSource {
  LocationCode: string | null;
  LocationName: string | null;
  Lattitude: number | null;
  Longitude: number | null;
}

function getGoogleMapsUrl(product: PickupLocationSource) {
  if (product.Lattitude == null || product.Longitude == null) return null;
  if (
    !Number.isFinite(product.Lattitude) ||
    !Number.isFinite(product.Longitude)
  ) {
    return null;
  }
  return `https://www.google.com/maps?q=${product.Lattitude},${product.Longitude}`;
}

function PickupLocation({ product }: { product: PickupLocationSource }) {
  const locationCode = product.LocationCode?.trim() || "";
  const locationName = product.LocationName?.trim() || "";
  const locationLabel = locationName || locationCode || "-";
  const mapsUrl = getGoogleMapsUrl(product);
  const content = (
    <>
      <Icon
        name="pin"
        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500 xl:h-4 xl:w-4"
      />
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 xl:block">
        <span
          className={`min-w-0 max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-[11px] font-bold leading-5 text-[#12366b] xl:block xl:overflow-visible xl:whitespace-normal xl:break-words xl:text-pretty xl:text-xs ${mapsUrl ? "group-hover:text-[#0754b8] group-hover:underline" : ""}`}
        >
          {locationLabel}
        </span>
        {locationName && locationCode && (
          <span className="shrink-0 text-[10px] leading-5 text-slate-500 xl:mt-0.5 xl:block xl:break-words xl:text-[11px]">
            {locationCode}
          </span>
        )}
      </span>
    </>
  );
  const className =
    "group flex min-w-0 items-start gap-1.5 text-left text-[11px] text-slate-600 xl:gap-2 xl:text-xs";
  if (mapsUrl) {
    return (
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
        aria-label={`เปิดแผนที่สำหรับ ${locationLabel}`}
        className={`${className} rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
      >
        {content}
      </a>
    );
  }
  return <div className={className}>{content}</div>;
}

function formatQuantity(value: number) {
  return value.toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 20,
  });
}

function getRemainingQuantityDisplay(product: OrderPickerProduct) {
  const conversionFactor = product.ConvFactor ?? 1;
  const canConvert = conversionFactor > 0 && conversionFactor !== 1;
  return {
    quantity: canConvert
      ? (product.NumToUse2 ?? product.NumToUse)
      : product.NumToUse,
    unit: canConvert ? (product.Unit2 ?? product.Unit) : product.Unit,
    showBaseQuantity: canConvert,
  };
}

function DetailItem({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 ${className}`}
    >
      <dt className="text-[11px] font-semibold text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium leading-6 text-[#12366b]">
        {children}
      </dd>
    </div>
  );
}

function OrderDetailModal({
  product,
  custID,
  customerName,
  onClose,
}: {
  product: OrderPickerProduct | null;
  custID: string;
  customerName: string;
  onClose: () => void;
}) {
  const mapsUrl = product ? getGoogleMapsUrl(product) : null;
  const remainingDisplay = product
    ? getRemainingQuantityDisplay(product)
    : null;
  const customerDisplay = `${custID ? `${custID} | ` : ""}${customerName || "-"}`;
  return (
    <Modal
      open={Boolean(product)}
      onCancel={onClose}
      footer={null}
      centered
      width={680}
      title={
        <span className="flex items-center gap-2 text-base font-bold text-[#12366b]">
          <Icon name="package" className="h-5 w-5 text-[#0754b8]" />
          รายละเอียด Order
        </span>
      }
    >
      {product && (
        <div className="space-y-1 pt-1">
          <div className="border-b border-gray-200 bg-gradient-to-r from-blue-50/80 to-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500">
                  {product.ItemCode} | SO:{product.OrderNum || ""}
                </p>
                <h3 className="mt-1 break-words text-lg font-bold leading-7 text-[#12366b]">
                  {product.ItemName}
                </h3>
              </div>
              <TypeSaleBadge typeSale={product.TypeSale} />
            </div>
          </div>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailItem label="Order Line ">
              {product.OrderLine ?? "-"}
            </DetailItem>

            <DetailItem label="จำนวนคงเหลือ">
              {remainingDisplay && (
                <span className="inline-flex flex-wrap items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums text-[#0754b8]">
                    {formatQuantity(remainingDisplay.quantity)}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {remainingDisplay.unit}
                  </span>
                  {remainingDisplay.showBaseQuantity && (
                    <span className="text-xs text-slate-400">
                      ({formatQuantity(product.NumToUse)} {product.Unit})
                    </span>
                  )}
                </span>
              )}
            </DetailItem>
            <DetailItem label="บริษัท">{product.Company || "-"}</DetailItem>
            <DetailItem label="ลูกค้า">
              <Tooltip title={customerDisplay}>
                <span className="block truncate">{customerDisplay}</span>
              </Tooltip>
            </DetailItem>
            <DetailItem label="วิธีรับสินค้า">
              {product.WorkCus || "-"}
            </DetailItem>
            <DetailItem label="สถานที่รับสินค้า">
              {product.LocationCode || "-"} | {product.LocationName || "-"}
            </DetailItem>
          </dl>
        </div>
      )}
    </Modal>
  );
}

function PendingBillDetailModal({
  bill,
  custID,
  customerName,
  onClose,
}: {
  bill: PendingOrderSendBill | null;
  custID: string;
  customerName: string;
  onClose: () => void;
}) {
  const customerDisplay = `${custID ? `${custID} | ` : ""}${customerName || "-"}`;
  return (
    <Modal
      open={Boolean(bill)}
      onCancel={onClose}
      footer={null}
      centered
      width={720}
      title={
        <span className="flex items-center gap-2 text-base font-bold text-[#12366b]">
          <Icon name="truck" className="h-5 w-5 text-[#0754b8]" />
          รายละเอียดใบขึ้นสินค้า
        </span>
      }
    >
      {bill && (
        <div className="space-y-3 pt-1">
          <div className="border-b border-gray-200 bg-gradient-to-r from-blue-50/80 to-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500">
                  เลขที่ใบงาน
                </p>
                <h3 className="mt-1 break-words text-lg font-bold leading-7 text-[#12366b]">
                  {bill.OrderCode}
                </h3>
              </div>
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                {bill.TxtStatus || bill.SendStatus || "-"}
              </span>
            </div>
          </div>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailItem label="วันที่ใบงาน">
              {bill.DateSend || "-"}
            </DetailItem>
            <DetailItem label="ทะเบียนรถ">
              {bill.CarRegister || "-"}
            </DetailItem>
            <DetailItem label="ลูกค้า">
              <Tooltip title={customerDisplay}>
                <span className="block truncate">{customerDisplay}</span>
              </Tooltip>
            </DetailItem>
            <DetailItem label="สถานที่รับสินค้า">
              <PickupLocation product={bill} />
            </DetailItem>
            {bill.AllProduct ? (
              <DetailItem label="สรุปรายการสินค้า" className="sm:col-span-2">
                {bill.AllProduct}
              </DetailItem>
            ) : null}
          </dl>
          <div className="overflow-hidden rounded-xl border border-blue-100">
            <table className="min-w-full divide-y divide-blue-50">
              <thead>
                <tr className="bg-gradient-to-r from-[#527cbd] via-[#28579f] to-[#0754b8] text-left text-[11px] font-bold text-white">
                  <th scope="col" className="px-3 py-2 text-center">ลำดับ</th>
                  <th scope="col" className="px-3 py-2">สินค้า</th>
                  <th scope="col" className="px-3 py-2">SO</th>
                  <th scope="col" className="px-3 py-2">วิธีรับสินค้า</th>
                  <th scope="col" className="px-3 py-2 text-right">จำนวน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {bill.lines.map((line, index) => (
                  <tr
                    key={`${bill.OrderCode}-${line.Line}`}
                    className={index % 2 ? "bg-[#F4F9FF]" : "bg-white"}
                  >
                    <td className="px-3 py-2 text-center text-xs font-bold text-[#12366b]">
                      {index + 1}
                    </td>
                    <td className="min-w-40 px-3 py-2">
                      <p className="text-xs font-bold text-[#0754b8]">
                        {line.ItemCode}
                      </p>
                      <p className="break-words text-xs text-[#12366b]">
                        {line.ItemName}
                      </p>
                      {line.TypeSale && (
                        <div className="mt-1">
                          <TypeSaleBadge typeSale={line.TypeSale} />
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 align-top text-[11px] font-semibold text-slate-500">
                      {line.OrderNum
                        ? `SO:${line.OrderNum}${line.OrderLine != null ? ` #${line.OrderLine}` : ""}`
                        : "-"}
                    </td>
                    <td className="min-w-28 px-3 py-2 align-top text-xs text-slate-600">
                      {line.WorkCus || "-"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 align-top text-right text-lg font-bold tabular-nums text-[#0754b8]">
                      {formatQuantity(line.NumSend)}{" "}
                      <span className="text-xs font-semibold text-slate-500">
                        {line.Unit}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}

function RemainingQuantity({ product }: { product: OrderPickerProduct }) {
  const display = getRemainingQuantityDisplay(product);
  const formattedQuantity = formatQuantity(display.quantity);
  const isCompactNumber = formattedQuantity.length > 8;
  return (
    <div className="flex min-w-0 flex-col items-end gap-0.5">
      <div
        className={`flex min-w-0 items-center justify-end gap-1 rounded-full px-1.5 py-0.5 xl:gap-2 xl:px-2.5 xl:py-1.5 ${product.isLowStock ? "bg-rose-50 text-rose-700" : "bg-gradient-to-r from-transparent to-blue-100/70 text-[#0754b8]"}`}
      >
        <span className="sr-only">คงเหลือ :</span>
        <span
          className={`${isCompactNumber ? "text-[11px] xl:text-base" : "text-sm xl:text-lg"} whitespace-nowrap font-bold tabular-nums`}
        >
          {formattedQuantity}
        </span>
        <span
          className={`shrink-0 whitespace-nowrap rounded-full px-1 py-0.5 text-center text-[9px] font-bold xl:min-w-12 xl:px-2 xl:text-xs ${product.isLowStock ? "bg-rose-100" : "bg-blue-200/70"}`}
        >
          {display.unit}
        </span>
      </div>
      {display.showBaseQuantity && (
        <span className="hidden whitespace-nowrap text-[9px] font-medium leading-none text-slate-400 xl:block xl:text-[10px]">
          ({formatQuantity(product.NumToUse)} {product.Unit})
        </span>
      )}
    </div>
  );
}

type PendingOrderSendBill = PendingOrderSendRow & {
  lines: PendingOrderSendRow[];
};

export default function OrderPickerContent() {
  const [accounts, setAccounts] = useState<CustomerAccountRow[]>([]);
  const [custID, setCustID] = useState("");
  const [products, setProducts] = useState<OrderPickerProduct[]>([]);
  const [pendingRows, setPendingRows] = useState<PendingOrderSendRow[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [accountsError, setAccountsError] = useState("");
  const [error, setError] = useState("");
  const [pendingError, setPendingError] = useState("");
  const [retry, setRetry] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [staffMode, setStaffMode] = useState(false);
  const [staffCidInput, setStaffCidInput] = useState("");
  const [staffSwitchError, setStaffSwitchError] = useState("");
  const [accountsExpanded, setAccountsExpanded] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState<"orders" | "pendingCards">(
    "orders",
  );
  const [selectedProduct, setSelectedProduct] =
    useState<OrderPickerProduct | null>(null);
  const [cancelTarget, setCancelTarget] =
    useState<PendingOrderSendBill | null>(null);
  const [selectedBill, setSelectedBill] =
    useState<PendingOrderSendBill | null>(null);
  const [otpBill, setOtpBill] = useState<PendingOrderSendBill | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    let controller: AbortController | undefined;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const signal = controller.signal;
      const current = getSessionCustomerId();
      const base = getAuthUser()?.custID?.trim() || current;
      const staff = isStaffViewMode() && Boolean(getViewedCustomerId());
      setStaffMode(staff);
      setCustID(current);
      setAccountsLoading(!staff && Boolean(base));
      setAccountsError("");
      if (staff || !base) {
        setAccounts([]);
        return;
      }
      void getCustomerAccountsService(base, signal).then((result) => {
        if (signal.aborted) return;
        setAccountsLoading(false);
        if (result.status === "success") {
          setAccounts(result.results);
        } else {
          setAccounts([]);
          setAccountsError(result.error || "ไม่สามารถโหลดรายการลูกค้าได้");
        }
      });
    };
    load();
    const syncCustomer = () => setCustID(getSessionCustomerId());
    window.addEventListener(CUSTOMER_SESSION_CHANGED_EVENT, syncCustomer);
    return () => {
      controller?.abort();
      window.removeEventListener(CUSTOMER_SESSION_CHANGED_EVENT, syncCustomer);
    };
  }, [retry]);

  useEffect(() => {
    if (switching) return;
    const controller = new AbortController();
    setProducts([]);
    setPendingRows([]);
    setError("");
    setPendingError("");
    setLoading(Boolean(custID));
    setPendingLoading(Boolean(custID));
    if (custID) {
      void getOrderPickerProductsService(custID, controller.signal).then(
        (result) => {
          if (controller.signal.aborted) return;
          setLoading(false);
          if (result.status === "success") {
            setProducts(result.results);
            setCurrentPage(1);
          } else setError(result.error || "ไม่สามารถโหลดรายการสินค้าได้");
        },
      );
      void getPendingOrderSendBillsService(custID, controller.signal).then(
        (result) => {
          if (controller.signal.aborted) return;
          setPendingLoading(false);
          if (result.status === "success") {
            setPendingRows(result.results);
          } else {
            setPendingError(result.error || "ไม่สามารถโหลดใบขึ้นสินค้าที่ค้างอยู่ได้");
          }
        },
      );
    }
    return () => controller.abort();
  }, [custID, retry, switching]);

  const selectAccount = async (account: CustomerAccountRow) => {
    if (switching || account.CustID === custID) return;
    setSwitching(true);
    setProducts([]);
    setPendingRows([]);
    setCurrentPage(1);
    const previous = getViewedCustomerId();
    setViewedCustomerId(
      account.CustID === getAuthUser()?.custID?.trim() ? null : account.CustID,
    );
    const refreshed = await refreshCustomerSession();
    if (!refreshed) {
      setViewedCustomerId(previous || null);
      setAccountsError("ไม่สามารถสลับลูกค้าได้ กรุณาลองใหม่");
    }
    setCustID(getSessionCustomerId());
    setSwitching(false);
  };

  // Staff mode: สลับลูกค้าที่สวมสิทธิ์ — ตรวจรหัสกับ customer search ก่อน
  // แล้ว re-mint CustomerAccessToken ด้วย refreshCustomerSession เพื่อให้
  // token/customer-info ตรงกับ cid ใหม่ ไม่ชนกับ session ลูกค้ารายก่อน
  const switchStaffCustomer = async () => {
    const next = staffCidInput.trim();
    if (switching || !next || next === custID) return;
    setSwitching(true);
    setStaffSwitchError("");
    try {
      const searchRes = await fetch(`${BASE_PATH}/api/customer/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ searchTerm: next }),
      });
      const searchData = (await searchRes.json()) as {
        success?: boolean;
        data?: Record<string, unknown> | null;
      };
      if (!searchRes.ok || !searchData.success || !searchData.data) {
        setStaffSwitchError(`ไม่พบข้อมูลลูกค้า ${next}`);
        return;
      }
      const previous = getViewedCustomerId();
      setViewedCustomerId(next);
      setProducts([]);
      setPendingRows([]);
      setCurrentPage(1);
      const refreshed = await refreshCustomerSession();
      if (!refreshed) {
        setViewedCustomerId(previous || null);
        setStaffSwitchError("ไม่สามารถสลับลูกค้าได้ กรุณาลองใหม่");
      } else {
        setStaffCidInput("");
      }
      setCustID(getSessionCustomerId());
    } catch {
      setStaffSwitchError("ไม่สามารถตรวจสอบรหัสลูกค้าได้ กรุณาลองใหม่");
    } finally {
      setSwitching(false);
    }
  };

  const doCancelBill = async (bill: PendingOrderSendBill) => {
    if (cancelling) return;
    setCancelling(true);
    setCancelError("");
    const result = await cancelOrderSendService(bill.OrderCode, custID);
    setCancelling(false);
    if (result.success) {
      setPendingRows((rows) =>
        rows.filter((row) => row.OrderCode !== bill.OrderCode),
      );
    } else {
      setCancelError(result.error || "ไม่สามารถยกเลิกใบขึ้นสินค้าได้");
    }
  };

  // ยืนยันยกเลิก — สถานะ W (รับใบงานแล้ว) ต้องผ่าน OTP อีกชั้นก่อนยกเลิกจริง
  const handleConfirmCancel = () => {
    const bill = cancelTarget;
    setCancelTarget(null);
    if (!bill) return;
    if ((bill.SendStatus || "").trim().toUpperCase() === "W") {
      setOtpBill(bill);
      return;
    }
    void doCancelBill(bill);
  };

  const customerName =
    accounts.find((account) => account.CustID === custID)?.Name ||
    getCustomerInfoName() ||
    custID;
  const firstAccounts = accounts.slice(0, ACCOUNT_PREVIEW_COUNT);
  const selectedOutsidePreview = accounts.find(
    (account) => account.CustID === custID && !firstAccounts.includes(account),
  );
  const visibleAccounts = accountsExpanded
    ? accounts
    : selectedOutsidePreview
      ? [
          ...accounts.slice(0, ACCOUNT_PREVIEW_COUNT - 1),
          selectedOutsidePreview,
        ]
      : firstAccounts;
  const hiddenAccountCount = accounts.length - visibleAccounts.length;
  const totalPages = Math.max(
    1,
    Math.ceil(products.length / PRODUCTS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PRODUCTS_PER_PAGE;
  const pageProducts = products.slice(
    startIndex,
    startIndex + PRODUCTS_PER_PAGE,
  );
  const pageItems: Array<number | "…"> =
    totalPages <= 7
      ? Array.from({ length: totalPages }, (_, index) => index + 1)
      : safePage <= 4
        ? [1, 2, 3, 4, 5, "…", totalPages]
        : safePage >= totalPages - 3
          ? [
              1,
              "…",
              totalPages - 4,
              totalPages - 3,
              totalPages - 2,
              totalPages - 1,
              totalPages,
            ]
          : [1, "…", safePage - 1, safePage, safePage + 1, "…", totalPages];
  const pendingBills = Array.from(
    pendingRows
      .reduce((map, row) => {
        const bill = map.get(row.OrderCode) ?? { ...row, lines: [] as PendingOrderSendRow[] };
        bill.lines.push(row);
        map.set(row.OrderCode, bill);
        return map;
      }, new Map<string, PendingOrderSendRow & { lines: PendingOrderSendRow[] }>())
      .values(),
  );
  const retryButton = (
    <button
      type="button"
      onClick={() => setRetry((value) => value + 1)}
      className="ml-3 rounded-lg border border-blue-200 bg-white px-3 py-1 text-blue-700 hover:bg-blue-50 focus-visible:outline-blue-600"
    >
      ลองใหม่
    </button>
  );

  return (
    <div className="relative mt-4 rounded-3xl border border-white bg-white/80 p-3 shadow-lg shadow-blue-900/10 sm:p-5">
      {staffMode ? (
        <section
          aria-label="ลูกค้าที่กำลังดู"
          className="mb-5 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-50/70 to-white p-3 sm:p-4"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-white to-blue-100 text-blue-700 shadow-inner">
            <Icon name="user" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm font-bold text-[#0754b8]">
              {custID}
            </span>
            <span className="mt-0.5 block break-words text-xs text-slate-600">
              {customerName}
            </span>
          </span>
          <div className="flex min-w-0 flex-col items-end gap-1">
            <div className="flex items-center gap-2">
              <label htmlFor="staff-cid-input" className="sr-only">
                รหัสลูกค้า
              </label>
              <input
                id="staff-cid-input"
                type="text"
                value={staffCidInput}
                disabled={switching}
                onChange={(event) => {
                  setStaffCidInput(event.target.value);
                  setStaffSwitchError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void switchStaffCustomer();
                }}
                placeholder="รหัสลูกค้า"
                className="w-32 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs text-[#12366b] placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:cursor-wait sm:w-40"
              />
              <button
                type="button"
                disabled={switching || !staffCidInput.trim() || staffCidInput.trim() === custID}
                onClick={() => void switchStaffCustomer()}
                className="shrink-0 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {switching ? "กำลังสลับ…" : "เลือกรหัส"}
              </button>
            </div>
            {staffSwitchError && (
              <p role="alert" className="text-right text-[11px] text-rose-700">
                {staffSwitchError}
              </p>
            )}
          </div>
        </section>
      ) : (
      <section
        aria-labelledby="customer-selection-title"
        aria-busy={accountsLoading || switching}
        className="mb-5 rounded-2xl bg-gradient-to-r from-blue-50/70 to-white p-2 sm:p-3"
      >
        <div className="flex flex-col gap-3 xl:flex-row xl:items-start">
          <h2
            id="customer-selection-title"
            className="shrink-0 py-3 text-sm font-bold text-[#12366b]"
          >
            เลือกรหัส :
          </h2>
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {visibleAccounts.map((account) => (
              <button
                key={account.CustID}
                type="button"
                aria-pressed={account.CustID === custID}
                disabled={switching}
                onClick={() => void selectAccount(account)}
                className={`group flex min-w-0 items-center gap-3 rounded-2xl border p-3 text-left shadow-sm shadow-blue-900/10 transition duration-200 hover:border-blue-400 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-wait motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none ${account.CustID === custID ? "border-blue-400 bg-blue-50 ring-2 ring-blue-100" : "border-blue-100 bg-white"}`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-white to-blue-100 text-blue-700 shadow-inner">
                  <Icon name="user" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-bold text-[#0754b8]">
                    {account.CustID}
                  </span>
                  <span className="mt-0.5 block break-words text-xs text-slate-600">
                    {account.Name}
                  </span>
                </span>
                <span aria-hidden="true" className="text-blue-700">
                  {account.CustID === custID ? "✓" : "⌄"}
                </span>
              </button>
            ))}
          </div>
        </div>
        {accounts.length > ACCOUNT_PREVIEW_COUNT && (
          <div className="flex justify-end px-2 pt-3">
            <button
              type="button"
              aria-expanded={accountsExpanded}
              onClick={() => setAccountsExpanded((expanded) => !expanded)}
              className="rounded-full border border-blue-200 bg-white px-4 py-1.5 text-xs font-bold text-blue-700 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {accountsExpanded
                ? "แสดงน้อยลง ⌃"
                : `ดูเพิ่มเติม (${hiddenAccountCount}) ⌄`}
            </button>
          </div>
        )}
        {accountsLoading && (
          <p role="status" className="p-3 text-sm text-slate-600">
            <LoadingSpinner label="กำลังโหลดรายการลูกค้า" />
          </p>
        )}
        {accountsError && (
          <div role="alert" className="p-3 text-sm text-rose-700">
            {accountsError}
            {retryButton}
          </div>
        )}
        {!accountsLoading && !accountsError && !accounts.length && (
          <p role="status" className="p-3 text-sm text-slate-600">
            ไม่พบข้อมูลบัญชีลูกค้า กรุณาเข้าสู่ระบบ
          </p>
        )}
      </section>
      )}
      <section
        aria-label="รายการสินค้าคงเหลือ"
        aria-busy={loading || switching}
      >
        <div className="mb-3 border-b border-blue-100">
          <div
            role="tablist"
            aria-label="ประเภทรายการสินค้า"
            className="flex flex-wrap gap-1"
          >
            <button
              type="button"
              role="tab"
              id="order-picker-tab-orders"
              aria-selected={activeTab === "orders"}
              aria-controls="order-picker-panel-orders"
              onClick={() => setActiveTab("orders")}
              className={`rounded-t-xl border px-3 py-2.5 text-lg font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:px-5 ${activeTab === "orders" ? "border-blue-200 bg-blue-50 text-[#0754b8] shadow-inner" : "border-transparent text-slate-500 hover:bg-blue-50/70 hover:text-[#0754b8]"}`}
            >
              รายการ order สินค้า
            </button>
            <button
              type="button"
              role="tab"
              id="order-picker-tab-pending-cards"
              aria-selected={activeTab === "pendingCards"}
              aria-controls="order-picker-panel-pending-cards"
              onClick={() => setActiveTab("pendingCards")}
              className={`rounded-t-xl border px-3 py-2.5 text-lg font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:px-5 ${activeTab === "pendingCards" ? "border-blue-200 bg-blue-50 text-[#0754b8] shadow-inner" : "border-transparent text-slate-500 hover:bg-blue-50/70 hover:text-[#0754b8]"}`}
            >
              ใบขึ้นสินค้าที่ค้างอยู่
            </button>
          </div>
        </div>
        <div
          id="order-picker-panel-orders"
          role="tabpanel"
          aria-labelledby="order-picker-tab-orders"
          hidden={activeTab !== "orders"}
        >
          <div
            aria-hidden="true"
            className="sticky top-4 z-20 hidden grid-cols-[36px_minmax(100px,0.8fr)_minmax(160px,1.4fr)_minmax(120px,1.2fr)_minmax(115px,1.1fr)_minmax(125px,1.1fr)_minmax(165px,1.15fr)] items-center gap-3 rounded-2xl border border-blue-400 bg-gradient-to-r from-[#527cbd] via-[#28579f] to-[#0754b8] px-4 py-3 text-sm font-bold text-white shadow-md shadow-blue-900/20 xl:grid"
          >
            <span className="text-center">#</span>
            <span>เลขที่ / รหัสสินค้า</span>
            <span className="flex items-center gap-2">
              <Icon name="package" />
              สินค้า
            </span>
            <span className="flex items-center gap-2">
              <Icon name="user" />
              ลูกค้า
            </span>
            <span className="flex items-center gap-2">
              <Icon name="truck" />
              วิธีรับสินค้า
            </span>
            <span className="flex items-center gap-2">
              <Icon name="pin" />
              สถานที่รับสินค้า
            </span>
            <span className="flex items-center justify-center gap-2">
              <Icon name="layers" />
              คงเหลือ
            </span>
          </div>
          <ol className="mt-2 space-y-0.5">
            {pageProducts.map((product, index) => (
              <li
                key={`${product.Company}-${product.OrderNum}-${product.OrderLine}-${product.ItemCode}`}
                onClick={() => setSelectedProduct(product)}
                className="relative grid min-w-0 cursor-pointer grid-cols-[28px_minmax(0,1fr)] !pt-[10px] items-start gap-x-2.5 gap-y-1 border-b border-gray-200 shadow-sm shadow-blue-900/10 transition-shadow odd:bg-white even:bg-[#F4F9FF] hover:border-blue-300 hover:shadow-md hover:bg-gray-100 motion-reduce:transition-none xl:grid-cols-[36px_minmax(100px,0.8fr)_minmax(160px,1.4fr)_minmax(120px,1.2fr)_minmax(115px,1.1fr)_minmax(125px,1.1fr)_minmax(165px,1.15fr)] xl:gap-3 xl:p-4 xl:py-1.5"
              >
                <span className="flex h-6 w-6 items-center justify-center text-sm font-bold">
                  {startIndex + index + 1}
                </span>
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 pr-[104px] xl:block xl:pr-0">
                  <strong className="break-words text-sm font-bold leading-5 text-[#0754b8] xl:mt-0.5 xl:block">
                    {product.ItemCode}
                  </strong>
                  <span className="inline-flex max-w-full items-center whitespace-nowrap  px-2 py-0.5 text-[10px] font-semibold text-slate-500 xl:mt-1 xl:px-2.5 xl:text-[11px]">
                    {product.OrderNum ? `SO:${product.OrderNum}` : "-"}
                  </span>
                </div>
                <div className="col-start-2 flex min-w-0 items-start gap-1.5 xl:col-auto xl:gap-2">
                  <Icon
                    name="layers"
                    className="mt-0.5 h-4 w-4 text-sky-500 xl:h-5 xl:w-5"
                  />
                  <div className="min-w-0">
                    <p className="line-clamp-2 break-words text-pretty text-xs font-medium leading-2 text-[#12366b] xl:line-clamp-2 xl:leading-2">
                      {product.ItemName}
                    </p>
                    {/* <p className="mt-0.5 line-clamp-1 break-words text-pretty text-[11px] leading-5 text-slate-500 xl:line-clamp-none xl:leading-relaxed">
                    {product.ProdName}
                  </p> */}
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 xl:mt-1 xl:gap-1.5">
                      <TypeSaleBadge typeSale={product.TypeSale} />
                      {/* <button
                      type="button"
                      aria-label={`ดูรายละเอียดสินค้า ${product.ItemName}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedProduct(product);
                      }}
                      className="inline-flex items-center rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-blue-700 transition hover:border-blue-400 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      รายละเอียด
                    </button> */}
                    </div>
                  </div>
                </div>
                <div className="col-start-2 grid min-w-0 grid-cols-2 items-start gap-x-2 gap-y-1.5 xl:contents">
                  <div className="min-w-0">
                    <p className="line-clamp-2 break-words text-pretty text-xs font-bold leading-2 text-[#12366b] xl:line-clamp-none xl:leading-2">
                      {custID}
                    </p>
                    <span className="min-w-0 overflow-hidden text-xs text-ellipsis whitespace-nowrap leading-5 xl:overflow-visible xl:whitespace-normal xl:break-words xl:text-pretty xl:leading-relaxed">
                      {customerName}
                    </span>
                  </div>
                  <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-600 xl:col-auto xl:items-start xl:gap-2 xl:text-xs">
                    <Icon
                      name="truck"
                      className="h-3.5 w-3.5 shrink-0 xl:mt-0.5 xl:h-4 xl:w-4"
                    />
                    <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap leading-5 xl:overflow-visible xl:whitespace-normal xl:break-words xl:text-pretty xl:leading-relaxed">
                      {product.WorkCus || "-"}
                    </span>
                  </div>
                  <div className="col-span-2 min-w-0 xl:col-span-1">
                    <PickupLocation product={product} />
                  </div>
                </div>
                <div className="absolute right-3 top-3 min-w-0 xl:static xl:col-span-1">
                  <RemainingQuantity product={product} />
                </div>
              </li>
            ))}
          </ol>
          {products.length > PRODUCTS_PER_PAGE && (
            <nav
              aria-label="เปลี่ยนหน้ารายการสินค้า"
              className="mt-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white/90 px-4 py-3 text-sm sm:flex-row"
            >
              <p className="text-xs text-slate-600">
                แสดง {startIndex + 1}–{startIndex + pageProducts.length} จาก{" "}
                {products.length.toLocaleString("th-TH")} รายการ
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  aria-label="หน้าก่อนหน้า"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage(safePage - 1)}
                  className="rounded-xl border border-blue-200 px-3 py-1.5 font-bold text-blue-700 transition hover:bg-blue-50 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ‹
                </button>
                {pageItems.map((page, index) =>
                  page === "…" ? (
                    <span
                      key={`ellipsis-${index}`}
                      aria-hidden="true"
                      className="px-1 text-slate-400"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      aria-label={`ไปหน้า ${page}`}
                      aria-current={page === safePage ? "page" : undefined}
                      onClick={() => setCurrentPage(page)}
                      className={`h-9 min-w-9 rounded-xl px-2 font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${page === safePage ? "bg-[#0754b8] text-white shadow-md shadow-blue-900/20" : "border border-blue-100 bg-white text-blue-700 hover:bg-blue-50"}`}
                    >
                      {page}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  aria-label="หน้าถัดไป"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage(safePage + 1)}
                  className="rounded-xl border border-blue-200 px-3 py-1.5 font-bold text-blue-700 transition hover:bg-blue-50 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ›
                </button>
              </div>
            </nav>
          )}
          {(loading || switching) && (
            <div
              role="status"
              className="rounded-2xl bg-blue-50/70 px-4 py-16 text-center text-sm text-blue-700"
            >
              <LoadingSpinner label="กำลังโหลดรายการสินค้า" />
            </div>
          )}
          {error && !switching && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 px-4 py-12 text-center text-sm text-rose-700"
            >
              {error}
              {retryButton}
            </div>
          )}
          {!loading && !switching && !error && !products.length && (
            <div
              role="status"
              className="rounded-2xl bg-blue-50/60 px-4 py-16 text-center"
            >
              <Icon
                name="package"
                className="mx-auto mb-3 h-10 w-10 text-blue-300"
              />
              <p className="font-bold text-[#12366b]">ไม่พบรายการสินค้า</p>
              <p className="mt-2 text-sm text-slate-500">
                เลือกบัญชีลูกค้าเพื่อตรวจสอบรายการ Order สินค้า
              </p>
            </div>
          )}
        </div>
        <div
          id="order-picker-panel-pending-cards"
          role="tabpanel"
          aria-labelledby="order-picker-tab-pending-cards"
          hidden={activeTab !== "pendingCards"}
        >
          {pendingBills.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-blue-100 shadow-sm shadow-blue-900/10">
              <table className="min-w-full divide-y divide-blue-100">
                <thead>
                  <tr className="bg-gradient-to-r from-[#527cbd] via-[#28579f] to-[#0754b8] text-left text-xs font-bold text-white sm:text-sm">
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-center">ลำดับ</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">เลขที่ใบงาน</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">วันที่</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">ทะเบียนรถ</th>
                    <th scope="col" className="px-4 py-3">สถานที่รับสินค้า</th>
                    <th scope="col" className="px-4 py-3">รายการสินค้า</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-right">จำนวน</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-center">สถานะ</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-center">การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {pendingBills.map((bill, index) => {
                    const canCancel = CANCELLABLE_SEND_STATUSES.has(
                      (bill.SendStatus || "").trim().toUpperCase(),
                    );
                    const orderNums = Array.from(
                      new Set(
                        bill.lines
                          .map((line) => line.OrderNum?.trim())
                          .filter((num): num is string => Boolean(num)),
                      ),
                    );
                    return (
                      <tr
                        key={bill.OrderCode}
                        onClick={() => setSelectedBill(bill)}
                        className={`cursor-pointer transition-colors hover:bg-blue-100/60 ${index % 2 ? "bg-[#F4F9FF]" : "bg-white"}`}
                      >
                        <td className="whitespace-nowrap px-4 py-3 align-top text-center text-sm font-bold text-[#12366b]">
                          {index + 1}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top">
                          <strong className="block text-sm font-bold leading-5 text-[#0754b8]">
                            {bill.OrderCode}
                          </strong>
                          {orderNums.length > 0 && (
                            <span className="mt-1 block whitespace-nowrap text-[10px] font-semibold text-slate-500 sm:text-[11px]">
                              {orderNums.map((num) => `SO:${num}`).join(", ")}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-xs text-slate-600">
                          {bill.DateSend || "-"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-xs text-slate-600">
                          {bill.CarRegister || "-"}
                        </td>
                        <td className="min-w-32 px-4 py-3 align-top">
                          <PickupLocation product={bill} />
                        </td>
                        <td className="min-w-56 px-4 py-3 align-top">
                          <ul className="space-y-2">
                            {bill.lines.map((line) => (
                              <li
                                key={`${bill.OrderCode}-${line.Line}`}
                                className="flex items-start gap-1.5"
                              >
                                <Icon
                                  name="layers"
                                  className="mt-0.5 h-4 w-4 shrink-0 text-sky-500"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold leading-5 text-[#0754b8]">
                                    {line.ItemCode}
                                  </p>
                                  <p className="break-words text-xs font-medium leading-5 text-[#12366b]">
                                    {line.ItemName}
                                  </p>
                                  {line.TypeSale && (
                                    <div className="mt-1">
                                      <TypeSaleBadge typeSale={line.TypeSale} />
                                    </div>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-right">
                          <ul className="space-y-2">
                            {bill.lines.map((line) => (
                              <li
                                key={`${bill.OrderCode}-${line.Line}-qty`}
                                className="text-lg font-bold tabular-nums text-[#0754b8]"
                              >
                                {formatQuantity(line.NumSend)}{" "}
                                <span className="text-xs font-semibold text-slate-500">
                                  {line.Unit}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-center">
                          <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                            {bill.TxtStatus || bill.SendStatus || "-"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-center">
                          {canCancel ? (
                            <button
                              type="button"
                              disabled={cancelling}
                              aria-label={`ยกเลิกใบขึ้นสินค้า ${bill.OrderCode}`}
                              title="ยกเลิกใบขึ้นสินค้า"
                              onClick={(event) => {
                                event.stopPropagation();
                                setCancelTarget(bill);
                              }}
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-wait disabled:opacity-50"
                            >
                              <Icon name="trash" className="h-4.5 w-4.5" />
                            </button>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {cancelError && (
            <div
              role="alert"
              className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {cancelError}
            </div>
          )}
          {(pendingLoading || switching) && (
            <div
              role="status"
              className="rounded-2xl bg-blue-50/70 px-4 py-16 text-center text-sm text-blue-700"
            >
              <LoadingSpinner label="กำลังโหลดใบขึ้นสินค้าที่ค้างอยู่" />
            </div>
          )}
          {pendingError && !switching && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 px-4 py-12 text-center text-sm text-rose-700"
            >
              {pendingError}
              {retryButton}
            </div>
          )}
          {!pendingLoading && !switching && !pendingError && !pendingBills.length && (
            <div
              role="status"
              className="rounded-2xl bg-blue-50/60 px-4 py-16 text-center"
            >
              <Icon
                name="truck"
                className="mx-auto mb-3 h-10 w-10 text-blue-300"
              />
              <p className="font-bold text-[#12366b]">
                ไม่มีใบขึ้นสินค้าที่ค้างอยู่
              </p>
            </div>
          )}
        </div>
      </section>
      <OrderDetailModal
        product={selectedProduct}
        custID={custID}
        customerName={customerName}
        onClose={() => setSelectedProduct(null)}
      />
      <Modal
        open={Boolean(cancelTarget)}
        onCancel={() => setCancelTarget(null)}
        footer={null}
        centered
        width={440}
      >
        <div className="px-2 py-2 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-500 ring-4 ring-rose-100">
            <Icon name="trash" className="h-7 w-7" />
          </div>
          <h3 className="mt-3 text-lg font-bold text-[#12366b]">
            ยืนยันการยกเลิกใบขึ้นสินค้า
          </h3>
          <p className="mt-3 text-sm text-slate-700">
            คุณแน่ใจว่าจะยกเลิกใช่หรือไม่
          </p>
          {cancelTarget && (
            <p className="mt-1 text-sm font-bold text-rose-600">
              {cancelTarget.OrderCode}
            </p>
          )}
          {(cancelTarget?.SendStatus || "").trim().toUpperCase() === "W" && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
              ใบขึ้นสินค้านี้รับใบงานแล้ว ต้องยืนยันตัวตนด้วย OTP อีกครั้ง
            </p>
          )}
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="rounded-xl border border-slate-200 bg-white px-6 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              ไม่ใช่
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              className="rounded-xl bg-rose-600 px-6 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              ใช่ ยกเลิก
            </button>
          </div>
        </div>
      </Modal>
      <OtpConfirmModal
        open={Boolean(otpBill)}
        custId={custID}
        title="ยืนยัน OTP เพื่อยกเลิกใบขึ้นสินค้า"
        description={
          otpBill ? (
            <p className="text-sm text-gray-800">
              ยกเลิกใบขึ้นสินค้า{" "}
              <span className="font-semibold">{otpBill.OrderCode}</span>
            </p>
          ) : undefined
        }
        onCancel={() => setOtpBill(null)}
        onVerified={() => {
          const bill = otpBill;
          setOtpBill(null);
          if (bill) void doCancelBill(bill);
        }}
      />
      <PendingBillDetailModal
        bill={selectedBill}
        custID={custID}
        customerName={customerName}
        onClose={() => setSelectedBill(null)}
      />
    </div>
  );
}
