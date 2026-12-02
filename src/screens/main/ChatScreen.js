import React, { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Alert, Button, Text, View } from "react-native"
import InCallManager from 'react-native-incall-manager';
import RNFS from 'react-native-fs';
import { BSON } from "realm";
import { RealmProvider } from '@realm/react';
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { RTCPeerConnection, RTCIceCandidate, RTCSessionDescription, mediaDevices, MediaStream } from 'react-native-webrtc';
import { useQuery, useRealm } from "@realm/react";
import { createSound } from 'react-native-nitro-sound';
import { schemas } from "../../db/schema";
import { useAudio, useCallStore, useChatBoxSectorId, useLastMessageId, useSearchedNote, useServerTime, useToken } from "../../store/useStore"
import { emitMessage, getDomains } from "../../apis/chat.api"
import { refreshAccessToken, socket, socketEmit, url } from "../../apis/socket"
import { isSameDay } from "../../utils/isSameDay"
import { createChat } from "../../utils/createChat"
import { decrypt } from "../../utils/decrypt"
import { downloadEncFile } from "../../utils/downloadEncFile"
import { cameraAndAudioPermission } from "../../utils/permissions"

import AddContacts from "./chat/stackScreens/AddContacts"
import AddDomain from "./chat/stackScreens/AddDomain"
import AddSector from "./chat/stackScreens/AddSector"
import SectorDetail from "./chat/stackScreens/SectorDetail"
import ChatBox from "./chat/ChatBox"
import DomainsList from "./chat/stackScreens/DomainsList"
import DomainSectors from "./chat/stackScreens/DomainSectors"
import PeerCall from "./chat/PeerCall"
import ImagesCarousel from "./chat/stackScreens/ImagesCarousel"

const Stack = createNativeStackNavigator()

const configuration = {
    iceServers: [
        {
            urls: "stun:stun.relay.metered.ca:80",
        },
        {
            urls: "turn:global.relay.metered.ca:80",
            username: "166350ef742671af837a2b1a",
            credential: "tCYtuMq8RAudHHz5",
        },
        {
            urls: "turn:global.relay.metered.ca:80?transport=tcp",
            username: "166350ef742671af837a2b1a",
            credential: "tCYtuMq8RAudHHz5",
        },
        {
            urls: "turn:global.relay.metered.ca:443",
            username: "166350ef742671af837a2b1a",
            credential: "tCYtuMq8RAudHHz5",
        },
        {
            urls: "turns:global.relay.metered.ca:443?transport=tcp",
            username: "166350ef742671af837a2b1a",
            credential: "tCYtuMq8RAudHHz5",
        },
    ],
}

const midnightTimestamp = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
}

let delay = 125
let totalTimeout = 0
function Main({ navigation, route }) {
    const realm = useRealm()
    const chatBoxSectorId = useChatBoxSectorId((c) => c.chatBoxSectorId)
    const [dropVisible, setDropVisible] = useState(false)
    const [chatBoxVisible, setChatBoxVisible] = useState(false)

    const seedDatabase = async () => {
        const initialized = realm.objectForPrimaryKey("Domain", new BSON.ObjectId("cccccccccccccccccccccccc"));
        if (!initialized) {
            try {
                await getDomains(realm)
                realm.write(() => {
                    realm.create("Sector", { _id: new BSON.ObjectId("cccccccccccccccccccccccc"), domain_id: new BSON.ObjectId("cccccccccccccccccccccccc"), title: "bot", status: "private", });
                    realm.create("Domain", { _id: new BSON.ObjectId("cccccccccccccccccccccccc"), name: "DM", pinned: true });
                });
            } catch (err) {
                console.log(err)
            }
        }
    };

    useLayoutEffect(() => {
        if (route.params?.openChatBox === true) {
            setChatBoxVisible(true)
            navigation.getParent()?.setOptions({
                tabBarStyle: { display: 'none' },
            });
        }
    }, [navigation, route.params?.openChatBox]);

    useEffect(() => {
        seedDatabase()
    }, [])


    return (
        <View style={{ flex: 1 }}>
            {
                (chatBoxVisible && chatBoxSectorId) &&
                <ChatBox
                    navigation={navigation}
                    onClose={() => {
                        setChatBoxVisible(false)
                        useChatBoxSectorId.getState().setChatBoxSectorId("")
                        useSearchedNote.getState().setSelectedNoteId("");
                    }}
                />
            }
            <DomainSectors
                navigation={navigation}
                dropVisible={dropVisible}
                setDropVisible={setDropVisible}
                setChatBoxVisible={setChatBoxVisible}
            />
            <DomainsList navigation={navigation} setChatBoxVisible={setChatBoxVisible} />
        </View>
    )
}

