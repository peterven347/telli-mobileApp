import Crypto from "react-native-quick-crypto";
import { BSON } from "realm";
import { Buffer } from "buffer";
import { useToken, useUser } from "../store/useStore";
import { socketEmit, url } from "./socket";
import { isSameDay } from "../utils/isSameDay";
import { uploadEncFile } from "../utils/uploadEncFile"
import showSnackBar from "../utils/snackBar";

export const CHAT_URL = `${url}/chat`
const {
    randomBytes,
    createCipheriv,
    publicEncrypt,
} = Crypto;

const { user } = useUser.getState()

function midnightTimestamp() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
};


const encrypt = async (data, publicKey) => {
    try {
        const text = JSON.stringify(data);
        const aesKey = randomBytes(32);
        const iv = randomBytes(16);

        const cipher = createCipheriv("aes-256-cbc", aesKey, iv);

        let encrypted = cipher.update(text, "utf8", "base64");
        encrypted += cipher.final("base64");

        const encryptedKey = publicEncrypt(
            publicKey,
            aesKey
        ).toString("base64");

        const payload = {
            encryptedKey,
            iv: iv.toString("base64"),
            data: encrypted,
        };

        const encryptedPayloadString = Buffer.from(
            JSON.stringify(payload),
            "utf8"
        ).toString("base64");

        return encryptedPayloadString;
    } catch (error) {
        console.log("Encrypt error:", error);
    }
};

export const getDomains = async (realm) => {
    try {
        let accessToken = useToken.getState().accessToken
        const httpCall = await fetch(`${url}/chat/domain`, {
            headers: {
                Authorization: "Bearer " + accessToken,
            }
        })
        const res = await httpCall.json()
        console.log("getdomains", res)
        if (res.exp) {
            let accessToken_ = await refreshAccessToken()
            if (accessToken_) {
                getDomains()
            }
        } else if (res.success === true) {
            realm.write(() => {
                for (const d of res.domains) {
                    realm.create(
                        "Domain",
                        {
                            _id: new BSON.ObjectId(d._id),
                            name: d.name,
                            time: new Date(d.updatedAt).getTime(),
                        },
                    );

                    for (const s of d.sectors ?? []) {
                        realm.create(
                            "Sector",
                            {
                                _id: new BSON.ObjectId(s._id),
                                domain_id: new BSON.ObjectId(s.domain_id),
                                title: s.title,
                                status: s.status,
                                members: s.members.map((m) => ({
                                    _id: new BSON.ObjectId(m._id),
                                    isAdmin: m.isAdmin || false,
                                    user_name: m.user_name ?? "peter",
                                })),
                            },
                        );
                    }
                }
            });
        }
    } catch (err) {
        console.log(err)
    }
};

export const emitMessage = async (message, publicKey) => {
    const sectorId = message.sector_id
    const { accessToken } = useToken.getState()
    try {
        if (message.domain_id.toHexString() === "cccccccccccccccccccccccc") {
            if (message.uri && message.type !== "location") {
                const uploadId = await uploadEncFile({
                    filePath: message.uri,
                    fileName: message.name,
                    recipientPublicKeyPem: publicKey,
                    apiBaseUrl: url,
                    authToken: accessToken
                })
                if (uploadId) {
                    const secureMessage = await encrypt({ ...message, uploadId }, publicKey)
                    socketEmit("direct-message", { buf: secureMessage, sectorId: message.sector_id, id: message.id })
                }
            } else {
                const secureMessage = await encrypt(message, publicKey)
                socketEmit("direct-message", { buf: secureMessage, sectorId: message.sector_id, id: message.id })
            }
        } else {
            if (message.uri && message.type !== "location") {
                const formData = new FormData();
                formData.append("file", {
                    uri: message.uri,
                    type: message.type,
                    name: "image",
                });
                const httpCall = await fetch(`${url}/chat/message/${sectorId}`, {
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                    },
                    method: "POST",
                    body: formData,
                });
                const res = await httpCall.json();
                if (res.exp) {
                    const accessToken_ = await refreshAccessToken();
                    if (accessToken_) {
                        httpCall();
                    } else {
                        console.log("repeat");
                    }
                } else if (res.success === false) {
                    console.log(res)
                    showSnackBar("failed to send some messages");
                } else if (res.success === true) {
                    socketEmit("sector-message", message)
                    console.log("uploaded file")
                }
            } else {
                socketEmit("sector-message", message)
            }
        }
    } catch (err) {
        console.log(err)
    }
};

export const appendMessage = async (data, sectorId, domainId, time, realm, publicKey) => {
    const id = new BSON.ObjectId()
    const message = typeof data === "string" ?
        {
            id: id,
            type: "note",
            domain_id: new BSON.ObjectId(domainId),
            sector_id: new BSON.ObjectId(sectorId),
            creator_id: new BSON.ObjectId(user._id),
            createdAt: Date.now(),
            note: data.trim()
        }
        :
        {
            id: id,
            domain_id: new BSON.ObjectId(domainId),
            sector_id: new BSON.ObjectId(sectorId),
            creator_id: new BSON.ObjectId(user._id),
            createdAt: Date.now(),
            type: data.type,
            uri: data.localUri || data.uri,
            name: data.name ? `${Date.now()}-${data.name}` : `${Date.now()}-Telli-img.jpg`,
            size: data.size
        }
    realm.write(() => {
        if (!isSameDay(time)) {
            realm.create("Data", {
                id: new BSON.ObjectId(),
                domain_id: new BSON.ObjectId(domainId),
                sector_id: new BSON.ObjectId(sectorId),
                creator_id: new BSON.ObjectId(user._id),
                type: "date-info",
                createdAt: midnightTimestamp(),
            })
        }
        realm.create("Data", message)
        const sector = realm.objectForPrimaryKey("Sector", sectorId);
        if (sector) {
            sector.time = time ? Date.now() > time ? Date.now() : time : Date.now()
            sector.lastMessageId = new BSON.ObjectId(message.id)
        }
        const domain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId(domainId));
        if (domain) {
            domain.time = Date.now()
        }
    })
    emitMessage(message, publicKey)
};

export const updateImg = async (uri, sectorId, folder) => {
    try {
        const accessToken = useToken.getState().accessToken
        const httpCall = await fetch(`${url}/files/signature/${sectorId}`, {
            headers: {
                Authorization: "Bearer " + accessToken,
            },
        })
        const res = await httpCall.json()
        const { signature, timestamp, apiKey, cloudName } = res

        const formData = new FormData()
        formData.append("file", { uri, name: `${sectorId}.jpg`, type: "image/jpeg" })
        formData.append("api_key", apiKey)
        formData.append("signature", signature)

        formData.append("timestamp", timestamp.toString())
        formData.append("folder", folder)
        formData.append("public_id", sectorId)

        const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
            method: "POST",
            body: formData,
        })
        
        console.log(cloudRes)

        return cloudRes.status
    } catch (err) {
        console.log(err)
    }
};

