"use client";
import * as React from "react";
import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import callApi, { API_BASE_URL } from "@/services/api";
// Define the interface for search results
interface SearchResultItem {
  serviceReq_id: string;
  ticket_no: string;
  type_name: string;
  equipInfo: string;
}

// Define the interface for ticket details and activity log
interface TicketLogItem {
  running_no: number;
  serviceReqLog_id: string;
  serviceReq_id: string;
  log_date: string;
  log_by: number;
  log_by_name: string;
  log_title: string;
  log_description: string;
}

interface TicketDetails extends SearchResultItem {
  reqLog: TicketLogItem[];
}

export default function ServiceTypePage() {
  const params = useParams();
  const id = params.id as string;
  const [keyword, setKeyword] = useState<string>("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);
  const [showResults, setShowResults] = useState<boolean>(false);
  const [selectedTicket, setSelectedTicket] = useState<SearchResultItem | null>(
    null
  );
  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(
    null
  );
  const [error, setError] = useState<string>("");

  const searchResultsRef = useRef<HTMLDivElement>(null);

  // Function to handle outside click for dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchResultsRef.current &&
        !searchResultsRef.current.contains(event.target as Node)
      ) {
        setShowResults(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Debounced search function
  useEffect(() => {
    if (!id) return;
    handleSelectResult(id);
  }, []);

  const handleSelectResult = async (ticket_no: string) => {
    setKeyword(ticket_no);
    setShowResults(false);

    // Fetch ticket details including activity logs
    setLoadingDetails(true);
    try {
      const data = await callApi<TicketDetails>(
        `${API_BASE_URL}/v1/track-repair-status/view/${ticket_no}`,
        "GET"
      );

      setTicketDetails(data);
    } catch (err: any) {
      console.error("Error fetching ticket details:", err);
      setTicketDetails(null);
    } finally {
      setLoadingDetails(false);
    }
  };

  return (
    <div className="p-4">
      <PageBreadCrumb
        pageTitle="ติดตามสถานะแจ้งซ่อม"
        pageName={["แจ้งซ่อมบำรุงรักษา/ติดตั้งอุปกรณ์", "ติดตามสถานะแจ้งซ่อม"]}
        paths={["", ""]}
      />
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <form>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 relative">
              <label htmlFor="device-id" className="font-semibold">
                เลขที่แจ้งซ่อม : {id}
              </label>
            </div>
          </div>
        </form>
        {selectedTicket && (
          <div className="border border-slate-200 mt-6 py-5 px-4 rounded-lg">
            <div className="flex flex-col gap-2">
              <h2 className="text-lg font-semibold">ข้อมูลการแจ้งซ่อม</h2>
              <p>เลขที่แจ้งซ่อม : {selectedTicket.ticket_no}</p>
              <p>ประเภทการซ่อม : {selectedTicket.type_name}</p>
              <p>รายละเอียดอุปกรณ์ : {selectedTicket.equipInfo}</p>
            </div>
          </div>
        )}
        {loadingDetails ? (
          <div className="flex justify-center py-12">
            <div className="w-10 h-10 border-4 border-b-0 border-gray-300 rounded-full animate-spin"></div>
          </div>
        ) : ticketDetails?.reqLog && ticketDetails.reqLog.length > 0 ? (
          <ul
            aria-label="Activity feed"
            className="relative flex flex-col gap-12 py-12 pl-8 before:absolute before:top-0 before:left-8 before:h-full before:-translate-x-1/2 before:border before:border-dashed before:border-slate-200 after:absolute after:top-6 after:left-8 after:bottom-6 after:-translate-x-1/2 after:border after:border-slate-200 "
          >
            {ticketDetails.reqLog.map((log) => (
              <li key={log.serviceReqLog_id} className="relative pl-8">
                <span className="absolute left-0 z-10 flex items-center justify-center w-10 h-10 -translate-x-1/2 rounded-full bg-slate-200 text-blue-500 ring-2 ring-white">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="1.5"
                    stroke="currentColor"
                    className="w-5 h-5"
                    role="presentation"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                    />
                  </svg>
                </span>
                <div className="flex flex-col flex-1 gap-0">
                  <h4 className="text-base font-medium text-blue-500">
                    {log.log_title}
                    <span className="text-base text-green-500 ms-2">
                      {new Date(log.log_date).toLocaleDateString("th-TH", {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </h4>
                  {log.log_by_name && (
                    <p className="text-sm text-slate-500">
                      โดย: {log.log_by_name}
                    </p>
                  )}
                  {log.log_description && (
                    <p className="text-sm mt-1 text-slate-600 break-words whitespace-pre-line">
                      {log.log_description}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : selectedTicket ? (
          <div className="py-12 text-center text-gray-500">
            ไม่พบข้อมูลการดำเนินการ
          </div>
        ) : null}
      </div>
    </div>
  );
}
