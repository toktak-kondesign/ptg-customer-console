"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Key } from "react";
import Image from "next/image";
import Link from "next/link";
import { Checkbox, ConfigProvider, DatePicker, Input, Popover, Table, theme as antdTheme, Tooltip } from "antd";
import type { TableColumnsType } from "antd";
import { MinusCircleOutlined,ReloadOutlined } from "@ant-design/icons";
import dayjs, { Dayjs } from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import "dayjs/locale/th";
import Swal from "sweetalert2";
import { useTheme } from "@/context/ThemeContext";
import Badge from "@/components/ui/badge/Badge";
import { formatNumThousand } from "@/utils/numberUtils";
import { formatDateTimeThai, formatDateTimeThaiUTC } from "@/utils/dateTimeFormatUtils";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { MOCK_DRIVERS } from "./mockData";
import type { ApiScaleCheckRecord, WeightCheckRecord } from "./types";
import WeightRecordModal, { RecordEdit } from "./components/WeightRecordModal";
import InactiveRecordsModal from "./components/InactiveRecordsModal";
import { checkWeightMonitoringSession, getWeightMonitoringUser } from "@/services/weightMonitoringAuth";

dayjs.extend(buddhistEra);
dayjs.locale("th");

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

const TABLE_SCROLL_X = "max-content";

const THAI_MONTHS_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

