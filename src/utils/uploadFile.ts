import RNFS from 'react-native-fs';
import { Buffer } from 'react-native-quick-crypto'; 
import {
	generateFileKey,
	encryptChunk,
	packChunk,
	wrapFileKey,
	sha256,
} from "./crypto";

export const CHUNK_SIZE = 4 * 1024 * 1024; // 4MB plaintext per chunk
const MAX_CONCURRENT_UPLOADS = 3;
const MAX_RETRIES_PER_CHUNK = 4;

export interface UploadFileOptions {
	filePath: string; // local path, e.g. from a file/document picker
	fileName: string;
	recipientPublicKeyPem: string;
	apiBaseUrl: string;
	authToken: string;
	onProgress?: (uploadedChunks: number, totalChunks: number) => void;
}

/** Uploads a file end to end and returns the server-assigned uploadId. */
export async function uploadFile(opts: UploadFileOptions): Promise<string> {
	const { filePath, fileName, recipientPublicKeyPem, apiBaseUrl, authToken, onProgress } = opts;
	const stat = await RNFS.stat(filePath);
	const fileSize = Number(stat.size);
	const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);

	const fileKey = generateFileKey();
	const wrappedKey = wrapFileKey(fileKey, recipientPublicKeyPem);
	
	// Hash the plaintext as we go so we don't have to re-read the file afterwards.
	const chunkHashes: Buffer[] = [];
	
	// 1. Open an upload session on the server.
	const initRes = await fetch(`${apiBaseUrl}/files/init`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
		body: JSON.stringify({
			fileName,
			fileSize,
			totalChunks,
			wrappedKey: wrappedKey.toString('base64'),
		}),
	});
	if (!initRes.ok) throw new Error(`Failed to init upload: ${initRes.status}`);
	const { uploadId } = (await initRes.json()) as { uploadId: string };
	console.log("opts")

	// 2. Upload chunks with bounded concurrency.
	let nextIndex = 0;
	let uploaded = 0;

	async function worker() {
		while (nextIndex < totalChunks) {
			const index = nextIndex++;
			const position = index * CHUNK_SIZE;
			const length = Math.min(CHUNK_SIZE, fileSize - position);

			const base64Chunk = await RNFS.read(filePath, length, position, 'base64');
			const plaintext = Buffer.from(base64Chunk, 'base64');
			chunkHashes[index] = sha256(plaintext);

			const encrypted = encryptChunk(plaintext, fileKey);
			const wire = packChunk(encrypted);

			await uploadChunkWithRetry(apiBaseUrl, uploadId, index, wire, authToken);

			uploaded++;
			onProgress?.(uploaded, totalChunks);
		}
	}

	await Promise.all(
		Array.from({ length: Math.min(MAX_CONCURRENT_UPLOADS, totalChunks) }, worker),
	);

	// 3. Finalize — tells the server every chunk is present and hands over the
	//    plaintext hash so the recipient can verify the reassembled file.
	const fileHash = sha256(Buffer.concat(chunkHashes)); // hash-of-hashes, cheap to verify per chunk too
	const completeRes = await fetch(`${apiBaseUrl}/files/${uploadId}/complete`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
		body: JSON.stringify({ fileHash: fileHash.toString('base64') }),
	});
	if (!completeRes.ok) throw new Error(`Failed to complete upload: ${completeRes.status}`);

	console.log(uploadId)
	return uploadId;
}

async function uploadChunkWithRetry(
	apiBaseUrl: string,
	uploadId: string,
	index: number,
	wire: Buffer,
	authToken: string,
): Promise<void> {
	let lastError: unknown;
	for (let attempt = 0; attempt < MAX_RETRIES_PER_CHUNK; attempt++) {
		try {
			const res = await fetch(`${apiBaseUrl}/files/${uploadId}/chunks/${index}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/octet-stream',
					Authorization: `Bearer ${authToken}`,
				},
				body: wire,
			});
			if (!res.ok) throw new Error(`Chunk ${index} upload failed: ${res.status}`);
			return;
		} catch (err) {
			lastError = err;
			await sleep(300 * 2 ** attempt); // exponential backoff
		}
	}
	throw lastError;
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
