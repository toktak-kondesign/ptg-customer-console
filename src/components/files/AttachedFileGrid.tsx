// // components/files/AttachedFileGrid.tsx
// "use client";

// import * as React from "react";
// import clsx from "clsx";
// import { Tooltip } from "@/components/ui/tooltip/Tooltip";
// import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
// import { faTrashAlt } from "@fortawesome/free-solid-svg-icons";

// type GenericFile =
//   | File
//   | {
//       name: string;
//       url?: string;
//       id?: string | number;
//       // คุณอาจเติม field อื่น ๆ ได้ตามที่ใช้จริง
//     };

// export interface AttachedFileGridProps {
//   files: GenericFile[];
//   className?: string;
//   /**
//    * fired when user clicks delete (trash) button
//    * index = index in files array
//    */
//   onDelete?: (index: number, file: GenericFile) => void;
//   /**
//    * optional: click on a tile (e.g. preview / download)
//    */
//   onItemClick?: (index: number, file: GenericFile) => void;
//   /**
//    * max characters to show for file name before truncation
//    */
//   nameMax?: number; // default 15
// }

// const getExtension = (name?: string) =>
//   (name?.split(".").pop() || "").toLowerCase();

// function FileIcon({ ext }: { ext: string }) {
//   if (ext === "pdf") {
//     return (
//       <svg
//         className="h-8 w-8 text-red-500"
//         fill="currentColor"
//         viewBox="0 0 20 20"
//       >
//         <path
//           fillRule="evenodd"
//           d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
//           clipRule="evenodd"
//         />
//       </svg>
//     );
//   }

//   if (["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(ext)) {
//     return (
//       <svg
//         className="h-8 w-8 text-blue-500"
//         fill="currentColor"
//         viewBox="0 0 20 20"
//       >
//         <path
//           fillRule="evenodd"
//           d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
//           clipRule="evenodd"
//         />
//       </svg>
//     );
//   }

//   if (["doc", "docx", "txt", "rtf"].includes(ext)) {
//     return (
//       <svg
//         className="h-8 w-8 text-blue-700"
//         fill="currentColor"
//         viewBox="0 0 20 20"
//       >
//         <path
//           fillRule="evenodd"
//           d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
//           clipRule="evenodd"
//         />
//       </svg>
//     );
//   }

//   if (["xls", "xlsx", "csv"].includes(ext)) {
//     return (
//       <svg
//         className="h-8 w-8 text-green-600"
//         fill="currentColor"
//         viewBox="0 0 20 20"
//       >
//         <path
//           fillRule="evenodd"
//           d="M5 4a3 3 0 00-3 3v6a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H5zm0 2h10a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z"
//           clipRule="evenodd"
//         />
//       </svg>
//     );
//   }

//   return (
//     <svg
//       className="h-8 w-8 text-gray-500"
//       fill="currentColor"
//       viewBox="0 0 20 20"
//     >
//       <path
//         fillRule="evenodd"
//         d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
//         clipRule="evenodd"
//       />
//     </svg>
//   );
// }

// export default function AttachedFileGrid({
//   files,
//   className,
//   onDelete,
//   onItemClick,
//   nameMax = 15,
// }: AttachedFileGridProps) {
//   const handleTileClick = React.useCallback(
//     (idx: number, f: GenericFile) => {
//       onItemClick?.(idx, f);
//     },
//     [onItemClick]
//   );

//   const handleDelete = React.useCallback(
//     (idx: number, f: GenericFile) => {
//       onDelete?.(idx, f);
//     },
//     [onDelete]
//   );

//   return (
//     <div
//       className={clsx(
//         "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-3",
//         className
//       )}
//     >
//       {files.map((file, index) => {
//         const name = (file as File).name ?? (file as any).name ?? "";
//         const ext = getExtension(name);
//         const short =
//           name.length > nameMax
//             ? `${name.substring(0, Math.max(0, nameMax - 3))}...`
//             : name;

