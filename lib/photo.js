const SIZE = 480;

// Crops a chosen photo to a centred square and shrinks it, in the browser, so a 5 MB phone photo
// uploads as about 30 KB. Returns a data URL. Throws a readable Error if the file is not a photo.
export async function squarePhoto(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file); // also turns sideways phone photos the right way up
  } catch {
    throw new Error("This photo could not be opened. Please choose a JPG or PNG photo.");
  }
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // behind see-through PNGs
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bitmap.close();

  const webp = canvas.toDataURL("image/webp", 0.8);
  // Safari cannot make WebP files and silently returns a large PNG instead
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85);
}
