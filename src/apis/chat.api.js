import * as Keychain from "react-native-keychain";
import showSnackBar from "../../utils/snackBar";
import { useDomain, usePending, useToken, useUser } from "../store/useStore";
import { isSameDay } from "../../utils/isSameDay";
import { disconnectSocket, refreshSocketToken, initSocket, socketEmit, url } from "./socket";
import { publicEncrypt } from "react-native-quick-crypto";
import { Alert } from "react-native";
import { BSON } from "realm";
export const CHAT_URL = `${url}/chat`

const { setDomains, setFetchedSectorIds } = useDomain.getState()
const { user } = useUser.getState()

function midnightTimestamp() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
};

// const getNewRefreshToken = async () => {
//     try {
//         const val = await fetch(`${url}/user/login`, {
//             method: "POST",
//             headers: {
//                 "Content-Type": "application/json",
//             },
//             body: JSON.stringify({
//                 email: email,
//                 password: password,
//                 fcmToken: fcmToken
//             })
//         })
//         const res = await val.json()
//         if (res.success === true) {
//             await setAccessToken(res.accessToken)
//             await Keychain.setGenericPassword("refreshToken", res.refreshToken, { service: "refreshToken" });
//             const socket = await initSocket();
//             socket.connect()
//         }
//     } catch (err) {
//         console.log(err)
//     }
// }

export const refreshAccessToken = async () => {
    console.log("refreshing token")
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
    if (res.success === true) {
        console.log("token refreshed")
        refreshSocketToken(res.accessToken)
        console.log("retrying socket connection")
        await setAccessToken(res.accessToken)
        return (res.accessToken)
    } else {
        if (res.message === "log in") {
            disconnectSocket()
            await setAccessToken("") // replace with gwtNewRefreshToken ?
        }
        return null
    }
};

export const getIssue = async (domainId, sectorId, skip) => {
    const { accessToken } = useToken.getState()
    try {
        const httpCall = await fetch(`${url}/issue/${sectorId}/${skip}`, {
            headers: {
                Authorization: "Bearer " + accessToken,
            },
            method: "GET",
        })
        const res = await httpCall.json()
        if (res.exp) {
            let accessToken_ = await refreshAccessToken()
            if (accessToken_) {
                getIssue(domainId, sectorId, skip)
            } else {
                console.log("repeat getIssue")
            }
        }
        if (res.success === true) {
            setFetchedSectorIds(prev => [...new Set([...prev, sectorId])])
        }
        if (res.success === true && res.data.length >= 1) {
            setDomains(prev =>
                prev.map(d => {
                    if (d._id !== domainId) return d
                    return {
                        ...d,
                        sectors: d.sectors.map(s => {
                            if (s._id !== sectorId) return s;
                            return {
                                ...s,
                                data: [...res.data, ...(s.data || [])]
                            };
                        }),
                    };
                })
            )
        };
    } catch (err) {
        console.log(err)
    }
};

// export const sendPendingIssue = async (issue) => {
//     const { accessToken } = useToken.getState()
//     try {
//         const formData = new FormData()
//         formData.append("note", issue.note)
//         issue.pictures.forEach((i, index) => {
//             if (i.uri && typeof i.uri === "string") {
//                 formData.append("files", {
//                     uri: i.uri,
//                     type: i.type || "application/octet-stream",
//                     name: `_id-${i.fileName || `photo-${index}.jpg`}`
//                 });
//             } else {
//                 console.warn("Skipping invalid image:", i);
//             }
//         });

//         console.log("start sending...")
//         const httpCall = await fetch(`${url}/issue/${issue.sectorId}`, {
//             headers: {
//                 Authorization: "Bearer " + accessToken,
//             },
//             method: "POST",
//             body: formData
//         })
//         console.log("sending pending...", issue.id)
//         const res = await httpCall.json()
//         if (res.exp) {
//             let accessToken_ = await refreshAccessToken()
//             if (accessToken_) {
//                 sendPendingIssue(issue)
//             } else {
//                 console.log("repeat sendPendingIssue")
//             }
//         } else if (res.success === false && res.message === 'sector not found') { //check the message
//             await markSent(issue.id)
//         } else if (res.success === true) {
//             await markSent(issue.id)
//             setDomains(prev =>
//                 prev.map(d => {
//                     if (d._id !== issue.domainId) return d
//                     return {
//                         ...d,
//                         sectors: d.sectors.map(s => {
//                             if (s._id !== issue.sectorId) return s;
//                             return {
//                                 ...s,
//                                 time: Date.now(),
//                                 data: [...(s.data.filter(np => np?.id !== issue.id) || []), res.data] /////////
//                             };
//                         }),
//                     };
//                 })
//             );
//         }
//     }
//     catch (err) {
//         console.log(err)
//     }
// };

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

export const emitMessage = async (message, publicKey) => {
    // console.log(message)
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
                const secureMessage = publicEncrypt({ key: publicKey }, Buffer.from(JSON.stringify(message)))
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
            action: "MESSAGE",
            id: id,
            domain_id: domainId,
            sector_id: sectorId,
            creator_id: user._id,
            createdAt: Date.now(),
            note: data.trim()
        }
        :
        {
            action: "MESSAGE",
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
            realm.create("Data", { id: new BSON.ObjectId(), domain_id: domainId, sector_id: sectorId, creator_id: "user", createdAt: midnightTimestamp(), dateInfo: "true" })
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