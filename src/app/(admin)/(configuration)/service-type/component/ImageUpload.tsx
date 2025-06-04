import { ChangeEvent, useRef, useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import { API_BASE_URL } from "@/services/api";
import Image from "next/image";
interface ImageUploadProps {
  insertData: {
    image_name?: File | string;
  };
  handleInputChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

export default function ImageUpload({
  insertData,
  handleInputChange,
}: ImageUploadProps) {
  const [preview, setPreview] = useState<File | string | null>(
    insertData?.image_name || null
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const [deleteFile, setDeleteFile] = useState(0);
  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setPreview(URL.createObjectURL(file));
      setDeleteFile(0);
      handleInputChange(e);
    } else {
      alert("กรุณาเลือกไฟล์รูปภาพที่ถูกต้อง (เช่น JPG, PNG)");
      e.target.value = "";
    }
  };

  useEffect(() => {
    const fakeEvent = {
      target: {
        name: "deletefile",
        value: deleteFile,
      },
    } as unknown as ChangeEvent<HTMLInputElement>;

    handleInputChange(fakeEvent);
  }, [deleteFile]);

  useEffect(() => {
    if (insertData.image_name instanceof File) {
      setPreview(URL.createObjectURL(insertData.image_name));
    } else if (
      typeof insertData.image_name === "string" &&
      insertData.image_name !== ""
    ) {
      setPreview(`${API_BASE_URL}/${insertData.image_name}`);
    } else {
      setPreview(null);
    }
  }, [insertData.image_name]);

  const handleRemoveImage = () => {
    setPreview(null);
    setDeleteFile(1);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    // Trigger an empty change to clear from parent
    const fakeEvent = {
      target: {
        name: "image_name",
        value: "",
        files: [],
      },
    } as unknown as ChangeEvent<HTMLInputElement>;
    handleInputChange(fakeEvent);
  };

  const imageSrc =
    insertData.image_name instanceof File
      ? URL.createObjectURL(insertData.image_name)
      : insertData.image_name
      ? `${API_BASE_URL}/${insertData.image_name}`
      : "";

  return (
    <div className="flex items-start gap-4">
      <label htmlFor="image_name" className="w-2/12 text-sm font-medium mt-2">
        รูปภาพ :
      </label>
      <div className="w-10/12">
        <input
          type="file"
          accept="image/*"
          ref={inputRef}
          className="w-full px-3 py-2 border border-gray-300 rounded-md"
          id="image_name"
          name="image_name"
          onChange={handleImageChange}
        />
        {preview && (
          <div className="mt-4 w-full max-w-md rounded-lg border border-gray-200 p-4 bg-white">
            <div className="relative w-full h-48 rounded overflow-hidden">
              <Image
                src={imageSrc}
                alt="Preview"
                fill
                className="object-contain"
                unoptimized
              />
              <button
                type="button"
                onClick={handleRemoveImage}
                className="absolute top-2 right-2 bg-white hover:bg-white text-red-600 border border-gray-200 hover:text-red-800 rounded-full p-2 shadow-md hover:shadow-xl transition"
                title="ลบรูปภาพ"
              >
                <FontAwesomeIcon icon={faTrashAlt} className="text-lg" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
