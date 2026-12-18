"use client";
import LoadingSpinner from "@/components/LoadingSpinner";

import { useEffect, useState } from "react";
import {
  AppstoreOutlined,
  EnvironmentOutlined,
  StarFilled,
  TableOutlined,
} from "@ant-design/icons";
import AnimatedSection from "./AnimatedSection";
import { RewardDetailModal } from "./RewardDetailModal";
import { useVisibleOnce } from "@/hooks/useVisibleOnce";
import { getRewardsService } from "@/services/shop/rewards";
import type { RewardOrder } from "@/interfaces/reward";
import { getRewardsBaseUrl } from "@/lib/env";
import {
  CUSTOMER_SESSION_CHANGED_EVENT,
  getAuthToken,
  getSessionCustomerId,
} from "@/lib/auth";

type ViewMode = "cards" | "table";

const fallbackRewards: RewardOrder[] = [];

const statusClassMap: Record<RewardOrder["statusType"], string> = {
  pending: "bg-[#f5a623] text-white",
  preparing: "bg-[#7c3aed] text-white",
  shipping: "bg-[#00c1ee] text-white",
  delivered: "bg-[#00bc59] text-white",
  unknown: "bg-gray-400 text-white",
};

const statusClass = (type: RewardOrder["statusType"]) => statusClassMap[type];

function formatPoints(value: number) {
  return value.toLocaleString("th-TH", { minimumFractionDigits: 1 });
}

