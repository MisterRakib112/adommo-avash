"""Puts JPEG photos into one PDF, one photo per page. A PDF can hold a JPEG as it is, so no image library is needed."""
import struct

PAGE_WIDTH = 595  # A4, in points
# The headers that hold the size: all "start of frame" markers. C4, C8 and CC are something else.
SIZE_MARKERS = set(range(0xC0, 0xD0)) - {0xC4, 0xC8, 0xCC}


def jpeg_size(data):
    """(width, height, colour channels), or None if this is not a JPEG that a PDF can show."""
    if not data.startswith(b"\xff\xd8"):
        return None
    at = 2
    while at + 10 <= len(data) and data[at] == 0xFF:
        marker, length = data[at + 1], struct.unpack(">H", data[at + 2:at + 4])[0]
        if marker in SIZE_MARKERS:
            bits, height, width, channels = struct.unpack(">BHHB", data[at + 4:at + 10])
            return (width, height, channels) if bits == 8 and width and height and channels in (1, 3) else None
        at += 2 + length
    return None


def photos_to_pdf(photos):
    pages = [3 + 3 * i for i in range(len(photos))]  # object numbers: page, its drawing, its photo
    objects = [b"<< /Type /Catalog /Pages 2 0 R >>",
               b"<< /Type /Pages /Kids [%s] /Count %d >>" % (b" ".join(b"%d 0 R" % n for n in pages), len(pages))]
    for n, photo in zip(pages, photos):
        width, height, channels = jpeg_size(photo)
        page_height = PAGE_WIDTH * height / width
        draw = b"%d 0 0 %.2f 0 0 cm /Photo Do" % (PAGE_WIDTH, page_height)
        objects += [
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %d %.2f] /Contents %d 0 R /Resources << /XObject << /Photo %d 0 R >> >> >>"
            % (PAGE_WIDTH, page_height, n + 1, n + 2),
            b"<< /Length %d >>\nstream\n%s\nendstream" % (len(draw), draw),
            b"<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /%s /BitsPerComponent 8 /Filter /DCTDecode /Length %d >>"
            b"\nstream\n%s\nendstream" % (width, height, b"DeviceRGB" if channels == 3 else b"DeviceGray", len(photo), photo),
        ]
    out, offsets = bytearray(b"%PDF-1.4\n"), []
    for number, body in enumerate(objects, 1):
        offsets.append(len(out))
        out += b"%d 0 obj\n%s\nendobj\n" % (number, body)
    table = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1)
    out += b"".join(b"%010d 00000 n \n" % offset for offset in offsets)
    out += b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(objects) + 1, table)
    return bytes(out)
