export async function prepareImageForUpload(file: File) {
  const compatibleType = ["image/jpeg", "image/png", "image/webp"].includes(file.type.toLowerCase());
  const maxFileSize = 2.5 * 1024 * 1024;
  if (compatibleType && file.size <= maxFileSize) return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const maxDimension = 1920;
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("ไม่สามารถเตรียมรูปภาพได้");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("ไม่สามารถแปลงรูปภาพได้");
    const name = file.name.replace(/\.[^.]+$/, "") || `daily-work-${Date.now()}`;
    return new File([blob], `${name}.jpg`, { type: "image/jpeg", lastModified: file.lastModified });
  } catch {
    throw new Error(`รูปภาพ ${file.name || "ที่เลือก"} ไม่รองรับ กรุณาเลือกไฟล์ JPG หรือ PNG`);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("ไม่สามารถอ่านรูปภาพได้"));
    image.src = src;
  });
}
