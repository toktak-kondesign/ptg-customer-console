"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { Input, Table, Tag, Tooltip } from "antd";
import type { TableColumnsType } from "antd";
import { formatDateTimeThai } from "@/utils/dateTimeFormatUtils";
import { useTheme } from "@/context/ThemeContext";
import { ConfigProvider, theme as antdTheme } from "antd";

interface ScaleCheckLog {
  LogID: string;
  RunID: number;
  CheckID: string;
  OldEmpcode: string | null;
  OldWeightSupplier: number | null;
  OldIsPay: number | null;
  OldPayDate: string | null;
  OldIsInActive: number;
  NewEmpcode: string | null;
  NewWeightSupplier: number | null;
  NewIsPay: number | null;
  NewPayDate: string | null;
  NewIsInActive: number;
  ActionName: string;
  UpdateBy: string;
  UpdateDate: string;
  ChangeDetail: string;
}

const actionColors: Record<string, string> = {
  UPDATE_PAYMEN: "blue",
  UPDATE_INACTIVE: "red",
};

export default function ScaleCheckLogPage() {
  const { theme: appTheme } = useTheme();
  const [logs, setLogs] = useState<ScaleCheckLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [empNameMap, setEmpNameMap] = useState<Record<string, string>>({});
  const [fetchedEmpCodes, setFetchedEmpCodes] = useState<Set<string>>(new Set());

  const fetchLogs = useCallback(async (search: string) => {
    setLoading(true);
    try {
      const response = await fetch(
        `/nextapi/scale-check/log/?keyword=${encodeURIComponent(search)}`
      );
      if (!response.ok) throw new Error("Failed to fetch logs");
      const json = await response.json() as { data?: ScaleCheckLog[] };
      setLogs(json.data ?? []);
    } catch (error) {
      console.error("[ScaleCheckLog] fetch error:", error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchLogs(keyword), 300);
    return () => clearTimeout(timer);
  }, [keyword, fetchLogs]);

  useEffect(() => {
    const codes = Array.from(
      new Set(
        logs
          .map((r) => r.UpdateBy)
          .filter((code): code is string => !!code)
      )
    ).filter((code) => !fetchedEmpCodes.has(code));
    if (codes.length === 0) return;
    const codesToFetch = new Set(codes);
    setFetchedEmpCodes((prev) => {
      const next = new Set(prev);
      codesToFetch.forEach((code) => next.add(code));
      return next;
    });
    Promise.all(
      codes.map(async (code) => {
        try {
          const response = await fetch(`/nextapi/emp/person/${encodeURIComponent(code)}`);
          if (!response.ok) return null;
          const json = (await response.json()) as {
            results?: { personFullName?: string };
          };
          return { code, name: json.results?.personFullName };
        } catch (error) {
          console.error("[ScaleCheckLog] fetch emp name error:", error);
          return null;
        }
      })
    ).then((results) => {
      setEmpNameMap((prev) => {
        const next = { ...prev };
        results.forEach((item) => {
          if (item?.name) next[item.code] = item.name;
        });
        return next;
      });
    });
  }, [logs, fetchedEmpCodes]);

  const columns: TableColumnsType<ScaleCheckLog> = [
    {
      title: "Log ID",
      dataIndex: "LogID",
      key: "LogID",
      width: 80,
    },
    {
      title: "CheckID",
      dataIndex: "CheckID",
      key: "CheckID",
      width: 140,
    },
    {
      title: "RunID",
      dataIndex: "RunID",
      key: "RunID",
      width: 80,
    },
    {
      title: "Action",
      dataIndex: "ActionName",
      key: "ActionName",
      width: 140,
      render: (value: string) => (
        <Tag color={actionColors[value] || "default"}>{value}</Tag>
      ),
    },
    {
      title: "ผู้บันทึกการแก้ไข",
      dataIndex: "UpdateBy",
      key: "UpdateBy",
      width: 160,
      render: (value: string) => {
        const name = empNameMap[value];
        return name ? `${value} | ${name}` : value;
      },
    },
    {
      title: "วันที่แก้ไข",
      dataIndex: "UpdateDate",
      key: "UpdateDate",
      width: 160,
      sorter: (a, b) => new Date(a.UpdateDate).getTime() - new Date(b.UpdateDate).getTime(),
      defaultSortOrder: "descend",
      render: (value: string) => formatDateTimeThai(value),
    },
    {
      title: "รายละเอียดการเปลี่ยนแปลง",
      dataIndex: "ChangeDetail",
      key: "ChangeDetail",
      width: 200,
    },
    {
      title: "Empcode (เดิม)",
      dataIndex: "OldEmpcode",
      key: "OldEmpcode",
      width: 110,
      render: (v: string | null) => v ?? "-",
    },
    {
      title: "Empcode (ใหม่)",
      dataIndex: "NewEmpcode",
      key: "NewEmpcode",
      width: 110,
      render: (v: string | null) => v ?? "-",
    },
    {
      title: "น้ำหนัก SCG (เดิม)",
      dataIndex: "OldWeightSupplier",
      key: "OldWeightSupplier",
      width: 120,
      align: "right",
      render: (v: number | null) => v ?? "-",
    },
    {
      title: "น้ำหนัก SCG (ใหม่)",
      dataIndex: "NewWeightSupplier",
      key: "NewWeightSupplier",
      width: 120,
      align: "right",
      render: (v: number | null) => v ?? "-",
    },
    {
      title: "IsInActive (เดิม)",
      dataIndex: "OldIsInActive",
      key: "OldIsInActive",
      width: 100,
      align: "center",
      render: (v: number) => (v ? "ใช่" : "-"),
    },
    {
      title: "IsInActive (ใหม่)",
      dataIndex: "NewIsInActive",
      key: "NewIsInActive",
      width: 100,
      align: "center",
      render: (v: number) => (v ? "ใช่" : "-"),
    },
  ];

  return (
    <ConfigProvider
      theme={{
        algorithm:
          appTheme === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#465fff",
          borderRadius: 8,
          fontFamily: "inherit",
        },
      }}
    >
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1400px]">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-800 dark:text-white">
              ประวัติการทำรายการบันทึกตรวจสอบน้ำหนัก
            </h1>
            <a
              href="/weight-monitoring"
              className="text-sm text-brand-500 hover:underline"
            >
              ← กลับหน้าหลัก
            </a>
          </div>

          <div className="mb-4">
            <Input
              placeholder="ค้นหา (ActionName, UpdateBy, ChangeDetail)"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              allowClear
              className="max-w-md"
              size="large"
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
            <Table<ScaleCheckLog>
              tableLayout="auto"
              loading={loading}
              rowKey="LogID"
              columns={columns}
              dataSource={logs}
              scroll={{ x: "max-content" }}
              pagination={{
                pageSize: 50,
                showTotal: (total) => `ทั้งหมด ${total} รายการ`,
                showSizeChanger: true,
                pageSizeOptions: ["20", "50", "100"],
              }}
              locale={{ emptyText: "ไม่มีประวัติการทำรายการ" }}
            />
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
}