//         return (
//           <Tooltip key={index} content={name}>
//             <div
//               className="relative bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150"
//               onClick={() => handleTileClick(index, file)}
//               role="button"
//               tabIndex={0}
//               onKeyDown={(e) => {
//                 if (e.key === "Enter" || e.key === " ")
//                   handleTileClick(index, file);
//               }}
//             >
//               {/* Delete button (แบบที่คุณให้มา) */}
//               {onDelete && (
//                 <button
//                   type="button"
//                   onClick={(e) => {
//                     e.stopPropagation(); // กันไม่ให้ไป trigger onItemClick
//                     handleDelete(index, file);
//                   }}
//                   className="absolute top-2 right-2 bg-white hover:bg-white text-red-600 border border-gray-200 hover:text-red-800 rounded-full p-2 shadow-md hover:shadow-xl transition"
//                   title="ลบไฟล์นี้"
//                   aria-label="ลบไฟล์นี้"
//                 >
//                   {/* ไอคอนถังขยะ */}
//                   <FontAwesomeIcon icon={faTrashAlt} className="text-lg" />
//                 </button>
//               )}

//               <FileIcon ext={ext} />
//               <span className="mt-2 text-xs text-gray-500 truncate w-full text-center">
//                 {short}
//               </span>
//             </div>
//           </Tooltip>
//         );
//       })}
//     </div>
//   );
// }

// components/files/AttachedFileGrid.tsx
"use client";

import * as React from "react"; // No new imports needed
import clsx from "clsx";
import { Tooltip } from "@/components/ui/tooltip/Tooltip";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashAlt } from "@fortawesome/free-solid-svg-icons";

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

// --- FileIcon component remains unchanged ---
function FileIcon({ ext }: { ext: string }) {
  if (ext === "pdf") {
    return (
      <svg
        className="h-8 w-8 text-red-500"
        fill="currentColor"
        viewBox="0 0 20 20"
      >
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
      <svg
        className="h-8 w-8 text-blue-500"
        fill="currentColor"
        viewBox="0 0 20 20"
      >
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
      <svg
        className="h-8 w-8 text-blue-700"
        fill="currentColor"
        viewBox="0 0 20 20"
      >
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
      <svg
        className="h-8 w-8 text-green-600"
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path
          fillRule="evenodd"
          d="M5 4a3 3 0 00-3 3v6a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3H5zm0 2h10a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  return (
    <svg
      className="h-8 w-8 text-gray-500"
      fill="currentColor"
      viewBox="0 0 20 20"
    >
      <path
        fillRule="evenodd"
        d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
        clipRule="evenodd"
      />
    </svg>
  );
}
// --- End of FileIcon component ---

export default function AttachedFileGrid({
  files,
  className,
  onDelete,
  onItemClick,
  nameMax = 15,
}: AttachedFileGridProps) {
  // --- NEW: State for preview URLs ---
  const [previewUrls, setPreviewUrls] = React.useState<string[]>([]);

  // --- NEW: Effect to create/revoke object URLs ---
  React.useEffect(() => {
    const imageExtensions = ["jpg", "jpeg", "png", "gif", "bmp", "webp"];
    const generatedUrls: string[] = []; // List of blob URLs to revoke

    const newUrls = files.map((file) => {
      const name = (file as File).name ?? (file as any).name ?? "";
      const ext = getExtension(name);
      const isImage = imageExtensions.includes(ext);

      if (isImage) {
        // If it's a File object (e.g., from upload), create a blob URL
        if (file instanceof File) {
          const url = URL.createObjectURL(file);
          generatedUrls.push(url); // Mark for revocation
          return url;
        }
        // If it's an object with a URL (e.g., from server), use it
        if ((file as any).url) {
          return (file as any).url;
        }
      }
      // Not an image or no URL available
      return "";
    });

    setPreviewUrls(newUrls);

    // Cleanup function: Revoke all generated blob URLs
    return () => {
      generatedUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files]); // Re-run whenever the files array changes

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

        // --- NEW: Get the preview URL from our state ---
        const previewUrl = previewUrls[index];

        return (
          <Tooltip key={index} content={name}>
            <div
              className="relative bg-white border rounded-lg p-4 shadow-sm flex flex-col items-center justify-center h-24 cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition duration-150"
              onClick={() => handleTileClick(index, file)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ")
                  handleTileClick(index, file);
              }}
            >
              {/* Delete button (unchanged) */}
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
                  <FontAwesomeIcon icon={faTrashAlt} className="text-lg" />
                </button>
              )}

              {/* --- MODIFIED: Show <img> or <FileIcon> --- */}
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={name}
                  className="h-10 w-10 object-cover rounded-md" // A bit larger than the icon
                />
              ) : (
                <FileIcon ext={ext} />
              )}
              {/* --- End of modification --- */}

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
