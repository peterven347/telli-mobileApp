// crypto.ts
// Hybrid encryption helpers for the React Native client.
// Uses react-native-quick-crypto (native-backed, Node-compatible crypto API) —
// plain JS crypto libraries are far too slow for multi-MB files on device.
//
//   npm install react-native-quick-crypto react-native-fs buffer

import crypto from 'react-native-quick-crypto';
import { Buffer } from 'react-native-quick-crypto'; 

export const AES_KEY_BYTES = 32; // AES-256
export const IV_BYTES = 12; // recommended IV length for GCM
export const AUTH_TAG_BYTES = 16;

export interface EncryptedChunk {
  iv: Buffer;
  ciphertext: Buffer;
  authTag: Buffer;
}

/** Generate a fresh random AES-256 key. Call once per file, never reuse across files. */
export function generateFileKey(): Buffer {
  return crypto.randomBytes(AES_KEY_BYTES);
}

/** Encrypt a single chunk with AES-256-GCM using a random per-chunk IV. */
export function encryptChunk(plaintext: Buffer, fileKey: Buffer): EncryptedChunk {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', fileKey, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return { iv, ciphertext, authTag };
}

/** Decrypt a single chunk, throws if the auth tag doesn't match (tampered/corrupted data). */
export function decryptChunk(
  ciphertext: Buffer,
  fileKey: Buffer,
  iv: Buffer,
  authTag: Buffer,
): Buffer {
  const decipher = crypto.createDecipheriv('aes-256-gcm', fileKey, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Wire format for one chunk sent over HTTP: [12-byte IV][ciphertext][16-byte auth tag].
 * Self-describing so the server never needs to parse per-chunk JSON metadata,
 * and the client can split it back apart on download with fixed offsets.
 */
export function packChunk(chunk: EncryptedChunk): Buffer {
  return Buffer.concat([chunk.iv, chunk.ciphertext, chunk.authTag]);
}

export function unpackChunk(wire: Buffer): {
  iv: Buffer;
  ciphertext: Buffer;
  authTag: Buffer;
} {
  const iv = wire.subarray(0, IV_BYTES);
  const authTag = wire.subarray(wire.length - AUTH_TAG_BYTES);
  const ciphertext = wire.subarray(IV_BYTES, wire.length - AUTH_TAG_BYTES);
  return { iv, ciphertext, authTag };
}

/** Wrap the file's AES key with the recipient's RSA public key (RSA-OAEP, SHA-256). */
export function wrapFileKey(fileKey: Buffer, recipientPublicKeyPem: string): Buffer {
  return crypto.publicEncrypt(
    {
      key: recipientPublicKeyPem,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    fileKey,
  );
}

/** Unwrap the file's AES key with our own RSA private key. Never leaves the device. */
export function unwrapFileKey(wrappedKey: Buffer, myPrivateKeyPem: string): Buffer {
  return crypto.privateDecrypt(
    {
      key: myPrivateKeyPem,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    wrappedKey,
  );
}

/** SHA-256 hash of the full plaintext, used as an end-to-end integrity check in the manifest. */
export function sha256(data: Buffer): Buffer {
  return crypto.createHash('sha256').update(data).digest();
}
