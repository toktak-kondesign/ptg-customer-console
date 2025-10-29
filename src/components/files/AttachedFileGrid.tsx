// components/files/AttachedFileGrid.tsx
"use client";

import * as React from "react";
import clsx from "clsx";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";

type GenericFile =
  | File
  | {
      name: string;
      url?: string;
      id?: string | number;
      // คุณอาจเติม field อื่น ๆ ได้ตามที่ใช้จริง
    };

export interface AttachedFileGridProps {
  files: GenericFile[];
  className?: string;
  /**
   * fired when user clicks delete (trash) button
   * index = index in files array
   */
  onDelete?: (index: number, file: GenericFile) => void;
  /**
   * optional: click on a tile (e.g. preview / download)
   */
  onItemClick?: (index: number, file: GenericFile) => void;
  /**
   * max characters to show for file name before truncation
   */
  nameMax?: number; // default 15
}

const getExtension = (name?: string) =>
  (name?.split(".").pop() || "").toLowerCase();

function FileIcon({ ext }: { ext: string }) {
  if (ext === "pdf") {
    return (
      <svg className="h-8 w-8 text-red-500" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  if (["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(ext)) {
    return (
      <svg className="h-8 w-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  if (["doc", "docx", "txt", "rtf"].includes(ext)) {
    return (
      <svg className="h-8 w-8 text-blue-700" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  if (["xls", "xlsx", "csv"].includes(ext)) {
    return (
      <svg className="h-8 w-8 text-green-600" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M5 4a3 3 0 00-3 3v6a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H5zm0 2h10a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  return (
    <svg className="h-8 w-8 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
      <path
        fillRule="evenodd"
        d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export default function AttachedFileGrid({
  files,
  className,
  onDelete,
  onItemClick,
  nameMax = 15,
}: AttachedFileGridProps) {
  const handleTileClick = React.useCallback(
    (idx: number, f: GenericFile) => {
      onItemClick?.(idx, f);
    },
    [onItemClick]
  );

  const handleDelete = React.useCallback(
    (idx: number, f: GenericFile) => {
      onDelete?.(idx, f);
    },
    [onDelete]
  );

  return (
    <div
      className={clsx(
        "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-3",
        className
      )}
    >
      {files.map((file, index) => {
        const name = (file as File).name ?? (file as any).name ?? "";
        const ext = getExtension(name);
        const short =
          name.length > nameMax
            ? `${name.substring(0, Math.max(0, nameMax - 3))}...`
            : name;

        return (
          <Tooltip key={index} content={name}>
            <div
              className="relative bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150"
              onClick={() => handleTileClick(index, file)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") handleTileClick(index, file);
              }}
            >
              {/* Delete button (แบบที่คุณให้มา) */}
              {onDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation(); // กันไม่ให้ไป trigger onItemClick
                    handleDelete(index, file);
                  }}
                  className="absolute top-2 right-2 bg-white hover:bg-white text-red-600 border border-gray-200 hover:text-red-800 rounded-full p-2 shadow-md hover:shadow-xl transition"
                  title="ลบไฟล์นี้"
                  aria-label="ลบไฟล์นี้"
                >
                  {/* ไอคอนถังขยะ */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 7h12M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2m-7 0h8m-9 4l.867 8.692A2 2 0 0012.853 21h2.294a2 2 0 001.986-1.308L18 11M10 11v6m4-6v6" />
                  </svg>
                </button>
              )}

              <FileIcon ext={ext} />
              <span className="mt-2 text-xs text-gray-500 truncate w-full text-center">
                {short}
              </span>
            </div>
          </Tooltip>
        );
      })}
    </div>
  );
}
