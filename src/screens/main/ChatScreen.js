import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Alert, Button, Modal, PermissionsAndroid, Platform, Text, View } from "react-native"
import * as Keychain from 'react-native-keychain';
import InCallManager from 'react-native-incall-manager';
import RNFS from 'react-native-fs';
import { BSON } from "realm";
import { RealmProvider } from '@realm/react';
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { RTCPeerConnection, RTCIceCandidate, RTCSessionDescription, mediaDevices, MediaStream } from 'react-native-webrtc';
import { useQuery, useRealm } from "@realm/react";
import { createDecipheriv, privateDecrypt } from "react-native-quick-crypto";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { createSound } from 'react-native-nitro-sound';
import { schemas } from "../../db/schema";
import { useAudio, useCallStore } from "../../store/useStore";
import { useChatBoxSectorId, useLastMessageId, useSearchedNote, useServerTime, useToken } from "../../store/useStore"
import { emitMessage, } from "../../apis/chat.api"
import { refreshAccessToken, socket, socketEmit, url } from "../../apis/socket"
import { isSameDay } from "../../utils/isSameDay"
import { createChat } from "../../utils/createChat"
import { decrypt } from "../../utils/decrypt"
import { downloadEncFile } from "../../utils/downloadEncFile"
import showSnackBar from "../../utils/snackBar";

import AddContacts from "./chat/stackScreens/AddContacts"
import AddDomain from "./chat/stackScreens/AddDomain"
import AddSector from "./chat/stackScreens/AddSector"
import SectorDetail from "./chat/stackScreens/SectorDetail"
import ChatBox from "./chat/ChatBox"
import DomainsList from "./chat/stackScreens/DomainsList"
import DomainSectors from "./chat/stackScreens/DomainSectors"
import PeerCall from "./chat/PeerCall"
import ChatBoxImagesModal from "./chat/stackScreens/ChatBoxImagesModal"


import { navigationRef } from "../../../navigationRef";

import { getApp } from '@react-native-firebase/app';
import { getMessaging, getToken } from '@react-native-firebase/messaging';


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

const getDomains = async () => {
    try {
        let accessToken = useToken.getState().accessToken
        const httpCall = await fetch(`${url}/chat/domain`, {
            headers: {
                Authorization: "Bearer " + accessToken,
            }
        })
        const res = await httpCall.json()
        if (res.exp) {
            let accessToken_ = await refreshAccessToken()
            if (accessToken_) {
                getDomains()
            }
        } else if (res.success === true) {
            console.log(res)
        }
    } catch (err) {
        console.log(err)
    }
}