function RewardCard({
  order,
  onClick,
}: {
  order: RewardOrder;
  onClick: (order: RewardOrder) => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`ดูรายละเอียด ${order.id}`}
      onClick={() => onClick(order)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick(order);
        }
      }}
      className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6 cursor-pointer transition hover:border-gray-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500"
    >
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-4 mb-1">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <h3 className="text-base font-bold text-gray-900 break-all">
            {order.id}
          </h3>
          <span
            className={`text-xs font-medium px-3 py-1 rounded-full w-fit ${statusClass(
              order.statusType,
            )}`}
          >
            {order.status}
          </span>
        </div>
        <div className="text-left sm:text-right">
          <div className="inline-flex items-center gap-1 bg-gray-100 text-gray-900 text-sm font-bold px-3 py-1 rounded-full">
            <StarFilled className="text-xs" />
            {formatPoints(order.total)}
          </div>
          <p className="text-xs text-gray-500 mt-1">{order.tier}</p>
        </div>
      </div>
      <p className="text-sm text-gray-500 mb-4">{order.date}</p>

      <div className="border-t border-gray-100 pt-4 space-y-2">
        {order.items.map((item, index) => (
          <div
            key={index}
            className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 sm:gap-4"
          >
            <p className="text-sm text-gray-700">
              {item.name} <span className="text-gray-500">x{item.qty}</span>
            </p>
            <p className="text-sm font-medium text-gray-700 sm:whitespace-nowrap text-left sm:text-right">
              {formatPoints(item.points)} คะแนน
            </p>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-1 text-xs text-gray-500 mt-4">
        <EnvironmentOutlined className="mt-0.5 text-red-500 shrink-0" />
        <span>{order.address}</span>
      </div>
    </div>
  );
}

export default function Reward() {
  const [view, setView] = useState<ViewMode>("cards");
  const [rewards, setRewards] = useState<RewardOrder[]>(fallbackRewards);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<RewardOrder | null>(null);
  const [sectionRef, visible] = useVisibleOnce<HTMLElement>();
  const [sessionTick, setSessionTick] = useState(0);

  useEffect(() => {
    const handleChanged = () => setSessionTick((tick) => tick + 1);
    window.addEventListener(CUSTOMER_SESSION_CHANGED_EVENT, handleChanged);
    return () =>
      window.removeEventListener(CUSTOMER_SESSION_CHANGED_EVENT, handleChanged);
  }, []);

  // Fetch only when the section scrolls into view — it is below the fold,
  // and firing it on mount competes for connections with critical requests.
  useEffect(() => {
    if (!visible) return;

    let cancelled = false;
    const controller = new AbortController();

    async function fetchRewards() {
      const custId = getSessionCustomerId();
      const token = getAuthToken();
      if (!custId || !token) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      const result = await getRewardsService(
        { custId, token, limit: 5 },
        controller.signal,
      );

      if (cancelled) return;

      if (!result.success) {
        setError(result.error ?? "ไม่สามารถโหลดข้อมูลรางวัลได้");
      } else if (result.data && result.data.length > 0) {
        setRewards(result.data);
      }

      setIsLoading(false);
    }

    fetchRewards();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [visible, sessionTick]);

  return (
    <section ref={sectionRef} className="py-12 bg-gray-50">
      <AnimatedSection className="max-w-[90%] mx-auto px-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              REWARD
            </h2>
            <p className="text-blue-500 text-sm">รายการสินค้าแลกแต้ม</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 border border-gray-200 rounded-lg p-1 bg-white">
              <button
                onClick={() => setView("cards")}
                aria-label="cards view"
                className={`w-8 h-8 flex items-center justify-center rounded-md transition ${
                  view === "cards"
                    ? "bg-primary-600 text-white"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
              >
                <AppstoreOutlined />
              </button>
              <button
                onClick={() => setView("table")}
                aria-label="table view"
                className={`w-8 h-8 flex items-center justify-center rounded-md transition ${
                  view === "table"
                    ? "bg-primary-600 text-white"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
              >
                <TableOutlined />
              </button>
            </div>
            <a
              href={`${getRewardsBaseUrl()}/history`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-600 text-sm font-medium hover:text-primary-900 hidden sm:inline"
            >
              ดูทั้งหมด
            </a>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-500">
            <LoadingSpinner label="กำลังโหลดข้อมูลรางวัล" />
          </div>
        ) : error ? (
          <div className="text-center py-12 text-red-500">{error}</div>
        ) : rewards.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            ยังไม่มีรายการแลกแต้ม
          </div>
        ) : view === "cards" ? (
          <div className="space-y-4">
            {rewards.map((order) => (
              <RewardCard
                key={order.id}
                order={order}
                onClick={setSelectedOrder}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto border border-gray-200 rounded-xl bg-white">
            <table className="w-full text-sm min-w-[900px]">
              <thead className="bg-[#031b63] text-white">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">
                    เลขที่คำสั่งซื้อ
                  </th>
                  <th className="text-left px-4 py-3 font-medium">สถานะ</th>
                  <th className="text-left px-4 py-3 font-medium">วันที่</th>
                  <th className="text-left px-4 py-3 font-medium">
                    รายการสินค้า
                  </th>
                  <th className="text-left px-4 py-3 font-medium">
                    ที่อยู่จัดส่ง
                  </th>
                  <th className="text-right px-4 py-3 font-medium">คะแนนรวม</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rewards.map((order) => (
                  <tr
                    key={order.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`ดูรายละเอียด ${order.id}`}
                    onClick={() => setSelectedOrder(order)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedOrder(order);
                      }
                    }}
                    className="hover:bg-gray-50 cursor-pointer transition focus:outline-none focus:bg-gray-50"
                  >
                    <td className="px-4 py-3 text-gray-900 font-medium">
                      {order.id}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-medium px-3 py-1 whitespace-nowrap rounded-full ${statusClass(
                          order.statusType,
                        )}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{order.date}</td>
                    <td className="px-4 py-3 text-gray-700">
                      <ul className="space-y-1">
                        {order.items.map((item, index) => (
                          <li key={index}>
                            {item.name}{" "}
                            <span className="text-gray-500">x{item.qty}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-4 py-3 text-gray-500 max-w-[200px]">
                      {order.address}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-gray-900">
                      {formatPoints(order.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AnimatedSection>
      <RewardDetailModal
        order={selectedOrder}
        open={selectedOrder !== null}
        onClose={() => setSelectedOrder(null)}
      />
    </section>
  );
}
