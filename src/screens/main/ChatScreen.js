import React, { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Alert, Modal, PermissionsAndroid, Platform, Text, View } from "react-native"
import AsyncStorage from '@react-native-async-storage/async-storage'
import InCallManager from 'react-native-incall-manager';
import RNFS from 'react-native-fs';
import * as Keychain from 'react-native-keychain';
import { RealmProvider } from '@realm/react';
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { RTCPeerConnection, RTCIceCandidate, RTCSessionDescription, mediaDevices, MediaStream } from 'react-native-webrtc';
import { useChatBoxSectorId, useDomain, useLastMessageId, useServerTime, useToken, useUser } from "../../store/useStore"
import { refreshAccessToken, emitMessage } from "../../apis/chat.api"
import { initSocket, socketEmit, url } from "../../apis/socket"
import { isSameDay } from "../../../utils/isSameDay"
import { createChat } from "../../../utils/createChat"
import { useQuery, useRealm } from "@realm/react";
import { privateDecrypt } from "react-native-quick-crypto";
import { schemas } from "../../db/schema";
import AddContacts from "./chat/stackScreens/AddContacts"
import AddDomain from "./chat/stackScreens/AddDomain"
import AddSector from "./chat/stackScreens/AddSector"
import SectorDetail from "./chat/stackScreens/SectorDetail"
import ChatBox from "./chat/ChatBox"
import DomainsList from "./chat/stackScreens/DomainsList"
import DomainSectors from "./chat/stackScreens/DomainSectors"
import PeerVideoCall from "./chat/PeerVideoCall"
import { BSON } from "realm";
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

const getIssuesVoted = async () => {
    const { setUser } = useUser.getState()
    try {
        let accessToken = useToken.getState().accessToken
        const httpCall = await fetch(`${url}/user/issues-voted`, {
            headers: {
                Authorization: "Bearer " + accessToken,
            }
        })
        const res = await httpCall.json()
        if (res.exp) {
            let accessToken_ = await refreshAccessToken()
            if (accessToken_) {
                getIssuesVoted()
            }
        } else if (res.success === true) {
            setUser(prev => ({
                ...prev,
                issues_voted: res.data
            }))
        }
    } catch (err) {

    }
}

let delay = 125
let totalTimeout = 0
const syncUnsentMessages = async (notSent) => {
    for (let i of notSent) {
        let timer;
        const timeout = totalTimeout
        timer = setTimeout(() => {
            emitMessage(i)
        }, timeout);
        delay += 125;
        totalTimeout += delay
    }
}

const addSectorDomain = async (sector, realm) => {
    const httpCall = await fetch(`${url}/domain/${sector._id}`, {
        headers: {
            Authorization: "Bearer " + accessToken,
        }
    })
    const res = await httpCall.json()
    if (res.success === true) {
        if (res.data.length >= 1) {
            realm.create(DomainSectors, res.data)
            showSnackBar(`You joined ${sector.title}`)
        } else {
            showSnackBar("can't join this sector")
        }
    }
}

function Main({ navigation, route, startCall }) {
    const realm = useRealm()
    const { setCurrDomainId } = useDomain()
    const { chatBoxSectorId, setChatBoxSectorId } = useChatBoxSectorId()
    const [dropVisible, setDropVisible] = useState(false)
    const [chatBoxVisible, setChatBoxVisible] = useState(false)
    const [focusTextInput, setFocusTextInput] = useState(false)
    const [currAudio, setCurrAudio] = useState(null)
    const [currAudioId, setCurrAudioId] = useState("")
    const [allSliders, setAllSliders] = useState({})

    const seedDatabase = async (realm) => {
        const initialized = realm.objectForPrimaryKey("Domain", "ccccccc");
        if (!initialized) {
            realm.write(() => {
                realm.create("Data", { id: new BSON.ObjectId(), domain_id: "ccccccc", sector_id: "ai", creator_id: "user", createdAt: Date.now() });
                realm.create("Sector", { _id: "ai", domain_id: "ccccccc", title: "AI", status: "private" });
                realm.create("Domain", { _id: "ccccccc", name: "Contacts", pinned: true });
            });
        }
    };

    useLayoutEffect(() => {
        if (route.params?.openChatBox === true) {
            setChatBoxVisible(true)
        }
    }, []);

    useEffect(() => {
        (async () => {
            try {
                const c = await AsyncStorage.getItem("currDomain");
                setCurrDomainId(c ?? "ccccccc");
            } catch (err) {
                console.log("error on Main", err);
            }
        })();
        seedDatabase(realm)
    }, [])

    return (
        <>
            <DomainSectors
                navigation={navigation}
                dropVisible={dropVisible}
                setDropVisible={setDropVisible}
                chatBoxVisible={chatBoxVisible}
                setChatBoxVisible={setChatBoxVisible}
                setFocusTextInput={setFocusTextInput}
            />
            <DomainsList navigation={navigation} />
            {
                (chatBoxVisible && chatBoxSectorId) &&
                <ChatBox navigation={navigation}
                    visible={chatBoxVisible}
                    focusTextInput={focusTextInput}
                    onClose={() => {
                        setChatBoxVisible(false)
                        setChatBoxSectorId("");
                        setFocusTextInput(false)
                    }}
                    startCall={startCall}
                    currAudio={currAudio}
                    setCurrAudio={setCurrAudio}
                    currAudioId={currAudioId}
                    setCurrAudioId={setCurrAudioId}
                    allSliders={allSliders}
                    setAllSliders={setAllSliders}
                />
            }
        </>
    )
}

