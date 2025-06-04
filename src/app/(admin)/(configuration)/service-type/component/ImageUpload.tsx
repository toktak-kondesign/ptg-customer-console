import { ChangeEvent, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashAlt } from "@fortawesome/free-solid-svg-icons";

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

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setPreview(URL.createObjectURL(file));
      handleInputChange(e);
    } else {
      alert("กรุณาเลือกไฟล์รูปภาพที่ถูกต้อง (เช่น JPG, PNG)");
      e.target.value = "";
    }
  };

  const handleRemoveImage = () => {
    setPreview(null);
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
      : insertData.image_name || "";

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
          <div className="mt-4 space-y-2 flex flex-col items-start">
            <img
              src={imageSrc}
              alt="Preview"
              className="rounded-md max-h-40 object-contain border"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="text-red-600 hover:text-red-800"
            >
              <FontAwesomeIcon icon={faTrashAlt} className="text-lg" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