export default function WeightMonitoringPage() {
  const { theme: appTheme } = useTheme();
  const mounted = useMounted();
  const [currentMonth, setCurrentMonth] = useState<Dayjs>(dayjs());
  const [selectedKeys, setSelectedKeys] = useState<Key[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(currentMonth.year());
  const [recordEdits, setRecordEdits] = useState<Record<string, RecordEdit>>({});
  const [fetchedRecords, setFetchedRecords] = useState<WeightCheckRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [pdfExportData, setPdfExportData] = useState<WeightCheckRecord[] | null>(null);
  const pdfRef = useRef<HTMLDivElement>(null);
  const [empNameMap, setEmpNameMap] = useState<Record<string, string>>({});
  const [fetchedEmpCodes, setFetchedEmpCodes] = useState<Set<string>>(new Set());

  useEffect(() => {
    checkWeightMonitoringSession();
    const interval = setInterval(() => checkWeightMonitoringSession(), 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchRecords = async () => {
      setLoading(true);
      const month = currentMonth.format("YYYY-MM");
      const url = `/nextapi/scale-check?month=${month}`;
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch scale-check data");
        const json = await response.json() as { data: ApiScaleCheckRecord[] };
        const apiRecords = json.data ?? [];
        if (!cancelled) {
          setFetchedRecords(
            apiRecords.map((record) => ({
              numQ: record.NumQ,
              numT: record.NumT,
              WeightSupplier: record.WeightSupplier ?? 0,
              runId: record.RunID,
              checkId: record.CheckID,
              carRegister: record.CarRegister,
              cardId: record.CardID,
              driverId: record.DriverID,
              driverName: record.DriverName.trim(),
              empCode: record.Empcode ?? "",
              weightIn: record.WeightIn,
              dateIn: record.DateIn,
              gateIn: record.GateIn,
              weightOut: record.WeightOut,
              dateOut: record.DateOut ?? "",
              gateOut: record.GateOut,
              recordDate: record.RecordDate,
              remark: record.Remark,
              isInActive: record.IsInActive,
              printCount: record.PrintCount,
              isPay: Number(record.IsPay) || 0,
              payDate: String(record.PayDate ?? ""),
              originalNumQ: record.NumQ,
              originalNumT: record.NumT,
              originalDriverName: record.DriverName.trim(),
            }))
          );
        }
      } catch (error) {
        console.error("[WeightMonitoring] fetch error:", error);
        if (!cancelled) setFetchedRecords([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const timer = setTimeout(fetchRecords, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [currentMonth, refresh]);

  useEffect(() => {
    const codes = Array.from(
      new Set(
        fetchedRecords
          .map((r) => r.empCode)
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
          console.error("[WeightMonitoring] fetch emp name error:", error);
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
  }, [fetchedRecords, fetchedEmpCodes]);

  useEffect(() => {
    if (!pdfExportData || !pdfRef.current) return;
    const timer = setTimeout(async () => {
      try {
        const canvas = await html2canvas(pdfRef.current!);
        const imgData = canvas.toDataURL("image/png");
        const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const imgWidth = pageWidth;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        doc.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        while (heightLeft > 0) {
          position = heightLeft - imgHeight;
          doc.addPage();
          doc.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
        doc.save(`weight-scg-${dayjs().format("YYYYMMDD-HHmmss")}.pdf`);
      } catch (error) {
        console.error("[WeightMonitoring] PDF export error:", error);
      } finally {
        setPdfExportData(null);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [pdfExportData]);

  const records = useMemo(() => {
    const search = keyword.trim().toLowerCase();
    const mapped = fetchedRecords.map((record) => {
      const edit = recordEdits[record.checkId];
      const resolvedName =
        (record.empCode && empNameMap[record.empCode]) || record.driverName;
      const base = {
        ...record,
        driverName: resolvedName,
      };
      if (!edit) return base;
      return {
        ...base,
        numT: edit.numT,
        driverId: edit.driverId,
        driverName: edit.driverName || resolvedName,
      };
    });

    const autoRemarks = ["PCAUTO-01", "PCAUTO-02"];
    const visible = mapped.filter((record) => {
      if (record.weightOut > record.weightIn) return false;
      const remark = String(record.remark ?? "").trim();
      return !autoRemarks.some((mark) => remark.includes(mark));
    });

    if (!search) return visible;

    return visible.filter((record) => {
      const fields = [
        record.checkId,
        record.carRegister,
        record.driverId,
        record.driverName,
        record.empCode,
      ].map((value) => String(value ?? "").toLowerCase());
      return fields.some((value) => value.includes(search));
    });
  }, [fetchedRecords, recordEdits, empNameMap, keyword]);

  const selectedRecords = useMemo(
    () => records.filter((record) => selectedKeys.includes(record.checkId)),
    [records, selectedKeys],
  );

  const isCurrentMonth = useMemo(
    () => mounted && currentMonth.isSame(dayjs(), "month"),
    [currentMonth, mounted],
  );

  const selectableRecords = useMemo(
    () => records.filter((record) => record.isPay !== 1),
    [records]
  );

  const allSelected = useMemo(
    () => selectedKeys.length > 0 && selectedKeys.length === selectableRecords.length,
    [selectedKeys, selectableRecords]
  );

  const indeterminate = useMemo(
    () => selectedKeys.length > 0 && selectedKeys.length < selectableRecords.length,
    [selectedKeys, selectableRecords]
  );

  const handleChangeMonth = (offset: number) => {
    setCurrentMonth((prev) => prev.add(offset, "month"));
    setSelectedKeys([]);
  };

  const handleGoToCurrentMonth = () => {
    setCurrentMonth(dayjs());
    setSelectedKeys([]);
    setPickerYear(dayjs().year());
    setIsMonthPickerOpen(false);
  };

  const handlePickMonth = (value: Dayjs | null) => {
    if (!value) return;
    setCurrentMonth(value);
    setSelectedKeys([]);
  };

  const handleMonthPickerOpenChange = (open: boolean) => {
    if (open) setPickerYear(currentMonth.year());
    setIsMonthPickerOpen(open);
  };

  const handleSelectMonth = (monthIndex: number) => {
    setCurrentMonth(dayjs().year(pickerYear).month(monthIndex).date(1));
    setSelectedKeys([]);
    setIsMonthPickerOpen(false);
  };

  const handleOpenSaveModal = () => {
    if (selectedRecords.length === 0) return;
    if (selectedRecords.some((r) => r.isPay === 1)) return;
    setIsModalOpen(true);
  };

  const handleRowDoubleClick = (record: WeightCheckRecord) => {
    if (record.isPay === 1) return;
    setSelectedKeys([record.checkId]);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSaveModal = async (edits: Record<string, RecordEdit>) => {
    try {
      const user = getWeightMonitoringUser();
      await Promise.all(
        Object.entries(edits).map(async ([checkId, edit]) => {
          const record = fetchedRecords.find((r) => r.checkId === checkId);
          if (!record) return;
          const payload = {
            RunID: record.runId,
            Empcode: edit.driverId,
            WeightSupplier: edit.numT,
            LastUpdateBy: user?.personCode || user?.username || "PMS",
            ActionName: "UPDATE_PAYMEN",
            ChangeDetail: "อัปเดตข้อมูลการจ่ายเงินและน้ำหนักผู้ผลิต",
          };
          console.log("[WeightMonitoring] save payload:", payload);
          const response = await fetch("/nextapi/scale-check", {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          });
          if (!response.ok) {
            const data = (await response.json().catch(() => ({}))) as { error?: string };
            throw new Error(data?.error || `Failed to update record ${record.checkId}`);
          }
        })
      );
      setRecordEdits((prev) => {
        const next = { ...prev };
        Object.entries(edits).forEach(([checkId, edit]) => {
          next[checkId] = { ...edit };
        });
        return next;
      });
      setIsModalOpen(false);
      setSelectedKeys([]);
      setRefresh((prev) => prev + 1);
      Swal.fire({
        title: "สำเร็จ!",
        text: "บันทึกตรวจสอบน้ำหนักเรียบร้อยแล้ว",
        icon: "success",
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error("[WeightMonitoring] save error:", error);
      Swal.fire({
        title: "ผิดพลาด!",
        text: error instanceof Error ? error.message : "ไม่สามารถบันทึกข้อมูลได้",
        icon: "error",
        showConfirmButton: true,
      });
    }
  };

  const handleRemove = async (record: WeightCheckRecord) => {
    if (record.isPay === 1) return;
    const confirm = await Swal.fire({
      title: "ยืนยันการนำรายการออก",
      text: "คุณต้องการนำรายการนี้ออกใช่หรือไม่?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ใช่, นำออก",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#d33",
    });
    if (!confirm.isConfirmed) return;

    try {
      const user = getWeightMonitoringUser();
      const response = await fetch("/nextapi/scale-check", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          RunID: record.runId,
          IsInActive: 1,
          LastUpdateBy: user?.personCode || user?.username || "PMS",
          ActionName: "UPDATE_INACTIVE",
          ChangeDetail: "นำรายการออก",
        }),
      });
      if (!response.ok) throw new Error("Failed to remove record");
      setFetchedRecords((prev) => prev.filter((r) => r.checkId !== record.checkId));
      Swal.fire({
        title: "สำเร็จ!",
        text: "นำรายการออกแล้ว",
        icon: "success",
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error("[WeightMonitoring] remove error:", error);
      Swal.fire({
        title: "ผิดพลาด!",
        text: "ไม่สามารถนำรายการออกได้",
        icon: "error",
        showConfirmButton: true,
      });
    }
  };

  const getExportRows = () =>
    records.filter(
      (r) =>
        (r.WeightSupplier ?? 0) > 0 &&
        (r.WeightSupplier ?? 0)
        // (r.WeightSupplier ?? 0) !== (r.originalNumT ?? 0)
    );

  const handleExportExcel = () => {
    const rows = getExportRows();
    if (rows.length === 0) return;
    const data = rows.map((r) => ({
      "เลขที่ตรวจสอบ": r.checkId,
      "ทะเบียนรถ": r.carRegister,
      "พนักงานขับรถ": r.empCode ? `${r.driverName} *` : r.driverName,
      "จำนวนคิว": r.numQ,
      "จำนวนตัน (PTG)": r.numT,
      "จำนวนตัน (SCG)": r.WeightSupplier,
      "น้ำหนักเข้า (กก.)": r.weightIn,
      "น้ำหนักออก (กก.)": r.weightOut,
      "วันที่บันทึก": formatDateTimeThai(r.recordDate),
      "หมายเหตุ": r.remark,
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "SCG");
    const output = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([output], { type: "application/octet-stream" });
    saveAs(blob, `weight-scg-${dayjs().format("YYYYMMDD-HHmmss")}.xlsx`);
  };

  const handleExportPdf = () => {
    const rows = getExportRows();
    if (rows.length === 0) return;
    setPdfExportData(rows);
  };

  const columns: TableColumnsType<WeightCheckRecord> = [
    {
      title: "เลขที่ตรวจสอบ (CheckID)", dataIndex: "checkId", key: "checkId", minWidth: 180, fixed: "left",
      render: (value: string, record: WeightCheckRecord) => (
        <div className="flex items-center justify-between">
          <span className="font-medium text-gray-900 dark:text-white">{value}</span>
          {record.isPay !== 1 && (
            <Tooltip title="นำรายการออก">
              <MinusCircleOutlined
                className="cursor-pointer text-lg !text-red-500 hover:text-red-700"
                onClick={() => handleRemove(record)}
              />
            </Tooltip>
          )}
        </div>
      ),
    },
    { title: "ทะเบียนรถ", dataIndex: "carRegister", key: "carRegister", minWidth: 100, fixed: "left", sorter: (a, b) => a.carRegister.localeCompare(b.carRegister)},

    {
      title: "พนักงานขับรถ",
      dataIndex: "driverName",
      key: "driverName",
      minWidth: 150,
      sorter: (a, b) => a.driverName.localeCompare(b.driverName),
      render: (value: string, record: WeightCheckRecord) => {
        const originalDriverName = record.originalDriverName ?? value;
        const hasChanged = originalDriverName !== value;
        if (!hasChanged) return value;
        return (
          <div className="whitespace-nowrap">
            <span className="text-gray-400 line-through">{originalDriverName}</span>
            <span className="mx-1 text-gray-300">|</span>
            <span className="font-medium text-gray-900 dark:text-white">{value}</span>
          </div>
        );
      },
    },
     {
      title: "จำนวนคิว",
      dataIndex: "numQ",
      key: "numQ",
      minWidth: 80,
      align: "right",
      render: (value: number, record: WeightCheckRecord) => {
        const originalNumQ = record.originalNumQ ?? value;
        const hasChanged = originalNumQ !== value;
        if (!hasChanged) {
          return (
            <span className={value < 0 ? "font-medium text-error-500" : ""}>
              {formatNumThousand(value, 2, true)}
            </span>
          );
        }
        return (
          <div className="whitespace-nowrap text-right">
            <span className="text-gray-400 line-through">
              {formatNumThousand(originalNumQ, 2, true)}
            </span>
            <span className="mx-1 text-gray-300">|</span>
            <span className={value < 0 ? "font-medium text-error-500" : "font-medium text-gray-900 dark:text-white"}>
              {formatNumThousand(value, 2, true)}
            </span>
          </div>
        );
      },
    },
    {
      title: "จำนวนตัน (PTG)",
      dataIndex: "numT",
      key: "numT",
      minWidth: 115,
      align: "right",
      render: (value: number, record: WeightCheckRecord) => {
        const originalNumT = record.originalNumT ?? value;
        const hasChanged = originalNumT !== value;
        if (!hasChanged) {
          return (
            <span className={value < 0 ? "font-medium text-error-500" : ""}>
              {formatNumThousand(value, 2, true)}
            </span>
          );
        }
        return (
          <div className="whitespace-nowrap text-right">
            <span className="text-gray-400 line-through">
              {formatNumThousand(originalNumT, 2, true)}
            </span>
            <span className="mx-1 text-gray-300">|</span>
            <span className={value < 0 ? "font-medium text-error-500" : "font-medium text-gray-900 dark:text-white"}>
              {formatNumThousand(value, 2, true)}
            </span>
          </div>
        );
      },
    },
    
    {
      title: "จำนวนตัน (SCG)",
      dataIndex: "WeightSupplier",
      key: "WeightSupplier",
      minWidth: 115,
      align: "right",
      render: (value: number, record: WeightCheckRecord) => {
        const originalNumT = record.originalNumT ?? value;
        const hasChanged = originalNumT !== value;
        if (!hasChanged) {
          return (
            <span className={value < 0 ? "font-medium text-error-500" : ""}>
              {formatNumThousand(value, 2, true)}
            </span>
          );
        }
        return (
          <div className="whitespace-nowrap text-right">
            <span className={`${hasChanged && value > 0 ? "text-gray-400 line-through" : ""}`}>
              {formatNumThousand(0, 2, true)}
            </span>
            <span className="mx-1 text-gray-300">{hasChanged && value > 0 ? "|" : ""}</span>
            <span className={value < 0 ? "font-medium text-error-500" : "font-medium text-green-600 dark:text-white"}>
              {value > 0 ? formatNumThousand(value, 2, true):""}
            </span>
          </div>
        );
      },
    },
    {
      title: "น้ำหนักเข้า (กก.)",
      dataIndex: "weightIn",
      key: "weightIn",
      minWidth: 130,
      align: "right",
      render: (value: number) => formatNumThousand(value, 0),
    },
    {
      title: "น้ำหนักออก (กก.)",
      dataIndex: "weightOut",
      key: "weightOut",
      minWidth: 130,
      align: "right",
      render: (value: number) => formatNumThousand(value, 0),
    },
    {
      title: "วันที่บันทึก",
      dataIndex: "recordDate",
      key: "recordDate",
      minWidth: 130,
      sorter: (a, b) => new Date(a.recordDate).getTime() - new Date(b.recordDate).getTime(),
      render: (value: string) => formatDateTimeThaiUTC(value),
    }, 
    { title: "หมายเหตุ", dataIndex: "remark", key: "remark", minWidth: 130 },
  ];

  const monthPickerContent = (
    <div className="w-64 p-3">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          aria-label="ปีก่อนหน้า"
          onClick={() => setPickerYear((y) => y - 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-brand-500 dark:text-gray-400 dark:hover:bg-white/5"
        >
          ‹
        </button>
        <span className="text-sm font-semibold text-gray-800 dark:text-white/90">
          {pickerYear + 543}
        </span>
        <button
          type="button"
          aria-label="ปีถัดไป"
          onClick={() => setPickerYear((y) => y + 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-brand-500 dark:text-gray-400 dark:hover:bg-white/5"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {THAI_MONTHS_SHORT.map((month, index) => {
          const isSelected =
            index === currentMonth.month() && pickerYear === currentMonth.year();
          return (
            <button
              key={month}
              type="button"
              onClick={() => handleSelectMonth(index)}
              className={[
                "rounded-md px-1 py-2 text-sm font-medium transition",
                isSelected
                  ? "bg-brand-500 text-white"
                  : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5",
              ].join(" ")}
            >
              {month}
            </button>
          );
        })}
      </div>
      <div className="mt-3 border-t border-gray-200 pt-2 dark:border-gray-700">
        <button
          type="button"
          onClick={handleGoToCurrentMonth}
          className="w-full rounded-md py-1.5 text-sm font-medium text-brand-500 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
        >
          เดือนปัจจุบัน
        </button>
      </div>
    </div>
  );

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
      <div className="weight-monitoring-page container mx-auto px-4 py-6">
        <nav className="mb-4 text-sm">
          <Link
            href="/"
            className="text-gray-500 transition-colors hover:text-brand-500 dark:text-gray-400"
          >
            หน้าพนักงาน
          </Link>
          <span className="mx-1.5 text-gray-300 dark:text-gray-600">|</span>
          <span className="text-gray-700 dark:text-gray-300">
            รายการบันทึกตรวจสอบน้ำหนัก
          </span>
        </nav>

        <div className="flex flex-col gap-4 rounded-2xl sticky top-0 z-10 border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03] sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Image
              src="/icons/triangleIcon.svg"
              alt=""
              width={40}
              height={40}
              className="mt-1 shrink-0"
            />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                รายการบันทึกตรวจสอบน้ำหนัก
              </p>
              <DatePicker
                picker="month"
                value={currentMonth}
                onChange={handlePickMonth}
                allowClear={false}
                variant="borderless"
                suffixIcon={null}
                inputReadOnly
                format={(value) => `${value.format("MMMM")} ${value.year() + 543}`}
                className="!w-auto !p-0 [&_input]:!w-auto [&_input]:!cursor-pointer [&_input]:!caret-transparent [&_input]:!text-title-sm [&_input]:!font-bold [&_input]:!text-brand-500"
              />
              <div className="mt-2 inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleChangeMonth(-1)}
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ‹
                </button>
                <Popover
                  content={monthPickerContent}
                  trigger="click"
                  open={isMonthPickerOpen}
                  onOpenChange={handleMonthPickerOpenChange}
                  placement="bottom"
                >
                  <button
                    type="button"
                    aria-label="เลือกเดือน"
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-400 transition hover:bg-gray-100 hover:text-brand-500 dark:border-gray-700 dark:text-gray-500 dark:hover:bg-white/5"
                  >
                    <span className="block h-1.5 w-1.5 rounded-full bg-current" />
                  </button>
                </Popover>
                <button
                  type="button"
                  onClick={() => handleChangeMonth(1)}
                  aria-label="เดือนถัดไป"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-200"
                >
                  ›
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {(
              <button
                type="button"
                onClick={handleOpenSaveModal}
                disabled={selectedRecords.length === 0 || selectedRecords.some((r) => r.isPay === 1)}
                className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
              >
                บันทึกตรวจสอบน้ำหนัก
                {selectedRecords.length > 0 ? ` (${selectedRecords.length})` : ""}
              </button>
            )}
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex gap-2 rounded-lg bg-[#018235] px-4 py-2 text-sm font-medium text-white shadow-theme-xs transition hover:bg-[#10b352]"
            >
              <img src="/icons/excel-file.png" alt="Excel" className="h-6 w-6" />
              Excel
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="flex gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-theme-xs transition hover:bg-red-700"
            >
              <img src="/icons/pdf.png" alt="PDF" className="h-6 w-6" />
              PDF
            </button>
          </div>
        </div>

       

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-theme-xs dark:border-gray-800 dark:bg-white/[0.03] notFixedColumn">
         <div className="flex justify-between items-center">
          <button
            type="button"
            onClick={() => setShowInactive(true)}
            className="flex gap-2 rounded-lg bg-gray-700 px-4 py-2 text-sm font-medium text-white shadow-theme-xs transition hover:bg-gray-800"
          >
          <img src="/icons/customer-retention.png" alt="แสดงรายการที่เคยนำออก" className="h-6 w-6" /> แสดงรายการที่เคยนำออก
          </button>
          <div className="mt-4 justify-end flex flex-1 items-center gap-2 mb-2">
            <span>คำค้น</span>
            <Input
              placeholder="ค้นหา (CheckID, DriverID, DriverName, Empcode, ทะเบียนรถ)"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              allowClear
              className="max-w-sm"
            />
          </div>
        </div>    
          <Table<WeightCheckRecord>
            tableLayout="auto"
            loading={loading}
            rowKey="checkId"
            columns={columns}
            dataSource={records}
            onRow={(record) => ({
              onDoubleClick: () => handleRowDoubleClick(record),
            })}
            rowSelection={
              selectableRecords.length > 0
                ? {
                    selectedRowKeys: selectedKeys,
                    onChange: (keys) => setSelectedKeys(keys),
                    fixed: true,
                    columnWidth: 48,
                    getCheckboxProps: (record) => ({ disabled: record.isPay === 1 }),
                    renderCell: (checked, record, index, originNode) =>
                      record.isPay === 1 ? (
                        <span className="paid-ribbon">PAID</span>
                      ) : (
                        originNode
                      ),
                    columnTitle: (
                      <Tooltip title="เลือกทั้งหมดเพื่อบันทึกตรวจสอบน้ำหนัก">
                        <Checkbox
                          checked={allSelected}
                          indeterminate={indeterminate}
                          onChange={(e) =>
                            setSelectedKeys(
                              e.target.checked ? (selectableRecords.map((r) => r.checkId) as Key[]) : []
                            )
                          }
                        />
                      </Tooltip>
                    ),
                  }
                : undefined
            }
            rowClassName={(record) => {
                const driverId = String(record.driverId ?? '').trim();
                const empCode = String(record.empCode ?? '').trim();
                const weightSupplier = String(record.WeightSupplier ?? '').trim();
                const numT = String(record.numT ?? '').trim();

              // เงื่อนไขชุดที่ 1: driverId และ empCode ไม่ว่าง และไม่เท่ากัน
              const isDriverChanged = driverId !== "" && empCode !== "" && driverId !== empCode;
              
              // เงื่อนไขชุดที่ 2: WeightSupplier และ numT ไม่ว่าง และไม่เท่ากัน
              const isWeightChanged = weightSupplier !== "" && parseFloat(weightSupplier) > 0 && numT !== "" && weightSupplier !== numT;
              console.log('weightSupplier:'+weightSupplier);
              console.log('numT:'+numT);
              console.log('isWeightChanged:'+isWeightChanged);
              return isDriverChanged || isWeightChanged ? "bg-green-50" : "";
            }}

            components={{
              header: {
                cell: (props) => (
                  <th {...props} style={{ ...props.style, backgroundColor: "#e4e7ec", whiteSpace: "nowrap" }} />
                ),
              },
            }}
            scroll={{ x: TABLE_SCROLL_X }}
            sticky={{ offsetHeader: 100 }}
            pagination={{pageSize: records.length, showTotal: (total) => `ทั้งหมด ${total} รายการ` }}
            locale={{
              emptyText: `ไม่มีรายการตรวจสอบน้ำหนักในเดือน ${currentMonth.format("MMMM")} ${currentMonth.year() + 543}`,
            }}
          />
        </div>

        {pdfExportData && (
          <div
            ref={pdfRef}
            style={{
              position: "absolute",
              left: -9999,
              top: -9999,
              background: "#fff",
              padding: 24,
              width: 1200,
            }}
          >
            <h3 style={{ fontSize: 18, marginBottom: 16 }}>
              รายงานน้ำหนัก SCG ที่มีการเปลี่ยนแปลง
            </h3>
            <table
              style={{
                borderCollapse: "collapse",
                width: "100%",
                fontSize: 12,
              }}
            >
              <thead>
                <tr>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>เลขที่ตรวจสอบ</th>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>ทะเบียนรถ</th>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>พนักงานขับรถ</th>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>จำนวนคิว</th>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>จำนวนตัน (PTG)</th>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>จำนวนตัน (SCG)</th>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>น้ำหนักเข้า</th>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>น้ำหนักออก</th>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>วันที่บันทึก</th>
                  <th style={{ border: "1px solid #000", padding: 4, backgroundColor: "#e4e7ec" }}>หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {pdfExportData.map((r) => (
                  <tr key={r.checkId}>
                    <td style={{ border: "1px solid #000", padding: 4 }}>{r.checkId}</td>
                    <td style={{ border: "1px solid #000", padding: 4 }}>{r.carRegister}</td>
                    <td style={{ border: "1px solid #000", padding: 4 }}>{r.driverName}{r.empCode ? " *" : ""}</td>
                    <td style={{ border: "1px solid #000", padding: 4, textAlign: "right" }}>
                      {formatNumThousand(r.numQ, 2, true)}
                    </td>
                    <td style={{ border: "1px solid #000", padding: 4, textAlign: "right" }}>
                      {formatNumThousand(r.numT, 2, true)}
                    </td>
                    <td style={{ border: "1px solid #000", padding: 4, textAlign: "right" }}>
                      {formatNumThousand(r.WeightSupplier ?? 0, 2, true)}
                    </td>
                    <td style={{ border: "1px solid #000", padding: 4, textAlign: "right" }}>
                      {formatNumThousand(r.weightIn, 0)}
                    </td>
                    <td style={{ border: "1px solid #000", padding: 4, textAlign: "right" }}>
                      {formatNumThousand(r.weightOut, 0)}
                    </td>
                    <td style={{ border: "1px solid #000", padding: 4 }}>
                      {formatDateTimeThai(r.recordDate)}
                    </td>
                    <td style={{ border: "1px solid #000", padding: 4 }}>{r.remark}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pdfExportData.some((r) => r.empCode) && (
              <div style={{ textAlign: "right", marginTop: 8, fontSize: 10, color: "#666" }}>
                * มีการเปลี่ยนแปลงข้อมูลพนักงานขับรถ
              </div>
            )}
          </div>
        )}

        <WeightRecordModal
          isOpen={isModalOpen}
          records={selectedRecords}
          drivers={MOCK_DRIVERS}
          onClose={handleCloseModal}
          onSave={handleSaveModal}
        />
        <InactiveRecordsModal isOpen={showInactive} onClose={() => setShowInactive(false)} />
        <style jsx global>{`
          .weight-monitoring-page .ant-checkbox-inner {
            width: 20px !important;
            height: 20px !important;
            border-width: 2px !important;
            border-color: #9ca3af !important;
          }
          .dark .weight-monitoring-page .ant-checkbox-inner {
            border-color: #6b7280 !important;
          }
          .weight-monitoring-page .ant-checkbox-checked .ant-checkbox-inner {
            background-color: #465fff !important;
            border-color: #465fff !important;
          }
          .weight-monitoring-page .ant-checkbox-inner::after {
            left: 24% !important;
            top: 50% !important;
            width: 6px !important;
            height: 10px !important;
          }
          .weight-monitoring-page .ant-table-tbody td.ant-table-selection-column {
            position: relative;
            overflow: hidden;
          }
          .weight-monitoring-page .paid-ribbon {
            position: absolute;
            top: 9px;
            left: -22px;
            width: 68px;
            transform: rotate(-45deg);
            background: #e02424;
            color: #fff;
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.5px;
            line-height: 14px;
            text-align: center;
            white-space: nowrap;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.25);
          }
        `}</style>

        <Tooltip title="ดูประวัติการทำรายการ" placement="left">
          <a
            href="/weight-monitoring/logs"
            target="_blank"
            rel="noopener noreferrer"
            className="fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-gray-200 transition hover:scale-110 hover:shadow-xl dark:bg-gray-800 dark:ring-gray-700"
          >
            <img
              src="/icons/logs_icon.png"
              alt="Logs"
              className="h-7 w-7"
            />
          </a>
        </Tooltip>
      </div>
    </ConfigProvider>
  );
}
