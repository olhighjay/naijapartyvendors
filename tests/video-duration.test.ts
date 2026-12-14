import { describe, expect, it } from "vitest";
import { readVideoDurationSeconds } from "@/utils/video-duration";

/** Minimal ftyp + moov/mvhd (version 0) with timescale=1000, duration=8500 → 8.5s. */
function buildShortMp4(durationUnits: number, timescale = 1000): Uint8Array {
  const ftyp = new Uint8Array([
    0x00, 0x00, 0x00, 0x18, // size 24
    0x66, 0x74, 0x79, 0x70, // ftyp
    0x69, 0x73, 0x6f, 0x6d, // isom
    0x00, 0x00, 0x02, 0x00,
    0x69, 0x73, 0x6f, 0x6d,
    0x6d, 0x70, 0x34, 0x31,
  ]);

  // mvhd v0 body: version(1)+flags(3)+ctime(4)+mtime(4)+timescale(4)+duration(4) = 20
  const mvhdBody = new Uint8Array(20);
  mvhdBody[0] = 0; // version
  const view = new DataView(mvhdBody.buffer);
  view.setUint32(12, timescale);
  view.setUint32(16, durationUnits);

  const mvhdSize = 8 + mvhdBody.length;
  const moovSize = 8 + mvhdSize;
  const moov = new Uint8Array(moovSize);
  const moovView = new DataView(moov.buffer);
  moovView.setUint32(0, moovSize);
  moov[4] = 0x6d;
  moov[5] = 0x6f;
  moov[6] = 0x6f;
  moov[7] = 0x76; // moov
  moovView.setUint32(8, mvhdSize);
  moov[12] = 0x6d;
  moov[13] = 0x76;
  moov[14] = 0x68;
  moov[15] = 0x64; // mvhd
  moov.set(mvhdBody, 16);

  const out = new Uint8Array(ftyp.length + moov.length);
  out.set(ftyp, 0);
  out.set(moov, ftyp.length);
  return out;
}

describe("readVideoDurationSeconds", () => {
  it("reads duration from an MP4 mvhd box", () => {
    const buf = buildShortMp4(8500, 1000);
    expect(readVideoDurationSeconds(buf, "video/mp4")).toBeCloseTo(8.5, 5);
  });

  it("returns null for empty buffers", () => {
    expect(readVideoDurationSeconds(new Uint8Array(), "video/mp4")).toBeNull();
  });
});
