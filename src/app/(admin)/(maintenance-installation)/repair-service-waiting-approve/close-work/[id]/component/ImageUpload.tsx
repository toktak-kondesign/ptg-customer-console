import { ChangeEvent, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashAlt, faEye } from "@fortawesome/free-solid-svg-icons";
import { API_BASE_URL } from "@/services/api";
import { Image } from 'antd';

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

    return (
        <>
            <style jsx global>{`
        .ant-image-preview-toolbar,
        .ant-image-preview-toolbar-wrapper,
        .ant-image-preview-toolbar-wrapper .ant-image-preview-toolbar {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }
        .ant-image-preview-img {
          max-width: 90% !important;
          max-height: 90% !important;
          object-fit: contain !important;
        }
      `}</style>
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
                        <Image.PreviewGroup>
                            <div className="flex gap-4">
                                {insertData.map((img, idx) => {
                                    const src = img instanceof File
                                        ? URL.createObjectURL(img)
                                        : (typeof img === 'string' && img.startsWith('http'))
                                            ? img
                                            : `${API_BASE_URL}/${img}`;
                                    return (
                                        <div key={idx} className="relative w-32 h-32 border rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden">
                                            <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                <Image
                                                    width="100%"
                                                    height="100%"
                                                    src={src}
                                                    alt={`Preview ${idx + 1}`}
                                                    preview={{
                                                        mask: (
                                                            <div className="flex items-center justify-center">
                                                                <FontAwesomeIcon icon={faEye} className="text-white text-lg" />
                                                            </div>
                                                        ),
                                                        maskClassName: "bg-black bg-opacity-50 rounded-lg"
                                                    }}
                                                    style={{
                                                        objectFit: "contain",
                                                        cursor: "pointer",
                                                        borderRadius: "8px",
                                                        width: "100%",
                                                        height: "100%",
                                                        backgroundColor: "#f3f4f6"
                                                    }}
                                                />
                                                <button
                                                    type="button"
                                                    style={{
                                                        position: "absolute",
                                                        top: 4,
                                                        right: 4,
                                                        background: "red",
                                                        color: "white",
                                                        border: "2px solid white",
                                                        borderRadius: "50%",
                                                        width: 24,
                                                        height: 24,
                                                        cursor: "pointer",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                                                        zIndex: 10
                                                    }}
                                                    onClick={() => onRemoveImage(idx)}
                                                    title="ลบรูปภาพ"
                                                >
                                                    <FontAwesomeIcon icon={faTrashAlt} style={{ fontSize: 10 }} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </Image.PreviewGroup>
                    </div>
                )}
            </div>
        </>
    );
}
