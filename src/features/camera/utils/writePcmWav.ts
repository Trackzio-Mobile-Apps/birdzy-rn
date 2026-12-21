import { Platform } from "react-native";
import RNFS from "react-native-fs";
import { isSoundPerfEnabled, soundPerfNow, soundPerfRecordTiming } from "./soundPerf";

function writeString(view: DataView, offset: number, value: string): void {
  for (let i = 0; i < value.length; i += 1) {
    view.setUint8(offset + i, value.charCodeAt(i));
  }
}

/** Chunked base64 encode — avoids O(n²) byte-by-byte string concat. */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
  }
  if (typeof globalThis.btoa !== "function") {
    throw new Error("btoa is unavailable — cannot write WAV file.");
  }
  return globalThis.btoa(binary);
}

export async function writePcmChunksToWavFile(
  chunks: Int16Array[],
  sampleRate: number,
  channels: number,
  fileName: string
): Promise<string> {
  const perf = isSoundPerfEnabled();
  const writeStart = perf ? soundPerfNow() : 0;

  const totalSamples = chunks.reduce((acc, c) => acc + c.length, 0);
  const pcm = new Int16Array(totalSamples);
  let offset = 0;
  for (const chunk of chunks) {
    pcm.set(chunk, offset);
    offset += chunk.length;
  }

  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = pcm.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  const pcmBytes = new Int16Array(buffer, 44);
  pcmBytes.set(pcm);

  const path = `${RNFS.CachesDirectoryPath}/${fileName}`;
  const base64 = arrayBufferToBase64(buffer);
  await RNFS.writeFile(path, base64, "base64");

  if (perf) {
    soundPerfRecordTiming("WavFinalization", soundPerfNow() - writeStart);
  }

  return Platform.OS === "ios" ? path : `file://${path}`;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  if (typeof globalThis.atob !== "function") {
    throw new Error("atob is unavailable — cannot inspect WAV file.");
  }
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function readFourCC(view: DataView, offset: number): string {
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3)
  );
}

/**
 * Ensures a local WAV file is standard 16-bit signed PCM (audioFormat = 1, bitsPerSample = 16).
 * If it is already 16-bit PCM, returns the original URI unchanged.
 * If it is 8-bit PCM, 24-bit PCM, 32-bit int PCM, or 32-bit IEEE float WAV, converts it to
 * 16-bit PCM WAV in the cache directory and returns the new file URI.
 */
