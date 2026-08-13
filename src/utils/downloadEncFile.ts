// downloadFile.ts
// Fetches an uploaded file's manifest, unwraps the AES key with our private
// key, then streams + decrypts chunks and writes them to disk in order.
//
//   npm install react-native-fs buffer

import RNFS from 'react-native-fs';
import { Buffer } from 'react-native-quick-crypto';
import { unwrapFileKey, decryptChunk, unpackChunk, sha256 } from './crypto';
import { url } from "../apis/socket"
import { useToken } from '../store/useStore';

const apiBaseUrl = url
const MAX_CONCURRENT_DOWNLOADS = 3;
const MAX_RETRIES_PER_CHUNK = 4;

export interface DownloadFileOptions {
  uploadId: string;
  myPrivateKeyPem: string;
  destPath: string; // where to write the decrypted file locally
  onProgress?: (downloadedChunks: number, totalChunks: number) => void;
}

interface Manifest {
  fileName: string;
  fileSize: number;
  totalChunks: number;
  wrappedKey: string; // base64
  fileHash: string; // base64, hash-of-chunk-hashes computed at upload time
}

/** Downloads, decrypts, and writes a file, returning the local path once complete. */
export async function downloadEncFile(opts: DownloadFileOptions): Promise<string> {
  const authToken = useToken.getState().accessToken
  const { uploadId, myPrivateKeyPem, destPath, onProgress } = opts;

  const manifestRes = await fetch(`${apiBaseUrl}/files/${uploadId}/manifest`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  if (!manifestRes.ok) throw new Error(`Failed to fetch manifest: ${manifestRes.status}`);
  const manifest = (await manifestRes.json()) as Manifest;

  const fileKey = unwrapFileKey(Buffer.from(manifest.wrappedKey, 'base64'), myPrivateKeyPem);

  // Make sure we start from an empty file, since we append chunk by chunk.
  if (await RNFS.exists(destPath)) await RNFS.unlink(destPath);
  await RNFS.writeFile(destPath, '', 'utf8');

  const chunkHashes: Buffer[] = new Array(manifest.totalChunks);
  const pending = new Map<number, Buffer>(); // decrypted chunks waiting to be written in order
  let nextToWrite = 0;
  let downloaded = 0;

  async function flushWritable() {
    while (pending.has(nextToWrite)) {
      const plaintext = pending.get(nextToWrite)!;
      pending.delete(nextToWrite);
      // react-native-fs has no native append-bytes API, so we append base64
      // and let the native layer decode it — still a streaming write, not
      // an in-memory concat of the whole file.
      await RNFS.appendFile(destPath, plaintext.toString('base64'), 'base64');
      nextToWrite++;
    }
  }

  let nextIndex = 0;
  async function worker() {
    while (nextIndex < manifest.totalChunks) {
      const index = nextIndex++;
      const plaintext = await downloadAndDecryptChunkWithRetry(
        apiBaseUrl,
        uploadId,
        index,
        fileKey,
        authToken,
      );
      chunkHashes[index] = sha256(plaintext);
      pending.set(index, plaintext);
      await flushWritable();

      downloaded++;
      onProgress?.(downloaded, manifest.totalChunks);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(MAX_CONCURRENT_DOWNLOADS, manifest.totalChunks) }, worker),
  );

  const fileHash = sha256(Buffer.concat(chunkHashes));
  if (fileHash.toString('base64') !== manifest.fileHash) {
    await RNFS.unlink(destPath).catch(() => { });
    throw new Error('File integrity check failed — hash mismatch after decryption');
  }

  console.log(destPath)
  return destPath;
}

async function downloadAndDecryptChunkWithRetry(
  apiBaseUrl: string,
  uploadId: string,
  index: number,
  fileKey: Buffer,
  authToken: string,
): Promise<Buffer> {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_RETRIES_PER_CHUNK; attempt++) {
    try {
      const res = await fetch(`${apiBaseUrl}/files/${uploadId}/chunks/${index}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error(`Chunk ${index} download failed: ${res.status}`);
      const wire = Buffer.from(await res.arrayBuffer());
      const { iv, ciphertext, authTag } = unpackChunk(wire);
      // Throws if the auth tag doesn't match — corrupted or tampered chunk.
      return decryptChunk(ciphertext, fileKey, iv, authTag);
    } catch (err) {
      lastError = err;
      await sleep(300 * 2 ** attempt);
    }
  }
  throw lastError;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
