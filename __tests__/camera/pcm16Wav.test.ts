import RNFS from "react-native-fs";
import { ensurePcm16WavFile, pcm16WavReport } from "../../src/features/camera/utils/writePcmWav";

jest.mock("react-native-fs", () => ({
  CachesDirectoryPath: "/cache",
  readFile: jest.fn(), writeFile: jest.fn(), hash: jest.fn().mockResolvedValue("test-sha256"),
}));

function wav(format = 1, bits = 16, bytes = 8): Buffer {
  const b = Buffer.alloc(44 + bytes);
  b.write("RIFF"); b.writeUInt32LE(36 + bytes, 4); b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(format, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(22050, 24); b.writeUInt32LE(22050 * bits / 8, 28);
  b.writeUInt16LE(bits / 8, 32); b.writeUInt16LE(bits, 34);
  b.write("data", 36); b.writeUInt32LE(bytes, 40);
  return b;
}

beforeAll(() => {
  globalThis.atob = (s: string) => Buffer.from(s, "base64").toString("binary");
  globalThis.btoa = (s: string) => Buffer.from(s, "binary").toString("base64");
});
beforeEach(() => jest.clearAllMocks());
function input(b: Buffer) { (RNFS.readFile as jest.Mock).mockResolvedValue(b.toString("base64")); }

test("preserves valid PCM16 and reports real samples", async () => {
  const b = wav(); b.writeInt16LE(-32768, 44); b.writeInt16LE(1000, 46);
  input(b);
  expect(await ensurePcm16WavFile("file:///record.wav")).toBe("file:///record.wav");
  expect(await pcm16WavReport("file:///record.wav")).toMatchObject({
    bitsPerSample: 16, channels: 1, sampleRate: 22050, dataBytes: 8, peak: 32768, zeroSamples: 2,
  });
});
test.each([8, 24, 32])("converts %i-bit integer PCM into PCM16", async bits => {
  input(wav(1, bits, bits / 8 * 4));
  await ensurePcm16WavFile("file:///record.wav");
  const out = Buffer.from((RNFS.writeFile as jest.Mock).mock.calls[0][1], "base64");
  expect(out.readUInt16LE(20)).toBe(1);
  expect(out.readUInt16LE(34)).toBe(16);
  expect(out.readUInt32LE(40)).toBe(8);
});
test("converts float with clipping and non-finite sample protection", async () => {
  const b = wav(3, 32, 16);
  [-2, 0.5, 2, NaN].forEach((v, i) => b.writeFloatLE(v, 44 + i * 4)); input(b);
  await ensurePcm16WavFile("file:///float.wav");
  const out = Buffer.from((RNFS.writeFile as jest.Mock).mock.calls[0][1], "base64");
  expect([0, 1, 2, 3].map(i => out.readInt16LE(44 + i * 2))).toEqual([-32768, 16384, 32767, 0]);
});
test.each(["empty", "truncated", "missingData", "partialFrame", "compressed", "invalidRate", "notWav"])("rejects %s instead of uploading it", async kind => {
  const b = wav();
  if (kind === "empty") b.writeUInt32LE(0, 40);
  if (kind === "truncated") b.writeUInt32LE(200, 40);
  if (kind === "missingData") b.write("JUNK", 36);
  if (kind === "partialFrame") b.writeUInt16LE(2, 22);
  if (kind === "compressed") b.writeUInt16LE(6, 20);
  if (kind === "invalidRate") b.writeUInt32LE(1, 28);
  if (kind === "notWav") b.write("ftyp", 0);
  input(b);
  await expect(ensurePcm16WavFile("file:///bad.wav")).rejects.toThrow();
});
test("rejects short headers", async () => {
  input(Buffer.alloc(20));
  await expect(ensurePcm16WavFile("file:///bad.wav")).rejects.toThrow();
});

test("exports the selected PCM frames with a matching WAV header", async () => {
  const {
    cropPcm16WavFile,
  } = require("../../src/features/camera/utils/writePcmWav");
  const b = wav(1, 16, 22050 * 2 * 3);
  b.writeInt16LE(1234, 44 + 22050 * 2);
  b.writeInt16LE(-2345, 44 + 22050 * 2 + 2);
  input(b);
  await cropPcm16WavFile("file:///record.wav", 1, 1);
  const out = Buffer.from(
    (RNFS.writeFile as jest.Mock).mock.calls[0][1],
    "base64"
  );
  expect(out.readUInt32LE(40)).toBe(22050 * 2);
  expect(out.readUInt32LE(4)).toBe(out.length - 8);
  expect(out.readInt16LE(44)).toBe(1234);
  expect(out.readInt16LE(46)).toBe(-2345);
  expect(b.length).toBe(44 + 22050 * 2 * 3);
});

test("rejects crop outside the recording instead of uploading the full file", async () => {
  const {
    cropPcm16WavFile,
  } = require("../../src/features/camera/utils/writePcmWav");
  input(wav());
  await expect(cropPcm16WavFile("file:///record.wav", 1, 10)).rejects.toThrow();
  expect(RNFS.writeFile).not.toHaveBeenCalled();
});
