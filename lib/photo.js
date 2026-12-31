// Redraws a chosen photo in the browser, so a 5 MB phone photo uploads as a small one.
// frame(w, h) says which part to keep and how big to make it: { x, y, w, h, width, height }.
// jpeg: the quality if it must be a JPEG, else the smallest type this browser can make.
// Returns a data URL. Throws a readable Error if the file is not a photo.
async function redraw(file, frame, jpeg) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file); // also turns sideways phone photos the right way up
  } catch {
    throw new Error("This photo could not be opened. Please choose a JPG or PNG photo.");
  }
  const { x, y, w, h, width, height } = frame(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // behind see-through PNGs
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, x, y, w, h, 0, 0, width, height);
  bitmap.close();

  if (jpeg) return canvas.toDataURL("image/jpeg", jpeg);
  const webp = canvas.toDataURL("image/webp", 0.8);
  // Safari cannot make WebP files and silently returns a large PNG instead
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85);
}

const SIZE = 480;

// A centred square, about 30 KB. For the teacher photos.
export const squarePhoto = (file) => redraw(file, (w, h) => {
  const side = Math.min(w, h);
  return { x: (w - side) / 2, y: (h - side) / 2, w: side, h: side, width: SIZE, height: SIZE };
});

const MAX_CHARS = (300 * 1024 * 4) / 3; // the server takes 300 KB, and base64 is a third longer

// The whole photo, as sharp as fits in what the server takes. For a page of a book or handwriting.
export async function pagePhoto(file, jpeg) {
  let photo;
  for (const longest of [1600, 1280, 1000, 720]) {
    photo = await redraw(file, (w, h) => {
      const scale = Math.min(1, longest / Math.max(w, h));
      return { x: 0, y: 0, w, h, width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
    }, jpeg);
    if (photo.length <= MAX_CHARS) break;
  }
  return photo;
}

// A page of a CQ paper. The server puts these into a PDF, which can hold JPEGs only. Sharp matters more than smooth here.
export const paperPhoto = (file) => pagePhoto(file, 0.6);