function ChatScreenA({ navigation }) {
    const realm = useRealm()
    const domains = useQuery("Domain")
    const sectorsInContacts = useQuery("Sector").filtered("domain_id == $0", "ccccccc");
    const data = useQuery("Data").filtered("_id == $0", null)
    const { accessToken } = useToken()
    const { lastSectorMessageId, setLastSectorMessageId } = useLastMessageId()
    const { setFetchedSectorIds } = useDomain()
    const { chatBoxSectorId } = useChatBoxSectorId()
    const { setServerTime } = useServerTime()
    // const sectorsInContacts = useMemo(() => {
    //     return domain?.sectors.map(s => s._id) || [];
    // }, [domain]);
    // const sectorsRef = useRef(sectorsInContacts);

    // useEffect(() => {
    //     sectorsRef.current = [...new Set(sectorsInContacts)];
    // }, [sectorsInContacts]);
    const [privateKey, setPrivateKey] = useState("");
    const [localStream, setLocalStream] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);
    const [callModalVisible, setCallModalVisible] = useState(false)
    const pc = useRef(null);
    // pc.addEventListener('connectionstatechange', event => { });
    // pc.addEventListener('icecandidate', event => { });
    // pc.addEventListener('icecandidateerror', event => { });
    // pc.addEventListener('iceconnectionstatechange', event => { });
    // pc.addEventListener('icegatheringstatechange', event => { });
    // pc.addEventListener('negotiationneeded', event => { });
    // pc.addEventListener('signalingstatechange', event => { });
    // pc.addEventListener('track', event => { });
    const [didIOffer, setDidIoffer] = useState(false);
    const iceCandidatesQueue = useRef([]);
    let callArgs = useRef({})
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
                if (!cameraGranted || !audioGranted) {
                    Alert.alert('Permissions not granted', 'You need to enable camera and audio permissions to use this app');
                }
            } catch (err) {
                console.warn(err);
            }
        }
    };

    const loadKey = async () => {
        const credentials = await Keychain.getGenericPassword({
            service: "com.telli.keys",
        });

        if (credentials) {
            setPrivateKey(credentials.password);
        }
    };

    const switchSpeaker = () => {
        InCallManager.setSpeakerphoneOn(!true);
    };

    const switchCamera = () => {
        if (!localStream) return;
        try {
            const constraints = { facingMode: isFrontCam ? 'environment' : 'user' };
            localStream.getVideoTracks()[0].applyConstraints(constraints);;
            isFrontCam = !isFrontCam;
        } catch (err) {
            // Handle Error
        };
    };

    const toggleAudio = () => {
        if (!localStream) return;
        localStream.getAudioTracks().forEach(track => {
            track.enabled = !track.enabled;
        });
    };

    const toggleVideo = async () => {
        if (!localStream) return;
        localStream.getVideoTracks().forEach(track => {
            track.enabled = !track.enabled;
        });
    };

    const switchToVideo = async () => {
        try {
            const stream = await mediaDevices.getUserMedia({ video: true });
            setLocalStream(stream)
            const newVideoTrack = stream.getVideoTracks()[0];
            localStream.addTrack(newVideoTrack);
            pc.current.addTrack(newVideoTrack, localStream);
            const offer = await pc.current.createOffer();
            await pc.current.setLocalDescription(offer);
            socketEmit('offer', { sdp: pc.current.localDescription, arg: { video: true } });
        } catch (err) {
            console.warn("Failed to get camera:", err);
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
                hangUp()
            }
        };

        newPc.onerror = () => {
            console.log("an error occured")
        };

        return newPc;
    };

    const proceedCall = async () => {
        try {
            const stream = await mediaDevices.getUserMedia(callArgs.current);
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
        InCallManager.stop()
        socketEmit("end-call", "room1")
        setDidIoffer(false)
        setCallModalVisible(false)
        if (pc.current) {
            // pc.current.getSenders().forEach(sender => {
            //     sender.track?.stop();
            // });
            pc.current.close();
            pc.current = null;
        }
        if (localStream) {
            localStream.getTracks().forEach(track => track.stop());
            setLocalStream(null);
        }
        if (remoteStream) {
            remoteStream.getTracks().forEach(track => track.stop());
            setRemoteStream(null);
        }
    };

    const startCall = (arg) => {
        InCallManager.startRingback()
        callArgs.current = arg;
        socketEmit("create-room", { room: "room1", arg: arg })
        setCallModalVisible(true)
        setDidIoffer(true)
    };

    async function downloadFile(url, name) {
        const path = `${RNFS.DocumentDirectoryPath}/${name}`;
        const download = RNFS.downloadFile({
            fromUrl: url,
            toFile: path,
            progress: ({ contentLength, bytesWritten }) => {
                const percent = (bytesWritten / contentLength) * 100;
                console.log(`Downloaded ${percent.toFixed(2)}%`);
            },
            progressDivider: 5,
        });
        try {
            const result = await download.promise;
            if (result.statusCode === 200) {
                const data = realm.objectForPrimaryKey("Data", data._id)
                if (data) {
                    data.uri = `file://${path}`
                }
            } else {
                console.log(result)
                throw new Error(`Download failed with status ${result.statusCode}`);
            }
        } catch (err) {
            console.log(err)
        }
    }

    useEffect(() => {
        requestPermissions();
        loadKey();
        async function connect() {
            const socket = await initSocket();
            if (!socket) return
            if (!socket.connected) {
                socket.connect()
            }

            socket.on("connect", async (time) => {
                Alert.alert(time.toString())
                // setServerTime()
                console.log("socket connected")
                console.log("lastSectorMessageId:", lastSectorMessageId)
                socket.emit("missedMessages", lastSectorMessageId)
                syncUnsentMessages(data)
            });

            socket.on("ack-message", ({ _id, id }) => {
                const data = realm.objectForPrimaryKey("Data", id)
                if (data) {
                    realm.write(() => {
                        data._id = _id
                    })
                }
            });

            socket.on("direct-message", async (data) => {
                const { streamKey, redisId, ...rest } = data
                const decryptedBuffer = privateDecrypt({ key: privateKey }, rest.buf).toString()
                const dataObj = JSON.parse(decryptedBuffer)
                console.log(dataObj)
                if (dataObj.uri) {
                    downloadFile(`${url}/chat/${dataObj.name}`, data.name)
                }
                if (!sectorsInContacts.some(s => s._id === data.creator_id)) {
                    // if (domainId === "ccccccc" && !(sectorsRef.current).includes(data.creator_id)) {
                    createChat(data.creator_number, { ...dataObj, sector_id: data.creator_id })
                } else {
                    realm.write(() => {
                        const sector = realm.objectForPrimaryKey("Sector", dataObj.sector_id);
                        if (!isSameDay(sector.time)) {
                            realm.create("Data", { id: new BSON.ObjectId(), domain_id: dataObj.domainId, sector_id: chatBoxSectorId, creator_id: "user", createdAt: midnightTimestamp(), dateInfo: "true" })
                        }
                        realm.create("Data", { _id: data._id, ...dataObj, }) // time: Date.now()
                        if (sector) {
                            sector.time = rest.time
                            sector.unread = chatBoxSectorId === sector._id ? sector?.unread ?? 0 : (sector?.unread ?? 0) + 1
                        }
                        const domain = realm.objectForPrimaryKey("Domain", "ccccccc");
                        if (domain) {
                            domain.time = Date.now()
                        }
                    })
                }
                // setLastSectorMessageId(data._id)
                socket.emit("ackMessages", { streamKey, ids: [redisId] })
            });

            socket.on("sector-message", async (dataObj) => {
                if (dataObj.uri) {
                    downloadFile(`${url}/chat/${dataObj.name}`, data.name)
                }
                realm.write(() => {
                    const sector = realm.objectForPrimaryKey("Sector", dataObj.sector_id);
                    if (!isSameDay(sector.time)) {
                        realm.create("Data", { id: new BSON.ObjectId(), domain_id: dataObj.domainId, sector_id: chatBoxSectorId, creator_id: "user", createdAt: midnightTimestamp(), dateInfo: "true" })
                    }
                    realm.create("Data", { _id: data._id, ...dataObj, })
                    if (sector) {
                        sector.time = rest.time
                        sector.unread = chatBoxSectorId === sector._id ? sector?.unread ?? 0 : (sector?.unread ?? 0) + 1
                    }
                    const domain = realm.objectForPrimaryKey("Domain", dataObj.domain_id);
                    if (domain) {
                        domain.time = Date.now()
                    }
                })
                setLastSectorMessageId(dataObj._id)
            });

            socket.on("missedDirectMessages", ({ data }) => {
                Object.entries(data).forEach(([streamKey, msgs]) => {
                    if (!msgs.length) return;
                    realm.write(() => {
                        msgs.forEach(item => {
                            console.log(item)
                            const decryptedBuffer = privateDecrypt({ key: privateKey }, item.data.buf).toString()
                            const dataObj = JSON.parse(decryptedBuffer)
                            if (dataObj.hasOwnProperty("uri")) {
                                downloadFile(`${url}/chat/${data.name}`, data, "ccccccc")
                            }
                            if (!sectorsInContacts.some(s => s._id === item.data.creator_id)) {
                                createChat(item.data.creator_number, { ...dataObj, sector_id: item.data.creator_id })
                            } else {
                                realm.write(() => {
                                    if (!isSameDay(item.time)) {
                                        realm.create("Data", { id: new BSON.ObjectId(), domain_id: "ccccccc", sector_id: chatBoxSectorId, creator_id: "user", createdAt: midnightTimestamp(), dateInfo: "true" })
                                    }
                                    realm.create("Data", item);
                                    const sector = realm.objectForPrimaryKey("Sector", dataObj.sector_id);
                                    if (sector) {
                                        sector.time = Date.now();
                                        sector.unread = chatBoxSectorId === sector._id ? sector?.unread ?? 0 : (sector?.unread ?? 0) + 1
                                    }
                                    const domain = realm.objectForPrimaryKey("Domain", "ccccccc");
                                    if (domain) {
                                        domain.time = Date.now()
                                    }
                                })
                            }
                        });
                    });
                    const ids = msgs.map(item => item._redisId);
                    socket.emit("ackMessages", { streamKey, ids });
                });
            });

            socket.on("missedSectorMessages", ({ data }) => {
                Object.entries(data).forEach(([streamKey, msgs]) => {
                    if (!msgs.length) return;
                    realm.write(() => {
                        msgs.forEach(item => {
                            console.log(item)
                            const decryptedBuffer = privateDecrypt({ key: privateKey }, item.data.buf).toString()
                            const dataObj = JSON.parse(decryptedBuffer)
                            if (dataObj.hasOwnProperty("uri")) {
                                downloadFile(`${url}/chat/${data.name}`, data, "ccccccc")
                            }
                            if (!sectorsInContacts.some(s => s._id === item.data.creator_id)) {
                                createChat(item.data.creator_number, { ...dataObj, sector_id: item.data.creator_id })
                            } else {
                                realm.write(() => {
                                    if (!isSameDay(item.time)) {
                                        realm.create("Data", { id: new BSON.ObjectId(), domain_id: "ccccccc", sector_id: chatBoxSectorId, creator_id: "user", createdAt: midnightTimestamp(), dateInfo: "true" })
                                    }
                                    realm.create("Data", item);
                                    const sector = realm.objectForPrimaryKey("Sector", dataObj.sector_id);
                                    if (sector) {
                                        sector.time = Date.now();
                                        sector.unread = chatBoxSectorId === sector._id ? sector?.unread ?? 0 : (sector?.unread ?? 0) + 1
                                    }
                                    const domain = realm.objectForPrimaryKey("Domain", "ccccccc");
                                    if (domain) {
                                        domain.time = Date.now()
                                    }
                                })
                            }
                        });
                    });
                    const ids = msgs.map(item => item._redisId);
                    socket.emit("ackMessages", { streamKey, ids });
                });
            });

            socket.on("edit-domain-logo", ({ data, domainId }) => {
                const domain = realm.objectForPrimaryKey("Domain", domainId);
                if (domain) {
                    domain.logo = data
                }
            });

            socket.on("new-domain", ({ data }) => {
                realm.create("Domain", data)
            });

            socket.on("new-sector", ({ data }) => {
                const foundDomain = realm.objectForPrimaryKey("Domain", data.domain_id)
                if (foundDomain) {
                    realm.create("Sector", data)
                } else {
                    addSectorDomain(data, realm)
                }
            });

            socket.on("join-room", (payload) => {
                InCallManager.start({ media: "audio", ringback: '_DEFAULT_' })
                callArgs.current = payload.arg
                setCallModalVisible(true)
            });

            socket.on("peer-joined", () => {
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
                setCallModalVisible(false)
            });

            socket.on("call-cancelled", () => {
                InCallManager.stopRingtone()
                InCallManager.stop()
                setCallModalVisible(false)
            });

            socket.on("end-call", hangUp);

            socket.on("connect_error", (err) => {
                if (err.message === "invalid token") {
                    console.log("Token expired or missing");
                    (async () => {
                        await refreshAccessToken();
                    })();
                }
                else {
                    console.log("socket error", err);
                }
            });

            socket.on("disconnect", (reason) => {
                console.log('Socket disconnected:', reason);
                setFetchedSectorIds([])
            });
        }
        connect();
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <Modal
                visible={callModalVisible}
                animationType="fade"
                onRequestClose={() => setCallModalVisible(false)}
            >
                <PeerVideoCall
                    localStream={localStream}
                    remoteStream={remoteStream}
                    didIOffer={didIOffer}
                    pickCall={() => { InCallManager.stopRingtone(); InCallManager.stop(); socketEmit("join-room", "room1"); }}
                    ignoreCall={() => { InCallManager.stopRingtone(); InCallManager.stop(); socketEmit("ignore-call"); setCallModalVisible(false); }}
                    cancelCall={() => { InCallManager.stopRingback(); socketEmit("cancel-call"); setCallModalVisible(false); }}
                    hangUp={hangUp}
                    toggleAudio={toggleAudio}
                    toggleVideo={toggleVideo}
                    switchSpeaker={switchSpeaker}
                    switchCamera={switchCamera}
                    switchToVideo={switchToVideo}
                />
            </Modal>
            {/* <Text onPress={() => console.log(privateKey)}>{privateKey}</Text> */}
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
            </Stack.Navigator>
        </View>
    )
}

export default function ChatScreen() {
    return (
        <RealmProvider schema={schemas} deleteRealmIfMigrationNeeded={true}>
            <ChatScreenA />
        </RealmProvider>
    )
}





// const pending = await AsyncStorage.getItem("pending")
// const parsed = JSON.parse(pending)
// if (parsed !== null && parsed.state.pending.length >= 1) {
//     // await Promise.all(parsed.state.pending.map(i => sendPendingIssue(i))) //if order does not matter
//     for (const i of parsed.state.pending) {
//         await sendPendingIssue(i)
//     }
// }



// const getDomain = async () => {
//     const { domains, setCurrDomainId, setDomains } = useDomain.getState()
//     try {
//         const [[, c], [, p]] = await AsyncStorage.multiGet(['currDomain', 'pinned']);
//         const pinned = JSON.parse(p)
//         let accessToken = useToken.getState().accessToken
//         const httpCall = await fetch(`${url}/chat/domain`, {
//             headers: {
//                 Authorization: "Bearer " + accessToken,
//             }
//         })
//         const res = await httpCall.json()
//         if (res.exp) {
//             let accessToken_ = await refreshAccessToken()
//             if (accessToken_) {
//                 getDomain()
//             }
//         } else if (res.success === true) {
//             res.domain?.forEach(i => {
//                 if (pinned?.includes(i._id)) {
//                     i.pinned = true
//                 }
//             })
//             const existingUserContacts = domains.find(d => d._id === "ccccccc");
//             const updatedDomains = await res.domain.map(newDomain => {
//                 const existingDomain = domains.find(d => d._id === newDomain._id);
//                 if (!existingDomain) return newDomain
//                 const existingSectorMap = new Map(existingDomain.sectors.map(sector => [sector._id, sector]));
//                 const mergedSectors = newDomain.sectors.map(sector => {
//                     return existingSectorMap.get(sector._id) || sector;
//                 });

//                 return {
//                     ...existingDomain,
//                     sectors: mergedSectors,
//                     logo: newDomain.logo,
//                     Settings: newDomain.Settings,
//                     link: newDomain.link
//                 };
//             });
//             const mergedDomains = [...updatedDomains, existingUserContacts ? existingUserContacts : userContacts]
//             setDomains(mergedDomains);
//             const foundDomain = res.domain.find(i => i._id === c)
//             setCurrDomainId(foundDomain?._id ?? "ccccccc")
//             await AsyncStorage.setItem("cacheDomain", JSON.stringify(mergedDomains))
//         }
//     } catch (err) {
//         console.log(err)
//     }
// }