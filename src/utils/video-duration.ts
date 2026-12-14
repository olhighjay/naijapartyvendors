/**
 * Read duration (seconds) from MP4 / WebM buffers without external tools.
 * Returns null when the container has no usable duration metadata.
 */

function readU32(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset]! << 24) |
      (buf[offset + 1]! << 16) |
      (buf[offset + 2]! << 8) |
      buf[offset + 3]!) >>>
    0
  );
}

function readU64(buf: Uint8Array, offset: number): number {
  const hi = readU32(buf, offset);
  const lo = readU32(buf, offset + 4);
  return hi * 2 ** 32 + lo;
}

function fourCC(buf: Uint8Array, offset: number): string {
  return String.fromCharCode(buf[offset]!, buf[offset + 1]!, buf[offset + 2]!, buf[offset + 3]!);
}

/** Walk ISO BMFF boxes looking for `mvhd` timescale/duration. */
function durationFromMp4(buf: Uint8Array): number | null {
  let offset = 0;
  while (offset + 8 <= buf.length) {
    let size = readU32(buf, offset);
    const type = fourCC(buf, offset + 4);
    let header = 8;
    if (size === 1) {
      if (offset + 16 > buf.length) return null;
      size = readU64(buf, offset + 8);
      header = 16;
    } else if (size === 0) {
      size = buf.length - offset;
    }
    if (size < header || offset + size > buf.length) return null;

    if (type === "moov" || type === "trak" || type === "mdia" || type === "minf" || type === "stbl") {
      const nested = durationFromMp4(buf.subarray(offset + header, offset + size));
      if (nested != null) return nested;
    } else if (type === "mvhd") {
      const body = offset + header;
      if (body + 1 > buf.length) return null;
      const version = buf[body]!;
      if (version === 0 && body + 20 <= buf.length) {
        const timescale = readU32(buf, body + 12);
        const duration = readU32(buf, body + 16);
        if (timescale > 0) return duration / timescale;
      }
      if (version === 1 && body + 32 <= buf.length) {
        const timescale = readU32(buf, body + 20);
        const duration = readU64(buf, body + 24);
        if (timescale > 0) return duration / timescale;
      }
      return null;
    }

    offset += size;
  }
  return null;
}

/** Minimal EBML / WebM Duration (float64) reader under Segment → Info. */
function durationFromWebm(buf: Uint8Array): number | null {
  // Duration element id: 0x4489, value is float64 (8 bytes) when size is 8.
  for (let i = 0; i + 11 < buf.length; i++) {
    if (buf[i] === 0x44 && buf[i + 1] === 0x89) {
      const sizeByte = buf[i + 2]!;
      // VINT length: leading zeros count + 1. Common case: 0x88 → size 8.
      if (sizeByte === 0x88 && i + 11 < buf.length) {
        const view = new DataView(buf.buffer, buf.byteOffset + i + 3, 8);
        const seconds = view.getFloat64(0, false);
        if (Number.isFinite(seconds) && seconds > 0) return seconds;
      }
    }
  }
  return null;
}

export function readVideoDurationSeconds(buf: Uint8Array, type: "video/mp4" | "video/webm"): number | null {
  if (type === "video/mp4") return durationFromMp4(buf);
  return durationFromWebm(buf);
}
