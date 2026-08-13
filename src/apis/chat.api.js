import Crypto from "react-native-quick-crypto";
import { BSON } from "realm";
import { Buffer } from "buffer";
import { usePending, useToken, useUser } from "../store/useStore";
import { socketEmit, url } from "./socket";
import { isSameDay } from "../utils/isSameDay";
import showSnackBar from "../utils/snackBar";
import { Alert } from "react-native";
import { uploadFile } from "../utils/uploadFile"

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

export const sendPendingVotes = async (issuesId) => {
    const { accessToken } = useToken.getState()
    const { setPendingVotes } = usePending()
    try {
        const httpCall = fetch(`${url}/issue`, {
            headers: {
                Authorization: "Bearer " + accessToken,
            },
            method: "PATCH",
            body: JSON.stringify({ data: [...new Set(issuesId)] })
        })
        const res = await httpCall.json()
        if (res.exp) {
            let accessToken_ = await refreshAccessToken()
            if (accessToken_) {
                sendPendingVotes(issuesId)
            }
        }
        if (res.success === true) {
            setPendingVotes([])
        }
    } catch (err) {
        console.log(err)
    }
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

export const emitMessage = async (message, publicKey) => {
    const sectorId = message.sector_id
    const { accessToken } = useToken.getState()
    try {
        if (message.domain_id === "ccccccc") {
            if (message.uri) {
                // const uploadId = await uploadFile({
                //     filePath: message.uri,
                //     fileName: message.name,
                //     recipientPublicKeyPem: publicKey,
                //     apiBaseUrl: url,
                //     authToken: accessToken
                // })
                // if(uploadId) {
                //     const secureMessage = await encrypt({...message, uploadId}, publicKey)
                //     socketEmit("direct-message", { buf: secureMessage, sectorId: message.sector_id, id: message.id })
                // }
            } else {   
                const secureMessage = await encrypt(message, publicKey)
                socketEmit("direct-message", { buf: secureMessage, sectorId: message.sector_id, id: message.id })
            }
        } else {
            if (message.uri) {
                const formData = new FormData();
                formData.append("file", {
                    uri: message.uri,
                    type: message.type,
                    name: message.name,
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
                    showSnackBar("an error occured");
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
            domain_id: domainId,
            sector_id: sectorId,
            creator_id: user._id,
            createdAt: Date.now(),
            note: data.trim()
        }
        :
        {
            id: id,
            domain_id: domainId,
            sector_id: sectorId,
            creator_id: user._id,
            createdAt: Date.now(),
            type: data.type,
            sourceUri: data.sourceUri || data.uri,
            uri: data.localUri || data.uri,
            name: data.name ? `${Date.now()}-${data.name}` : `${Date.now()}-Telli-img.jpg`,
            size: data.size
        }
    realm.write(() => {
        if (!isSameDay(time)) {
            realm.create("Data", { id: new BSON.ObjectId(), type: "date-info", domain_id: domainId, sector_id: sectorId, creator_id: "user", createdAt: midnightTimestamp(), dateInfo: Date.now().toString() })
        }
        realm.create("Data", message)
        const sector = realm.objectForPrimaryKey("Sector", sectorId);
        if (sector) {
            sector.time = time ? Date.now() > time ? Date.now() : time : Date.now()
        }
        const domain = realm.objectForPrimaryKey("Domain", domainId);
        if (domain) {
            domain.time = Date.now()
        }
    })
    emitMessage(message, publicKey)
};