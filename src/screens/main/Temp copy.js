import React, { useState } from "react";
import { View, TextInput, Button, Text, ScrollView } from "react-native";
import Crypto from "react-native-quick-crypto";
import { Buffer } from "buffer";
import * as Keychain from "react-native-keychain";

const {
  randomBytes,
  createCipheriv,
  createDecipheriv,
  publicEncrypt,
  privateDecrypt,
} = Crypto;

const loadKeys = async () => {
  const credentials = await Keychain.getGenericPassword({
    service: "com.telli.keys",
  });

  if (!credentials) {
    return null;
  }

  return {
    privateKey: credentials.password,
    publicKey: credentials.username,
  };
};

export default function HybridCryptoDemo() {
  const [text, setText] = useState("");
  const [encryptedString, setEncryptedString] = useState("");
  const [decryptedText, setDecryptedText] = useState("");

  // 🔐 ENCRYPT
  const encrypt = async () => {
    try {
      const keys = await loadKeys();

      if (!keys) {
        throw new Error("Keys not found");
      }

      const { publicKey } = keys;

      const text = JSON.stringify({
        name: "Petiiiiiier",
        id: "456789",
      });

      // Generate AES key + IV
      const aesKey = randomBytes(32);
      const iv = randomBytes(16);

      // Encrypt data with AES
      const cipher = createCipheriv("aes-256-cbc", aesKey, iv);

      let encrypted = cipher.update(text, "utf8", "base64");
      encrypted += cipher.final("base64");

      // Encrypt AES key with RSA
      const encryptedKey = publicEncrypt(
        publicKey,
        aesKey
      ).toString("base64");

      // Create payload object
      const payload = {
        encryptedKey,
        iv: iv.toString("base64"),
        data: encrypted,
      };

      // Convert payload to ONE STRING
      const encryptedPayloadString = Buffer.from(
        JSON.stringify(payload),
        "utf8"
      ).toString("base64");

      setEncryptedString(encryptedPayloadString);
      console.log(encryptedPayloadString);
      setDecryptedText("");
    } catch (error) {
      console.log("Encrypt error:", error);
    }
  };

  // 🔓 DECRYPT
  const decrypt = async () => {
    try {
      const keys = await loadKeys();

      if (!keys) {
        throw new Error("Keys not found");
      }

      const { privateKey } = keys;

      if (!encryptedString) {
        return;
      }

      // Decode payload string
      const payload = JSON.parse(
        Buffer.from(encryptedString, "base64").toString("utf8")
      );

      const { encryptedKey, iv, data } = payload;

      // Decrypt AES key
      const aesKey = privateDecrypt(
        privateKey,
        Buffer.from(encryptedKey, "base64")
      );

      // Decrypt data
      const decipher = createDecipheriv(
        "aes-256-cbc",
        aesKey,
        Buffer.from(iv, "base64")
      );

      let decrypted = decipher.update(data, "base64", "utf8");
      decrypted += decipher.final("utf8");

      setDecryptedText(decrypted);
    } catch (error) {
      console.log("Decrypt error:", error);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }}>
      <Text
        style={{
          fontSize: 18,
          fontWeight: "600",
          marginBottom: 10,
        }}
      >
        Hybrid RSA + AES Crypto Demo
      </Text>

      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Enter message"
        style={{
          borderWidth: 1,
          padding: 10,
          borderRadius: 8,
          marginBottom: 10,
        }}
      />

      <Button title="Encrypt" onPress={encrypt} />

      {!!encryptedString && (
        <View style={{ marginTop: 20 }}>
          <Text style={{ fontWeight: "600" }}>
            Encrypted String:
          </Text>

          <Text selectable style={{ fontSize: 12 }}>
            {encryptedString}
          </Text>

          <View style={{ marginTop: 10 }}>
            <Button title="Decrypt" onPress={decrypt} />
          </View>
        </View>
      )}

      {!!decryptedText && (
        <View style={{ marginTop: 20 }}>
          <Text style={{ fontWeight: "600" }}>
            Decrypted:
          </Text>

          <Text>{decryptedText}</Text>
        </View>
      )}
    </ScrollView>
  );
}