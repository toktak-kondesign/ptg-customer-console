import { ChangeEvent, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashAlt, faEye } from "@fortawesome/free-solid-svg-icons";
import { API_BASE_URL } from "@/services/api";
import Image from "next/image";

interface ImageUploadProps {
  insertData: (File | string)[];
  handleInputChange: (e: { target: { name: string; value: any; files?: any[] } }) => void;
  onRemoveImage: (idx: number) => void;
}

export default function ImageUpload({
  insertData,
  handleInputChange,
  onRemoveImage,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    const validFiles = files.filter((file) => file.type.startsWith("image/"));
    handleInputChange({
      target: {
        name: "image_name",
        value: validFiles,
        files: validFiles,
      },
    });
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleViewImage = (img: File | string) => {
    const src = img instanceof File ? URL.createObjectURL(img) : (img.startsWith('http') ? img : `${API_BASE_URL}/${img}`);
    window.open(src, "_blank");
  };

  return (
    <div className="flex flex-col gap-4">
      <label htmlFor="image_name" className="text-sm font-medium mt-2">
        รูปภาพ :
      </label>
      <input
        type="file"
        accept="image/*"
        ref={inputRef}
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        id="image_name"
        name="image_name"
        onChange={handleImageChange}
        multiple
      />
      {Array.isArray(insertData) && insertData.length > 0 && (
        <div className="mt-4 w-full overflow-x-auto">
          <div className="flex gap-4">
            {insertData.map((img, idx) => {
              const src = img instanceof File
                ? URL.createObjectURL(img)
                : (typeof img === 'string' && img.startsWith('http'))
                  ? img
                  : `${API_BASE_URL}/${img}`;
              return (
                <div key={idx} className="relative w-32 h-32 flex-shrink-0 border rounded-lg bg-white flex flex-col items-center justify-center ">
                  <Image
                    src={src}
                    alt={`Preview ${idx + 1}`}
                    fill
                    className="object-contain"
                    unoptimized
                  />
                  <div className="absolute top-2 right-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleViewImage(img)}
                      className="bg-white text-blue-600 border border-gray-200 rounded-full p-2 shadow-md hover:shadow-xl transition"
                      title="ดูรูปภาพ"
                    >
                      <FontAwesomeIcon icon={faEye} className="text-lg" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveImage(idx)}
                      className="bg-white text-red-600 border border-gray-200 rounded-full p-2 shadow-md hover:shadow-xl transition"
                      title="ลบรูปภาพ"
                    >
                      <FontAwesomeIcon icon={faTrashAlt} className="text-lg" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}