export async function ensurePcm16WavFile(localUri: string): Promise<string> {
  const fsPath = localUri.startsWith("file://")
    ? localUri.slice(7)
    : localUri;
  const base64 = await RNFS.readFile(fsPath, "base64");
  const buffer = base64ToArrayBuffer(base64);
  if (buffer.byteLength < 44) throw new Error("Recording is empty or has an invalid WAV header. Please record again.");

  const view = new DataView(buffer);
  if (readFourCC(view, 0) !== "RIFF" || readFourCC(view, 8) !== "WAVE") {
    throw new Error("Sound identification requires a 16-bit PCM WAV recording.");
  }

  let audioFormat = 0;
  let channels = 1;
  let sampleRate = 22050;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;
  let blockAlign = 0;
  let byteRate = 0;
  if (view.getUint32(4, true) + 8 !== buffer.byteLength) {
    throw new Error("Recording WAV size is inconsistent. Please record again.");
  }

  let offset = 12;
  while (offset + 8 <= buffer.byteLength) {
    const chunkId = readFourCC(view, offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const bodyStart = offset + 8;
    if (bodyStart + chunkSize > buffer.byteLength) {
      throw new Error("Recording WAV is truncated. Please record again.");
    }
    if (chunkId === "fmt " && chunkSize >= 16) {
      audioFormat = view.getUint16(bodyStart, true);
      channels = view.getUint16(bodyStart + 2, true);
      sampleRate = view.getUint32(bodyStart + 4, true);
      bitsPerSample = view.getUint16(bodyStart + 14, true);
      byteRate = view.getUint32(bodyStart + 8, true);
      blockAlign = view.getUint16(bodyStart + 12, true);
    } else if (chunkId === "data") {
      dataOffset = bodyStart;
      dataSize = Math.min(chunkSize, buffer.byteLength - bodyStart);
    }
    offset = bodyStart + chunkSize + (chunkSize % 2);
  }

  if (dataOffset < 0 || dataSize <= 0 || channels < 1 || sampleRate <= 0 ||
      blockAlign !== channels * bitsPerSample / 8 || blockAlign <= 0 ||
      byteRate !== sampleRate * blockAlign || dataSize % blockAlign !== 0) {
    throw new Error("Recording WAV contains no complete audio frames or has invalid format metadata. Please record again.");
  }

  // Return only after validating the data chunk and frame alignment as well.
  if (audioFormat === 1 && bitsPerSample === 16) return localUri;

  let pcm16: Int16Array | null = null;
  if (audioFormat === 3 && bitsPerSample === 32) {
    // 32-bit IEEE float WAV -> 16-bit signed PCM
    const sampleCount = Math.floor(dataSize / 4);
    pcm16 = new Int16Array(sampleCount);
    for (let i = 0; i < sampleCount; i += 1) {
      const f = view.getFloat32(dataOffset + i * 4, true);
      const clamped = Math.max(-1, Math.min(1, Number.isFinite(f) ? f : 0));
      pcm16[i] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    }
  } else if (audioFormat === 1 && bitsPerSample === 24) {
    // 24-bit signed little-endian PCM -> 16-bit signed PCM
    const sampleCount = Math.floor(dataSize / 3);
    pcm16 = new Int16Array(sampleCount);
    for (let i = 0; i < sampleCount; i += 1) {
      const b1 = view.getUint8(dataOffset + i * 3 + 1);
      const b2 = view.getInt8(dataOffset + i * 3 + 2);
      pcm16[i] = (b2 << 8) | b1;
    }
  } else if (audioFormat === 1 && bitsPerSample === 32) {
    // 32-bit signed int PCM -> 16-bit signed PCM
    const sampleCount = Math.floor(dataSize / 4);
    pcm16 = new Int16Array(sampleCount);
    for (let i = 0; i < sampleCount; i += 1) {
      pcm16[i] = view.getInt32(dataOffset + i * 4, true) >> 16;
    }
  } else if (audioFormat === 1 && bitsPerSample === 8) {
    // 8-bit unsigned PCM -> 16-bit signed PCM
    pcm16 = new Int16Array(dataSize);
    for (let i = 0; i < dataSize; i += 1) {
      pcm16[i] = (view.getUint8(dataOffset + i) - 128) << 8;
    }
  }

  if (!pcm16) throw new Error("Unsupported WAV encoding. Please record a new 16-bit PCM WAV in the app.");

  const convertedPath = await writePcmChunksToWavFile(
    [pcm16],
    sampleRate,
    channels,
    `bird-sound-pcm16-${Date.now()}.wav`
  );
  return convertedPath.startsWith("file://")
    ? convertedPath
    : `file://${convertedPath}`;
}

/** Diagnostic metadata for an already validated PCM16 upload; no location/auth data. */
export async function pcm16WavReport(uri: string): Promise<Record<string, unknown>> {
  const path = uri.replace(/^file:\/\//, "");
  const buffer = base64ToArrayBuffer(await RNFS.readFile(path, "base64"));
  const view = new DataView(buffer);
  let sampleRate = 0;
  let channels = 0;
  let dataBytes = 0;
  let peak = 0;
  let squares = 0;
  let zeroSamples = 0;
  for (let offset = 12; offset + 8 <= buffer.byteLength;) {
    const id = readFourCC(view, offset);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === "fmt ") {
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
    }
    if (id === "data") {
      dataBytes = size;
      for (let i = body; i < body + size; i += 2) {
        const sample = view.getInt16(i, true);
        peak = Math.max(peak, Math.abs(sample));
        squares += sample * sample;
        if (sample === 0) zeroSamples += 1;
      }
    }
    offset = body + size + size % 2;
  }
  return {
    audioFormat: 1, bitsPerSample: 16, channels, sampleRate,
    fileBytes: buffer.byteLength, dataBytes,
    durationSeconds: dataBytes / (2 * channels * sampleRate),
    peak, rms: Math.sqrt(squares / (dataBytes / 2)), zeroSamples,
    sha256: await RNFS.hash(path, "sha256"),
  };
}

/** Export only the selected complete PCM frames; source remains intact for retry. */
export async function cropPcm16WavFile(
  uri: string,
  startSec: number,
  durationSec: number
): Promise<string> {
  if (
    !Number.isFinite(startSec) ||
    startSec < 0 ||
    !Number.isFinite(durationSec) ||
    durationSec <= 0
  ) {
    throw new Error("Invalid recording selection.");
  }
  const normalized = await ensurePcm16WavFile(uri);
  const buffer = base64ToArrayBuffer(
    await RNFS.readFile(normalized.replace(/^file:\/\//, ""), "base64")
  );
  const view = new DataView(buffer);
  let channels = 0;
  let sampleRate = 0;
  let dataOffset = 0;
  let dataSize = 0;
  for (let offset = 12; offset + 8 <= buffer.byteLength; ) {
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    const id = readFourCC(view, offset);
    if (id === "fmt ") {
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
    } else if (id === "data") {
      dataOffset = body;
      dataSize = size;
    }
    offset = body + size + (size % 2);
  }
  const totalFrames = dataSize / (channels * 2);
  const firstFrame = Math.round(startSec * sampleRate);
  const frames = Math.round(durationSec * sampleRate);
  // Allow sub-frame rounding only; never silently upload a shorter selection.
  if (
    !channels ||
    !sampleRate ||
    frames <= 0 ||
    firstFrame + frames > totalFrames + 1
  ) {
    throw new Error("Recording selection exceeds the available audio.");
  }
  const count = Math.min(frames, totalFrames - firstFrame) * channels;
  const pcm = new Int16Array(count);
  for (let i = 0; i < count; i += 1) {
    pcm[i] = view.getInt16(dataOffset + (firstFrame * channels + i) * 2, true);
  }
  return writePcmChunksToWavFile(
    [pcm],
    sampleRate,
    channels,
    `bird-crop-${Date.now()}.wav`
  );
}
