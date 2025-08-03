import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashAlt, faEye } from "@fortawesome/free-solid-svg-icons";
import React from "react";

interface ShowImageProps {
  image: { img: string; key: any };
  isView?: boolean;
  isDelete?: boolean;
  onView?: (img: string) => void;
  onDelete?: (key: any) => void;
}

const ShowImage: React.FC<ShowImageProps> = ({ image, isView = false, isDelete = false, onView, onDelete }) => {
  return (
    <div className="relative w-40 h-40 border rounded-lg bg-white flex flex-col items-center justify-center">
      <Image
        src={image.img}
        alt={`Preview ${image.key + 1}`}
        fill
        className="object-contain"
        unoptimized
      />
      <div className="absolute top-2 right-2 flex gap-2">
        {isView && (
          <button
            type="button"
            onClick={() => onView && onView(image.img)}
            className="bg-white text-blue-600 border border-gray-200 rounded-full p-2 shadow-md hover:shadow-xl transition"
            title="ดูรูปภาพ"
          >
            <FontAwesomeIcon icon={faEye} className="text-lg" />
          </button>
        )}
        {isDelete && (
          <button
            type="button"
            onClick={() => onDelete && onDelete(image.key)}
            className="bg-white text-red-600 border border-gray-200 rounded-full p-2 shadow-md hover:shadow-xl transition"
            title="ลบรูปภาพ"
          >
            <FontAwesomeIcon icon={faTrashAlt} className="text-lg" />
          </button>
        )}
      </div>
    </div>
  );
};

export default ShowImage;