let delay = 125
let totalTimeout = 0
function Main({ navigation, route, startCall }) {
    const realm = useRealm()
    const chatBoxSectorId = useChatBoxSectorId((c) => c.chatBoxSectorId)
    const [dropVisible, setDropVisible] = useState(false)
    const [chatBoxVisible, setChatBoxVisible] = useState(false)
    const [currAudio, setCurrAudio] = useState(null)
    const [currAudioId, setCurrAudioId] = useState("")
    const [allSliders, setAllSliders] = useState({})

    const seedDatabase = async () => {
        const initialized = realm.objectForPrimaryKey("Domain", "ccccccc");
        if (!initialized) {
            await getDomains()
            realm.write(() => {
                // realm.create("Data", { id: new BSON.ObjectId(), type: "bot", domain_id: "ccccccc", sector_id: "bot", creator_id: "user", createdAt: Date.now() });
                realm.create("Sector", { _id: "bot", domain_id: "ccccccc", title: "bot", status: "private", });
                realm.create("Domain", { _id: "ccccccc", name: "DM", pinned: true });
            });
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

    useEffect(() => {
        console.log("chatscreen render")
    }, [])


    return (
        <KeyboardProvider>
            {
                (chatBoxVisible && chatBoxSectorId) &&
                <ChatBox
                    navigation={navigation}
                    startCall={startCall}
                    onClose={() => {
                        setChatBoxVisible(false)
                        useChatBoxSectorId.getState().setChatBoxSectorId("")
                        useSearchedNote.getState().setSelectedNoteId("");
                    }}
                />
            }
            <DomainSectors
                // {!chatBoxSectorId && <DomainSectors
                navigation={navigation}
                dropVisible={dropVisible}
                setDropVisible={setDropVisible}
                chatBoxVisible={chatBoxVisible}
                setChatBoxVisible={setChatBoxVisible}
            />
            <DomainsList navigation={navigation} setChatBoxVisible={setChatBoxVisible} />
        </KeyboardProvider>
    )
}

function ChatScreenA() {
    const realm = useRealm()
    const sectorsInContacts = useQuery("Sector").filtered("domain_id == $0", "ccccccc");
    const unSent = useQuery("Data").filtered("_id == $0", null)
    const { lastSectorMessageId, setLastSectorMessageId } = useLastMessageId()
    const { chatBoxSectorId } = useChatBoxSectorId()
    const { setServerTime } = useServerTime()
    const [localStream, setLocalStream] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);
    const pc = useRef(null);
    const { privateKey, loadKey } = useToken();
    // pc.addEventListener('connectionstatechange', event => { });
    // pc.addEventListener('icecandidate', event => { });
    // pc.addEventListener('icecandidateerror', event => { });
    // pc.addEventListener('iceconnectionstatechange', event => { });
    // pc.addEventListener('icegatheringstatechange', event => { });
    // pc.addEventListener('negotiationneeded', event => { });
    // pc.addEventListener('signalingstatechange', event => { });
    // pc.addEventListener('track', event => { });
    const didIOffer = useRef(false);
    const iceCandidatesQueue = useRef([]);
    let isFrontCam = true;

    const requestPermissions = async () => {
        if (Platform.OS === 'android') {
            try {
                const granted = await PermissionsAndroid.requestMultiple([
                    PermissionsAndroid.PERMISSIONS.CAMERA,
                    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                    PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
                ]);
                const cameraGranted = granted['android.permission.CAMERA'] === PermissionsAndroid.RESULTS.GRANTED;
                const audioGranted = granted['android.permission.RECORD_AUDIO'] === PermissionsAndroid.RESULTS.GRANTED;
            } catch (err) {
                console.warn(err);
            }
        }
    };

    const createPeerConnection = async () => {
        const newPc = new RTCPeerConnection(configuration);
        newPc.onicecandidate = (event) => {
            if (event.candidate) {
                socketEmit('ice-candidate', {
                    candidate: event.candidate,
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

        console.log(callArgs)
        try {
            const stream = await mediaDevices.getUserMedia(callArgs);
            setLocalStream(stream);
            pc.current = await createPeerConnection();
            stream.getTracks().forEach(track => {
                pc.current.addTrack(track, stream);
            });
            const offer = await pc.current.createOffer();
            await pc.current.setLocalDescription(offer);
            socketEmit('offer', { sdp: pc.current.localDescription });
        } catch (err) {
            console.log(err)
        }
    };

    const handleOffer = async (payload) => {
        try {
            pc.current = await createPeerConnection();
            const stream = await mediaDevices.getUserMedia(payload.arg ?? callArgs.current);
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
                sdp: pc.current.localDescription,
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

    const startCall = (arg) => {
        InCallManager.startRingback()
        useCallStore.getState().setCallArgs(arg)
        socketEmit("create-call", { sectorId: chatBoxSectorId, arg })
        useCallStore.getState().setDidIOffer(true)
        navigationRef.navigate("peerCall")
    };

    async function downloadFile(downloadUrl, name, dataId) {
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


    useEffect(() => {
        loadKey();
        requestPermissions();
    }, []);

    useEffect(() => {
        useAudio.getState().setSound(createSound())
        useAudio.getState().soundRef?.addPlayBackListener((e) => {
            const { currAudioId, isSeeking, setSliders, setSliderMax } = useAudio.getState();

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

        socket.on("connect", async () => {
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
        });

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
        })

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
            const dataObj = JSON.parse(decryptedBuffer)
            if (!sectorsInContacts.some(s => s._id === message.creator_id)) {
                createChat(message.creator_number, { ...dataObj, _id: message._id, sector_id: message.creator_id })
            } else {
                try {
                    realm.write(() => {
                        const sector = realm.objectForPrimaryKey("Sector", message.creator_id);
                        if (!isSameDay(sector.time)) {
                            realm.create("Data", { id: new BSON.ObjectId(), type: "date-info", domain_id: dataObj.domain_id, sector_id: dataObj.sector_id, creator_id: "user", createdAt: midnightTimestamp() })
                        }
                        realm.create("Data", { ...dataObj, _id: message._id, id: new BSON.ObjectId(dataObj.id), sector_id: message.creator_id })
                        if (sector) {
                            sector.time = message.time
                            sector.unread = sector.id === chatBoxSectorId ? 0 : sector.unread + 1
                        }
                        const domain = realm.objectForPrimaryKey("Domain", "ccccccc");
                        if (domain) {
                            domain.time = Date.now()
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
                const sector = realm.objectForPrimaryKey("Sector", dataObj.sector_id);
                if (!isSameDay(sector.time)) {
                    realm.create("Data", { id: new BSON.ObjectId(), type: "date-info", domain_id: dataObj.domain_id, sector_id: dataObj.sector_id, creator_id: "user", createdAt: midnightTimestamp(), dateInfo: "true" })
                }
                realm.create("Data", { _id: data._id, ...dataObj })
                if (sector) {
                    sector.time = dataObj.time
                    sector.unread = sector.id === chatBoxSectorId ? 0 : sector.unread + 1
                }
                const domain = realm.objectForPrimaryKey("Domain", dataObj.domain_id);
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
                                            domain_id: "ccccccc",
                                            sector_id: item.creator_id,
                                            // sector_id: dataObj.sector_id,
                                            creator_id: item.creator_id,
                                            createdAt: midnightTimestamp()
                                        });
                                    }
                                    realm.create("Data", {
                                        ...dataObj,
                                        _id: item._id,
                                        id: new BSON.ObjectId(dataObj.id),
                                        sector_id: item.creator_id
                                    });
                                    if (sector) {
                                        sector.time = item.time;
                                        sector.unread = sector.id === chatBoxSectorId ? 0 : sector.unread + 1
                                        sector.lastViewedMessageId = dataObj.id;
                                    }
                                    const domain = realm.objectForPrimaryKey("Domain", "ccccccc");
                                    if (domain) {
                                        domain.time = Date.now();
                                    }
                                }
                            } else if (item.ACTION === "new-sector") {
                                const foundDomain = realm.objectForPrimaryKey("Domain", item.domain._id);
                                realm.create("Sector", item.sector);
                                if (!foundDomain) {
                                    realm.create("Domain", item.domain);
                                }
                            } else if (item.ACTION === "new-domain") {
                                realm.create("Sector", item.sector);
                                realm.create("Domain", item.domain);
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
                                const sector = realm.objectForPrimaryKey("Sector", item.creator_id);
                                if (!sector) return
                                if (!isSameDay(sector.time)) {
                                    realm.create("Data", {
                                        id: new BSON.ObjectId(),
                                        type: "date-info",
                                        domain_id: "ccccccc",
                                        // sector_id: item.creator_id,
                                        sector_id: dataObj.sector_id,
                                        creator_id: item.creator_id,
                                        createdAt: midnightTimestamp()
                                    });
                                }
                                realm.create("Data", {
                                    ...dataObj,
                                    _id: item._id,
                                    id: new BSON.ObjectId(dataObj.id),
                                    sector_id: dataObj.sector_id,
                                });
                                if (sector) {
                                    sector.time = item.time;
                                    sector.unread = sector.id === chatBoxSectorId ? 0 : sector.unread + 1
                                    sector.lastViewedMessageId = dataObj.id;
                                }
                                const domain = realm.objectForPrimaryKey("Domain", "ccccccc");
                                if (domain) {
                                    domain.time = Date.now();
                                }
                            }
                        } else if (item.ACTION === "new-sector") {
                            const foundDomain = realm.objectForPrimaryKey("Domain", item.domain._id);
                            realm.create("Sector", item.sector);
                            if (!foundDomain) {
                                realm.create("Domain", item.domain);
                            }
                        } else if (item.ACTION === "new-domain") {
                            realm.create("Sector", item.sector);
                            realm.create("Domain", item.domain);
                        }
                    }
                });
                const ids = msgs.map(item => item._redisId);
                socket.emit("ack-message", { streamKey, ids });
            }
        });

        socket.on("edit-domain-logo", ({ img, domainId }) => {
            const domain = realm.objectForPrimaryKey("Domain", domainId);
            if (domain) {
                domain.logo = img
            }
        });

        socket.on("new-domain", ({ streamKey, redisId, domain, sector }) => {
            realm.write(() => {
                realm.create("Sector", sector)
                realm.create("Domain", domain)
            })
            socket.emit("ack-message", { streamKey, ids: [redisId] })
        });

        socket.on("new-sector", ({ streamKey, redisId, domain, sector }) => {
            const foundDomain = realm.objectForPrimaryKey("Domain", domain._id)
            realm.write(() => {
                realm.create("Sector", sector)
                if (!foundDomain) {
                    realm.create("Domain", domain)
                }
            })
            socket.emit("ack-message", { streamKey, ids: [redisId] })
        });

        socket.on("join-call", (payload) => {
            InCallManager.start({ media: "audio", ringback: '_DEFAULT_' })
            useCallStore.getState().setCallArgs(payload.arg)
            navigationRef.navigate("peerCall")
        });

        socket.on("peer-joined", () => {
            console.log("peer")
            InCallManager.stopRingback()
            proceedCall()
        });

        socket.on('ice-candidate', async (incoming) => {
            console.log("Receiving ICE candidate...");
            if (pc.current) {
                const candidate = new RTCIceCandidate(incoming.candidate);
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
            navigationRef.goBack() //setCallModalVisible(false)
        });

        socket.on("call-cancelled", () => {
            InCallManager.stopRingtone()
            InCallManager.stop()
            navigationRef.goBack() //setCallModalVisible(false)
        });

        socket.on("end-call", hangUp);

        socket.on("connect_error", async (err) => {
            if (err.message === "invalid or expired token") {
                console.log("Token expired or missing");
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
                socket.off("connect");
            }
        };

    }, []);


    const [tokenText, setTokenText] = useState('Loading token...');
    const messaging = useMemo(
        () => getMessaging(getApp()), []
    );
    useEffect(() => {
        // 2. Define an async function inside useEffect to fetch the token
        const fetchFcmToken = async () => {
            try {
                const token = await getToken(messaging);
                setTokenText(token); // 3. Update the state with the actual text
            } catch (error) {
                console.error("Failed to get token:", error);
                setTokenText('Failed to load token');
            }
        };

        fetchFcmToken();
    }, [])
    return (
        <View style={{ flex: 1 }}>
            {/* <Button title="del" onPress={
                // socket.off("connect")
                // socket.disconnect()
                () => realm.write(() => {
                    realm.deleteAll();
                })
            } /> */}

            {/* <Button title="seed" onPress={() => {
                socket.connect()
                // const initialized = realm.objectForPrimaryKey("Domain", "ccccccc");
                // if (!initialized) {
                //     // await getDomains()
                //     realm.write(() => {
                //         // realm.create("Data", { id: new BSON.ObjectId(), type: "bot", domain_id: "ccccccc", sector_id: "bot", creator_id: "user", createdAt: Date.now() });
                //         realm.create("Sector", { _id: "bot", domain_id: "ccccccc", title: "bot", status: "private", time: Date.now() });
                //         realm.create("Domain", { _id: "ccccccc", name: "DM", pinned: true });
                //     });
                // }
            }} /> */}
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="main">
                    {(props) => (
                        <Main{...props} startCall={startCall} />
                    )}
                </Stack.Screen>
                <Stack.Screen name="sectorDetail" component={SectorDetail} options={{ animation: "fade" }} />
                <Stack.Screen name="addDomain" component={AddDomain} options={{ animation: "slide_from_left" }} />
                <Stack.Screen name="addSector" component={AddSector} options={{ animation: "slide_from_left" }} />
                <Stack.Screen name="addContacts" component={AddContacts} options={{ animation: "fade_from_bottom" }} />
                <Stack.Screen name="peerCall" component={PeerCall} options={{ animation: "none" }} />
                <Stack.Screen name="imagesCarousel" component={ChatBoxImagesModal} options={{ animation: "none" }} />
            </Stack.Navigator>
        </View>
    )
}

export default function ChatScreen() {
    return (
        <RealmProvider schema={schemas}>
            <ChatScreenA />
        </RealmProvider>
    )
}