function ChatScreenA({ navigation }) {
    const realm = useRealm()
    const sectorsInContacts = useQuery("Sector").filtered("domain_id == $0", new BSON.ObjectId("cccccccccccccccccccccccc"));
    const unSent = useQuery("Data").filtered("_id == $0", null)
    const pc = useRef(null);
    const { lastSectorMessageId, setLastSectorMessageId } = useLastMessageId()
    const { chatBoxSectorId } = useChatBoxSectorId()
    const { setServerTime } = useServerTime()
    const { privateKey, loadKey } = useToken();
    // pc.addEventListener('connectionstatechange', event => { });
    // pc.addEventListener('icecandidate', event => { });
    // pc.addEventListener('icecandidateerror', event => { });
    // pc.addEventListener('iceconnectionstatechange', event => { });
    // pc.addEventListener('icegatheringstatechange', event => { });
    // pc.addEventListener('negotiationneeded', event => { });
    // pc.addEventListener('signalingstatechange', event => { });
    // pc.addEventListener('track', event => { });
    const iceCandidatesQueue = useRef([]);

    const createPeerConnection = async () => {
        const roomId = useCallStore.getState().roomId
        const setRemoteStream = useCallStore.getState().setRemoteStream
        const newPc = new RTCPeerConnection(configuration);
        newPc.onicecandidate = (event) => {
            if (event.candidate) {
                socketEmit('ice-candidate', {
                    candidate: event.candidate, roomId
                });
            }
        };

        newPc.ontrack = event => {
            if (event.streams && event.streams[0]) {
                // setRemoteStream(event.streams[0]);
                const inboundStream = new MediaStream();
                event.streams[0]?.getTracks().forEach(track => inboundStream.addTrack(track));
                setRemoteStream(inboundStream);
            }
        };

        newPc.oniceconnectionstatechange = () => {
            console.log('🧊 ICE connection state:', newPc.iceConnectionState);
        };

        newPc.onconnectionstatechange = () => {
            console.log('📡 Connection state:', newPc.connectionState);
            if (newPc.connectionState === "disconnected") {
                hangUp(pc)
            }
        };

        newPc.onerror = () => {
            console.log("an error occured")
        };

        return newPc;
    };

    const proceedCall = async () => {
        const callArgs = useCallStore.getState().callArgs
        const roomId = useCallStore.getState().roomId
        const setLocalStream = useCallStore.getState().setLocalStream
        try {
            const stream = await mediaDevices.getUserMedia(callArgs);
            setLocalStream(stream);
            pc.current = await createPeerConnection();
            stream.getTracks().forEach(track => {
                pc.current.addTrack(track, stream);
            });
            const offer = await pc.current.createOffer();
            await pc.current.setLocalDescription(offer);
            socketEmit('offer', { sdp: pc.current.localDescription, roomId, callArgs });
        } catch (err) {
            console.log(err)
        }
    };

    const handleOffer = async (payload) => {
        try {
            const roomId = useCallStore.getState().roomId
            const setLocalStream = useCallStore.getState().setLocalStream
            pc.current = await createPeerConnection();
            console.log(payload)
            const stream = await mediaDevices.getUserMedia(payload.callArgs);
            setLocalStream(stream);
            stream.getTracks().forEach(track => {
                pc.current.addTrack(track, stream);
            });

            await pc.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));

            for (const candidate of iceCandidatesQueue.current) {
                try {
                    await pc.current.addIceCandidate(candidate);
                    console.log("✅ Queued ICE candidate added");
                } catch (err) {
                    console.error("Error adding queued ICE candidate:", err);
                }
            }
            iceCandidatesQueue.current = []; // Clear queue
            const answer = await pc.current.createAnswer();
            await pc.current.setLocalDescription(answer);
            socketEmit('answer', {
                sdp: pc.current.localDescription, roomId
            });
        } catch (err) {
            console.log('Error handling offer:', err);
        }
    };

    const handleAnswer = async (payload) => {
        try {
            await pc.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            for (const candidate of iceCandidatesQueue.current) {
                try {
                    await pc.current.addIceCandidate(candidate);
                    console.log("✅ Queued ICE candidate added");
                } catch (err) {
                    console.error("Error adding queued ICE candidate:", err);
                }
            }
            iceCandidatesQueue.current = []; // Clear queue
        } catch (err) {
            console.error('Error handling answer:', err);
        }
    };

    const hangUp = () => {
        useCallStore.getState().hangUp(pc)
    };

    const downloadFile = async (downloadUrl, name, dataId) => {
        try {
            let size;
            const path = `${RNFS.DocumentDirectoryPath}/${name}`;
            const download = RNFS.downloadFile({
                fromUrl: `${downloadUrl}/${name}`,
                toFile: path,
                progress: ({ contentLength, bytesWritten }) => {
                    const percent = (bytesWritten / contentLength) * 100;
                    size = contentLength
                    console.log(`Downloaded ${percent.toFixed(2)}%`);
                },
                progressDivider: 5,
            });
            const result = await download.promise;
            if (result.statusCode === 200) {
                realm.write(() => {
                    const message = realm.objectForPrimaryKey("Data", new BSON.ObjectId(dataId));
                    if (message) {
                        message.uri = `file://${path}`;
                        message.size = size
                    }
                });
            }
        } catch (err) {
            console.log(err)
        }
    };

    const chatConnection = async () => {
        console.log("socket connected")
        socket.emit("missed-messages", lastSectorMessageId)
        for (let i of unSent) {
            const sector = realm.objectForPrimaryKey('Sector', i.sector_id)
            const timeout = totalTimeout
            const publicKey = sector?.publicKey
            const message = { ...i }
            setTimeout(() => {
                emitMessage(message, publicKey)
            }, timeout);
            delay += 125;
            totalTimeout += delay
        }
    }

    useEffect(() => {
        loadKey();
        cameraAndAudioPermission()
    }, []);

    useEffect(() => {
        useAudio.getState().setSound(createSound())
        useAudio.getState().soundRef?.addPlayBackListener((e) => {
            const { currAudioId, setSliders, setSliderMax } = useAudio.getState();

            setSliderMax(currAudioId, e.duration);
            if (!useAudio.getState().isSeeking) {
                setSliders(currAudioId, e.currentPosition);
            }
        });

        useAudio.getState().soundRef?.addPlaybackEndListener(() => {
            const { currAudioId, setSliders, setCurrAudioId } = useAudio.getState();
            setSliders(currAudioId, 0);
            setCurrAudioId("");
        });

        return () => {
            useAudio.getState().soundRef?.removePlayBackListener();
            useAudio.getState().soundRef?.removePlaybackEndListener();
        };
    }, []);

    useEffect(() => {
        if (!socket) return
        if (!socket.connected) {
            socket.connect()
        }

        socket.on("connect", chatConnection);

        socket.on("time", async (time) => {
            setServerTime(time)
            const drift = Math.abs(Date.now() - time);
            if (drift > 5 * 60 * 1000) {
                Alert.alert("yout")
            }
            //                 {
            //   serverTime: 1783718854000,
            //   deviceTime: 1783718849000
            //}
            // const expectedOffset = serverTime - deviceTime;
            // const currentOffset = lastServerTime - Date.now();
            // const drift = Math.abs(expectedOffset - currentOffset);
            // if (drift > 5 * 60 * 1000) {
            //     // The device clock has likely been changed
            // }
        });

        socket.on("ack-message", ({ _id, id }) => {
            const msg = realm.objectForPrimaryKey("Data", new BSON.ObjectId(id))
            if (msg) {
                realm.write(() => {
                    msg._id = _id
                })
            }
        });

        socket.on("direct-message", async (message) => {
            const { streamKey, redisId, ...rest } = message
            const decryptedBuffer = await decrypt(rest.buf)
            const dataObj = await JSON.parse(decryptedBuffer)
            if (!sectorsInContacts.some(s => s._id === message.creator_id)) {
                createChat(message.creator_number, { ...dataObj, _id: message._id, sector_id: message.creator_id })
            } else {
                try {
                    realm.write(() => {
                        const sector = realm.objectForPrimaryKey("Sector", message.creator_id);
                        if (!isSameDay(sector.time)) {
                            realm.create("Data", { id: new BSON.ObjectId(), type: "date-info", domain_id: new BSON.ObjectId(dataObj.domain_id), sector_id: new BSON.ObjectId(dataObj.sector_id), creator_id: "user", createdAt: midnightTimestamp() })
                        }
                        realm.create("Data", { ...dataObj, _id: message._id, id: new BSON.ObjectId(dataObj.id), sector_id: new BSON.ObjectId(message.creator_id) })
                        if (sector) {
                            sector.time = message.time
                            sector.unread = sector.id.toHexString() === chatBoxSectorId ? 0 : sector.unread + 1
                            sector.lastMessageId = new BSON.ObjectId(dataObj.id)
                        }
                        const domain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId("cccccccccccccccccccccccc"));
                        if (domain) {
                            domain.time = Date.now()
                            domain.unread = sector.id.toHexString() === chatBoxSectorId ? domain.unread : sector.unread + 1
                        }
                    })
                } catch (err) {
                    const match = err.message.match(/existing primary key value '([^']+)'/);
                    const primaryKey = match ? match[1] : null;
                    console.log("primaryKey", primaryKey);
                }
            }
            socket.emit("ack-message", { streamKey, ids: [redisId] })
            if (dataObj.uri) {
                await downloadEncFile({
                    uploadId: dataObj.uploadId,
                    myPrivateKeyPem: privateKey,
                    destPath: `file://${RNFS.DocumentDirectoryPath}/${dataObj.name}`
                })
                realm.write(() => {
                    const message = realm.objectForPrimaryKey("Data", new BSON.ObjectId(dataObj.id));
                    if (message) {
                        message.uri = `file://${RNFS.DocumentDirectoryPath}/${dataObj.name}`;
                        // message.size = size
                    }
                });
            }
        });

        socket.on("sector-message", async (dataObj) => {
            realm.write(() => {
                const sector = realm.objectForPrimaryKey("Sector", new BSON.ObjectId(dataObj.sector_id));
                if (!isSameDay(sector.time)) {
                    realm.create("Data", { id: new BSON.ObjectId(), type: "date-info", domain_id: new BSON.ObjectId(dataObj.domain_id), sector_id: new BSON.ObjectId(dataObj.sector_id), creator_id: "user", createdAt: midnightTimestamp() })
                }
                realm.create("Data", { _id: data._id, ...dataObj })
                if (sector) {
                    sector.time = dataObj.time
                    sector.unread = sector.id === chatBoxSectorId ? 0 : sector.unread + 1
                    sector.lastMessageId = new BSON.ObjectId(dataObj.id)
                }
                const domain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId(dataObj.domain_id));
                if (domain) {
                    domain.time = Date.now()
                }
            })
            downloadFile(`${url}/chat/chat`, dataObj.name, dataObj.id)
            setLastSectorMessageId(dataObj._id)
        });

        socket.on("missed-direct-messages", async ({ messages }) => {
            if (!messages) return;

            for (const [streamKey, msgs] of Object.entries(messages)) {
                if (!msgs.length) continue;

                const allItems = [];
                for (const item of msgs) {
                    if (item.ACTION === "direct-message") {
                        let fileUri = null
                        const decryptedBuffer = await decrypt(item.buf);
                        if (!decryptedBuffer) {
                            continue
                        }
                        const dataObj = JSON.parse(decryptedBuffer)
                        if (dataObj.uri) {
                            // downloadFile(`${url}/chat/chat`, dataObj.name)
                            // downloadEncFile()
                        }
                        allItems.push({ item, dataObj });
                    } else {
                        allItems.push({ item, dataObj: null });
                    }
                }

                try {
                    realm.write(() => {
                        for (const { item, dataObj } of allItems) {
                            if (item.ACTION === "direct-message") {
                                if (!sectorsInContacts.some(s => s._id === item.creator_id)) {
                                    createChat(item.creator_number, {
                                        ...dataObj,
                                        _id: item._id,
                                        sector_id: item.creator_id
                                    });
                                } else {
                                    const sector = realm.objectForPrimaryKey("Sector", item.creator_id);
                                    if (!sector) return
                                    if (!isSameDay(sector.time)) {
                                        realm.create("Data", {
                                            id: new BSON.ObjectId(),
                                            type: "date-info",
                                            domain_id: new BSON.ObjectId("cccccccccccccccccccccccc"),
                                            sector_id: new BSON.ObjectId(item.creator_id),
                                            // sector_id: dataObj.sector_id,
                                            creator_id: new BSON.ObjectId(item.creator_id),
                                            createdAt: midnightTimestamp()
                                        });
                                    }
                                    realm.create("Data", {
                                        ...dataObj,
                                        _id: item._id,
                                        id: new BSON.ObjectId(dataObj.id),
                                        sector_id: new BSON.ObjectId(item.creator_id)
                                    });
                                    if (sector) {
                                        sector.time = item.time;
                                        sector.unread = sector.id === chatBoxSectorId ? 0 : sector.unread + 1
                                        sector.lastMessageId = dataObj.id;
                                    }
                                    const domain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId("cccccccccccccccccccccccc"));
                                    if (domain) {
                                        domain.time = Date.now();
                                    }
                                }
                            } else if (item.ACTION === "new-sector") {
                                const foundDomain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId(item.domain._id));
                                realm.create("Sector", new BSON.ObjectId(item.sector));
                                if (!foundDomain) {
                                    realm.create("Domain", new BSON.ObjectId(item.domain));
                                }
                            } else if (item.ACTION === "new-domain") {
                                realm.create("Sector", new BSON.ObjectId(item.sector));
                                realm.create("Domain", new BSON.ObjectId(item.domain));
                            }
                        }
                    });
                    const ids = msgs.map(item => item._redisId);
                    socket.emit("ack-message", { streamKey, ids });
                } catch (err) {
                    const match = err.message.match(/existing primary key value '([^']+)'/);
                    const primaryKey = match ? match[1] : null;
                    console.log("primaryKey", primaryKey);
                }
            }
        });

        socket.on("missed-sector-messages", async ({ messages }) => {
            if (!messages) return;
            for (const [streamKey, msgs] of Object.entries(messages)) {
                if (!msgs.length) continue;

                const allItems = [];
                for (const item of msgs) {
                    if (!item.ACTION) {
                        const dataObj = item
                        if (dataObj.uri) {
                            downloadFile(`${url}/chat/chat`, dataObj.name)
                        }
                        allItems.push({ item, dataObj });
                    } else {
                        allItems.push({ item, dataObj: null });
                    }
                }

                realm.write(() => {
                    for (const { item, dataObj } of allItems) {
                        if (!item.ACTION) {
                            if (!sectorsInContacts.some(s => s._id === item.creator_id)) {
                                createChat(item.data.creator_number, {
                                    ...dataObj,
                                    _id: item._id,
                                    sector_id: item.creator_id
                                });
                            } else {
                                const sector = realm.objectForPrimaryKey("Sector", new BSON.ObjectId(item.creator_id));
                                if (!sector) return
                                if (!isSameDay(sector.time)) {
                                    realm.create("Data", {
                                        id: new BSON.ObjectId(),
                                        type: "date-info",
                                        domain_id: new BSON.ObjectId("cccccccccccccccccccccccc"),
                                        sector_id: new BSON.ObjectId(dataObj.sector_id),
                                        creator_id: new BSON.ObjectId(item.creator_id),
                                        createdAt: midnightTimestamp()
                                    });
                                }
                                realm.create("Data", {
                                    ...dataObj,
                                    _id: item._id,
                                    id: new BSON.ObjectId(dataObj.id),
                                    sector_id: new BSON.ObjectId(dataObj.sector_id),
                                });
                                if (sector) {
                                    sector.time = item.time;
                                    sector.unread = sector.id === chatBoxSectorId ? 0 : sector.unread + 1
                                    sector.lastMessageId = dataObj.id;
                                }
                                const domain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId("cccccccccccccccccccccccc"));
                                if (domain) {
                                    domain.time = Date.now();
                                }
                            }
                        } else if (item.ACTION === "new-sector") {
                            const foundDomain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId(item.domain._id));
                            realm.create("Sector", {
                                ...item.sector,
                                _id: new BSON.ObjectId(item.sector._id),
                                creator_id: new BSON.ObjectId(item.sector.creator_id),
                                domain_id: new BSON.ObjectId(item.sector.domain_id),
                                members: item.sector.members.map(i => ({ ...i, _id: new BSON.ObjectId(i._id) }))
                            })
                            if (!foundDomain) {
                                realm.create("Domain", {
                                    ...item.domain,
                                    _id: new BSON.ObjectId(item.domain._id),
                                    creator_id: new BSON.ObjectId(item.domain.creator_id)
                                })
                            }
                        } else if (item.ACTION === "new-domain") {
                            realm.create("Sector", {
                                ...item.sector,
                                _id: new BSON.ObjectId(item.sector._id),
                                creator_id: new BSON.ObjectId(item.sector.creator_id),
                                domain_id: new BSON.ObjectId(item.sector.domain_id),
                                members: item.sector.members.map(i => ({ ...i, _id: new BSON.ObjectId(i._id) }))
                            })
                            realm.create("Domain", {
                                ...item.domain,
                                _id: new BSON.ObjectId(item.domain._id),
                                creator_id: new BSON.ObjectId(item.domain.creator_id)
                            })
                        }
                    }
                });
                const ids = msgs.map(item => item._redisId);
                socket.emit("ack-message", { streamKey, ids });
            }
        });

        socket.on("edit-domain-logo", ({ img, domainId }) => {
            const domain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId(domainId));
            if (domain) {
                domain.logo = img
            }
        });

        socket.on("join-call", (payload) => {
            InCallManager.start({ media: "audio", ringback: '_DEFAULT_' })
            useCallStore.getState().setCallArgs(payload.arg)
            navigation.navigate("peerCall")
        });

        socket.on("call-room", (roomId) => {
            useCallStore.getState().setRoomId(roomId)
        });

        socket.on("peer-joined", () => {
            InCallManager.stopRingback()
            proceedCall()
        });

        socket.on('ice-candidate', async (incoming) => {
            console.log("Receiving ICE candidate...");
            if (pc.current) {
                const candidate = new RTCIceCandidate(incoming.candidate);
                console.log(pc.current)
                if (pc.current.remoteDescription && pc.current.remoteDescription.type) {
                    try {
                        await pc.current.addIceCandidate(candidate);
                        console.log("✅ ICE candidate added immediately");
                    } catch (err) {
                        console.error('Error adding received ice candidate', err);
                    }
                } else {
                    console.log("🕒 Remote description not set. Queuing candidate.");
                    iceCandidatesQueue.current.push(candidate);
                }
            }
        });

        socket.on('offer', async (payload) => {
            console.log('📨 Offer received');
            await handleOffer(payload);
        });

        socket.on('answer', async (payload) => {
            console.log('Answer received');
            await handleAnswer(payload);
        });

        socket.on("call-ignored", () => {
            InCallManager.stopRingback()
            navigation.goBack()
        });

        socket.on("call-cancelled", () => {
            InCallManager.stopRingtone()
            InCallManager.stop()
            navigation.goBack()
        });

        socket.on("end-call", hangUp);

        socket.on("connect_error", async (err) => {
            if (err.message === "invalid or expired token") {
                await refreshAccessToken();
            }
            else {
                console.log("socket error", err);
            }
        });

        socket.on("disconnect", (reason) => {
            console.log('Socket disconnected:', reason);
        });

        return () => {
            if (socket) {
                socket.off("connect", chatConnection);
                socket.off("time");
                socket.off("ack-message");
                socket.off("direct-message");
                socket.off("sector-message");
                socket.off("missed-direct-messages");
                socket.off("missed-sector-messages");
                socket.off("edit-domain-logo");
                socket.off("join-call");
                socket.off("call-room");
                socket.off("peer-joined");
                socket.off("ice-candidate");
                socket.off("offer");
                socket.off("answer");
                socket.off("call-ignored");
                socket.off("call-cancelled");
                socket.off("end-call");
            }
        };

    }, []);

    return (
        <View style={{ flex: 1 }}>
            {/* <Button title="del" onPress={async () => {
                // socket.off("connect")
                await getDomains(realm);
            }
                // () => realm.write(() => {
                //     realm.deleteAll();
                // })
            } /> */}

            {/* <Button title="seed" onPress={() => {
                socket.connect()
                // const initialized = realm.objectForPrimaryKey("Domain", "cccccccccccccccccccccccc");
                // if (!initialized) {
                //     // await getDomains()
                //     realm.write(() => {
                //         // realm.create("Data", { id: new BSON.ObjectId(), type: "bot", domain_id: "cccccccccccccccccccccccc", sector_id: "bot", creator_id: "user", createdAt: Date.now() });
                //         realm.create("Sector", { _id: "bot", domain_id: "cccccccccccccccccccccccc", title: "bot", status: "private", time: Date.now() });
                //         realm.create("Domain", { _id: "cccccccccccccccccccccccc", name: "DM", pinned: true });
                //     });
                // }
            }} /> */}
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="main">
                    {(props) => (
                        <Main{...props} />
                    )}
                </Stack.Screen>
                <Stack.Screen name="sectorDetail" component={SectorDetail} options={{ animation: "fade" }} />
                <Stack.Screen name="addDomain" component={AddDomain} options={{ animation: "slide_from_left" }} />
                <Stack.Screen name="addSector" component={AddSector} options={{ animation: "slide_from_left" }} />
                <Stack.Screen name="addContacts" component={AddContacts} options={{ animation: "fade_from_bottom" }} />
                <Stack.Screen name="peerCall" component={PeerCall} options={{ animation: "none" }} />
                <Stack.Screen name="imagesCarousel" component={ImagesCarousel} options={{ animation: "none" }} />
            </Stack.Navigator>
        </View>
    )
}

export default function ChatScreen({ navigation }) {
    return (
        <RealmProvider schema={schemas}>
            <ChatScreenA navigation={navigation} />
        </RealmProvider>
    )
}