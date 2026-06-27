import * as Keychain from "react-native-keychain";
import Crypto from "react-native-quick-crypto";
import { BSON } from "realm";
import { Buffer } from "buffer";
import { usePending, useToken, useUser } from "../store/useStore";
import { disconnectSocket, refreshSocketToken, socketEmit, url } from "./socket";
import { isSameDay } from "../../utils/isSameDay";
import showSnackBar from "../../utils/snackBar";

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
    // return Date.now()
};

export const refreshAccessToken = async () => {
    const { accessToken, setAccessToken } = useToken.getState()
    const refreshToken = await Keychain.getGenericPassword({ service: "refreshToken" });
    const httpCall = await fetch(`${url}/user/refresh-access-token`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + accessToken
        },
        body: JSON.stringify({
            refreshToken: refreshToken.password,
        })
    })
    const res = await httpCall.json()
    console.log(res)
    if (res.success === true) {
        refreshSocketToken(res.accessToken)
        await setAccessToken(res.accessToken)
        return (res.accessToken)
    } else {
        if (res.message === "log in") {
            disconnectSocket()
            await setAccessToken("")
        }
        return null
    }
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
        if (message.uri) {
            const formData = new FormData();
            formData.append("file", {
                uri: message.uri,
                type: message.type,
                name: message.name,
                // name: `${user._id}-${sectorId}-${message.name}`,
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
                showSnackBar("an error occured");
            } else if (res.success === true) {
                const { note, ...rest } = message
                socketEmit("message", { ...rest, })
                console.log("uploaded file")
            }
        } else {
            // const { id, domain_id, sector_id, ...rest } = message
            if (message.domain_id === "ccccccc") {
                const secureMessage = await encrypt(message, publicKey)
                // const secureMessage = publicEncrypt({ key: publicKey }, Buffer.from(JSON.stringify(message)))
                socketEmit("direct-message", { buf: secureMessage, sectorId: message.sector_id, id: message.id })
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
            sourceUri: data.sourceUri || `file://${data.path}`,
            uri: data.localUri || `file://${data.path}`,
            name: data.name ? `${Date.now()}-${data.name}` : `${Date.now()}-Telli-img.jpg`,
            size: data.size
        }
    realm.write(() => {
        if (!isSameDay(time)) {
            realm.create("Data", { id: new BSON.ObjectId(), domain_id: domainId, sector_id: sectorId, creator_id: "user", createdAt: midnightTimestamp(), dateInfo: Date.now().toString() })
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

let delay = 125
let totalTimeout = 0
// useEffect(() => {
//     let timer;
//     const timeout = totalTimeout
//     // console.log(fetchedSectorIds)
//     if (!fetchedSectorIds.includes(chatBoxSectorId)) {
//         timer = setTimeout(() => {
//             getIssue(currDomainId, chatBoxSectorId, skip)
//         }, timeout);
//         delay += 125;
//         totalTimeout += delay
//     }
//     return () => clearTimeout(timer)
// }, [currDomainId])