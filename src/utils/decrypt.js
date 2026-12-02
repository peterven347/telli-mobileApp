import { createDecipheriv, privateDecrypt } from "react-native-quick-crypto";
import { useToken } from "../store/useStore";

export const decrypt = async (encryptedString) => {
    const privateKey = useToken.getState().privateKey
    try {
        console.log(encryptedString)
        const payload = await JSON.parse(
            Buffer.from(encryptedString, "base64").toString("utf8")
        );
        const { encryptedKey, iv, data } = payload;
        const aesKey = privateDecrypt(
            privateKey,
            Buffer.from(encryptedKey, "base64")
        );

        const decipher = createDecipheriv(
            "aes-256-cbc",
            aesKey,
            Buffer.from(iv, "base64")
        );

        let decrypted = decipher.update(data, "base64", "utf8");
        decrypted += decipher.final("utf8");
        return decrypted;
    } catch (error) {
        console.log("Decrypt error:", error);
        return
    }
};