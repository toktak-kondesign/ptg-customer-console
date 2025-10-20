import { ChangeEvent, useRef, useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import { API_BASE_URL } from "@/services/api";
import Image from "next/image";

interface ExistingImage {
  img_id: number | string;
  file_path: string;
  file_name?: string;
  file_type?: string;
  file_size?: number;
}

interface ImageUploadProps {
  insertData: {
    images?: ExistingImage[];
    image_name?:
      | Array<File | string | ExistingImage>
      | File
      | string
      | ExistingImage;
  };
  handleInputChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

type PreviewItem =
  | { id: string; kind: "existing"; src: string; data: ExistingImage }
  | { id: string; kind: "new"; src: string; file: File };

export default function ImageUpload({
  insertData,
  handleInputChange,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [existingList, setExistingList] = useState<ExistingImage[]>([]);
  const [deletedIds, setDeletedIds] = useState<Array<number | string>>([]);
  const [previews, setPreviews] = useState<PreviewItem[]>([]);

  const absUrl = (p: string) =>
    `${API_BASE_URL}${p.startsWith("/") ? p : `/${p}`}`;

  /** ซิงก์ไฟล์ใหม่ไปยัง input + แจ้ง parent */
  const syncInputFiles = (notifyParent = true) => {
    if (!inputRef.current) return;
    const dt = new DataTransfer();
    newFiles.forEach((f) => dt.items.add(f));
    inputRef.current.files = dt.files;

    if (notifyParent) {
      const ev = {
        target: {
          name: "image_name",
          files: inputRef.current.files,
          value: "",
        },
      } as unknown as ChangeEvent<HTMLInputElement>;
      handleInputChange(ev);
    }
  };

  /** init จาก insertData */
  useEffect(() => {
    const byApi = Array.isArray(insertData?.images) ? insertData!.images! : [];
    const raw = insertData?.image_name;
    const arr: Array<File | string | ExistingImage> = Array.isArray(raw)
      ? raw
      : raw
      ? [raw]
      : [];

    const extras = arr
      .map((v) =>
        v instanceof File
          ? null
          : typeof v === "string"
          ? { img_id: v, file_path: v }
          : (v as ExistingImage)
      )
      .filter(Boolean) as ExistingImage[];

    const merged = Array.from(
      new Map(
        [...byApi, ...extras].map((x) => [`${x.img_id}::${x.file_path}`, x])
      ).values()
    );
    setExistingList(merged);

    const fresh = arr.filter((v): v is File => v instanceof File);
    setNewFiles(fresh);

    setDeletedIds([]);
    // ไม่ต้องเรียก sync ตรงนี้ ปล่อยให้ useEffect([newFiles]) จัดการ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [insertData?.images, insertData?.image_name]);

  /** แจ้ง parent เมื่อ deletedIds เปลี่ยน */
  useEffect(() => {
    const value = deletedIds.length ? deletedIds.join(",") : "";
    const ev = {
      target: { name: "delete_image", value },
    } as unknown as ChangeEvent<HTMLInputElement>;
    handleInputChange(ev);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deletedIds]);

  /** ทำพรีวิวใหม่ทุกครั้งที่ existingList/newFiles เปลี่ยน */
  useEffect(() => {
    const next: PreviewItem[] = [
      ...existingList.map((img, idx) => ({
        id: `existing-${idx}-${img.img_id}`,
        kind: "existing" as const,
        src: absUrl(img.file_path),
        data: img,
      })),
      ...newFiles.map((f, idx) => ({
        id: `new-${idx}-${f.name}-${f.lastModified}`,
        kind: "new" as const,
        src: URL.createObjectURL(f),
        file: f,
      })),
    ];

    // cleanup URL เก่า
    previews
      .filter((p) => p.kind === "new")
      .forEach((p) => URL.revokeObjectURL(p.src));
    setPreviews(next);

    return () => {
      next
        .filter((p) => p.kind === "new")
        .forEach((p) => URL.revokeObjectURL(p.src));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingList, newFiles]);

  /** ซิงก์ input/files ไป parent ทุกครั้งที่ newFiles เปลี่ยนจริง ๆ */
  useEffect(() => {
    syncInputFiles(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newFiles]);

  const handleFilesSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const valid = files.filter((f) => f.type.startsWith("image/"));
    if (valid.length !== files.length) {
      alert("กรุณาเลือกไฟล์รูปภาพที่ถูกต้อง (เช่น JPG, PNG)");
    }
    setNewFiles((prev) => [...prev, ...valid]); // ปล่อยให้ useEffect เป็นคน sync
  };

  const removeItem = (item: PreviewItem) => {
    if (item.kind === "existing") {
      setDeletedIds((prev) =>
        prev.includes(item.data.img_id) ? prev : [...prev, item.data.img_id]
      );
      setExistingList((prev) =>
        prev.filter((x) => x.img_id !== item.data.img_id)
      );
    } else {
      setNewFiles((prev) => prev.filter((f) => f !== item.file));
    }
  };

  const clearAll = () => {
    setDeletedIds((prev) => [...prev, ...existingList.map((x) => x.img_id)]);
    setExistingList([]);
    setNewFiles([]);
    if (inputRef.current) inputRef.current.value = "";
    // ไม่ต้อง sync ตรงนี้ ปล่อยให้ useEffect เป็นคน sync
  };

  return (
    <div className="flex items-start gap-4">
      <div className="w-10/12">
        <input
          type="file"
          accept="image/*"
          ref={inputRef}
          className="w-full px-3 py-2 border border-gray-300 rounded-md"
          id="image_name"
          name="image_name"
          multiple
          onChange={handleFilesSelected}
        />

        {previews.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 flex justify-between items-center">
              <span className="text-sm text-gray-600">
                ทั้งหมด {previews.length} ไฟล์
              </span>
              <button
                type="button"
                onClick={clearAll}
                className="text-xs px-3 py-1 border rounded-md hover:bg-gray-50"
                title="ลบทั้งหมด"
              >
                ลบทั้งหมด
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {previews.map((item) => (
                <div
                  key={item.id}
                  className="relative w-full h-48 rounded-lg border border-gray-200 p-2 bg-white"
                >
                  <div className="relative w-full h-full rounded overflow-hidden">
                    <Image
                      src={item.src}
                      alt="Preview"
                      fill
                      className="object-contain"
                      unoptimized
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item)}
                    className="absolute top-2 right-2 bg-white hover:bg-white text-red-600 border border-gray-200 hover:text-red-800 rounded-full p-2 shadow-md hover:shadow-xl transition"
                    title="ลบรูปภาพนี้"
                  >
                    <FontAwesomeIcon icon={faTrashAlt} className="text-lg" />
                  </button>
                  {/* 
                  <div className="absolute bottom-2 left-2 text-xs px-2 py-1 rounded bg-gray-100">
                    {item.kind === "existing" ? "existing" : "new"}
                  </div> */}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
