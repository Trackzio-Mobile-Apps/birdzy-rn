import RNFS from "react-native-fs";

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const RETENTION_MS = 24 * 60 * 60 * 1000;
let sequence = 0;

/** Cache files outlive the share sheet so the receiving app can read them. */
export async function shareFeedAttachments(
  images: string[],
  message: string,
  title?: string
): Promise<{ success: boolean }> {
  const directory = `${RNFS.CachesDirectoryPath}/birdzy-feed-shares`;
  await RNFS.mkdir(directory);
  const existing = await RNFS.readDir(directory);
  await Promise.all(
    existing
      .filter(
        (file) =>
          file.isFile() &&
          /^share-\d+-\d+\./.test(file.name) &&
          file.mtime &&
          Date.now() - file.mtime.getTime() > RETENTION_MS
      )
      .map((file) => RNFS.unlink(file.path).catch(() => undefined))
  );

  const files: string[] = [];
  try {
    for (const uri of [...new Set(images.filter(Boolean))].slice(0, 2)) {
      if (!/^https?:\/\//i.test(uri))
        throw new Error(
          "This post image is unavailable. Please refresh and retry."
        );
      const extension =
        uri.split(/[?#]/)[0].match(/\.(jpe?g|png|webp|heic|gif)$/i)?.[1] ??
        "jpg";
      const path = `${directory}/share-${Date.now()}-${sequence++}.${extension}`;
      files.push(path);
      const response = await RNFS.downloadFile({
        fromUrl: uri,
        toFile: path,
        connectionTimeout: 15000,
        readTimeout: 15000,
      }).promise;
      if (response.statusCode < 200 || response.statusCode >= 300)
        throw new Error("Could not download the post image. Please retry.");
      const stat = await RNFS.stat(path);
      if (Number(stat.size) <= 0 || Number(stat.size) > MAX_IMAGE_BYTES)
        throw new Error("The post image is empty or too large to share.");
    }
    // Lazy load: old binaries show the normal share error instead of crashing at startup.
    const NativeShare = require("react-native-share")
      .default as typeof import("react-native-share").default;
    const options: Parameters<typeof NativeShare.open>[0] & {
      useInternalStorage: boolean;
    } = {
      title: title?.trim() || "Share Post",
      message,
      urls: files.map((path) => `file://${path}`),
      type: "image/*",
      failOnCancel: false,
      useInternalStorage: true,
    };
    return await NativeShare.open(options);
  } catch (error) {
    await Promise.all(
      files.map((path) => RNFS.unlink(path).catch(() => undefined))
    );
    throw error;
  }
}
