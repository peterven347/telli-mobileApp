import {
  publicEncrypt,
  privateDecrypt,
  randomBytes,
  createCipheriv,
  createDecipheriv,
  constants
} from 'react-native-quick-crypto';

export class SecureMessenger {
  constructor(private myPrivateKey: any, private myPublicKey: any) { }

  // Encrypt message for recipient
  encryptFor(recipientPublicKey: any, message: string): { encryptedKey: string; iv: string; ciphertext: string } {
    // Generate ephemeral AES key
    const aesKey = randomBytes(32);
    const iv = randomBytes(16);

    // Encrypt message with AES
    const cipher = createCipheriv('aes-256-gcm', aesKey, iv);
    let ciphertext = cipher.update(message, 'utf8', 'base64');
    ciphertext += cipher.final('base64');
    const authTag = cipher.getAuthTag();

    // Encrypt AES key with recipient's public key
    const encryptedKey = publicEncrypt({
      key: recipientPublicKey,
      padding: constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256'
    }, aesKey);

    return {
      encryptedKey: encryptedKey.toString('base64'),
      iv: iv.toString('base64') + ':' + authTag.toString('base64'),
      ciphertext
    };
  }

  // Decrypt message from sender
  decryptFrom(encrypted: { encryptedKey: string; iv: string; ciphertext: string }): string {
    // Decrypt AES key with my private key
    const aesKey = privateDecrypt({
      key: this.myPrivateKey,
      padding: constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256'
    }, Buffer.from(encrypted.encryptedKey, 'base64'));

    // Parse IV and auth tag
    const [ivB64, tagB64] = encrypted.iv.split(':');
    const iv = Buffer.from(ivB64, 'base64');
    const authTag = Buffer.from(tagB64, 'base64');

    // Decrypt message with AES
    const decipher = createDecipheriv('aes-256-gcm', aesKey, iv);
    decipher.setAuthTag(authTag);

    let message = decipher.update(encrypted.ciphertext, 'base64', 'utf8');
    message += decipher.final('utf8');

    return message;
  }
}

// const alice = new SecureMessenger(alicePrivateKey, alicePublicKey);
// const bob = new SecureMessenger(bobPrivateKey, bobPublicKey);

// // Alice sends encrypted message to Bob
// const encrypted = alice.encryptFor(bobPublicKey, 'Meet at 3pm');

// // Bob decrypts
// const message = bob.decryptFrom(encrypted);
// console.log(message);
