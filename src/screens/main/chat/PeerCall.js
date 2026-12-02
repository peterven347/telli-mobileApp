import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
// import { RTCView } from 'react-native-webrtc';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { url } from "../../../apis/socket"
import Realm from 'realm';
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import Mi from "react-native-vector-icons/MaterialIcons"
import Ion from "react-native-vector-icons/Ionicons"
import Ent from "react-native-vector-icons/Entypo"
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useCallStore, useChatBoxSectorId } from '../../../store/useStore';
const { width, height } = Dimensions.get("window")

function RingingView({ didIOffer, cancelCall, ignoreCall, pickCall, name, id }) {
    return (
        <View style={styles.ringingView}>
            <View style={styles.going}>
                <Text style={{ color: "#fff" }}>{didIOffer ? "outgoing" : "incoming"}</Text>
            </View>
            <View style={{ alignItems: "center" }}>
                <Image
                    source={{
                        uri: `${url}/chat/sector_img/${id}`,
                        headers: { Authorization: "Bearer " + "accessToken" }
                    }}
                    style={styles.image}
                />
                <Text style={{ color: "#fff" }}>{name}</Text>
            </View>
            <View style={styles.btns}>
                <View style={[styles.togBtn, { backgroundColor: "#f002" }]}>
                    <Mci name="phone-hangup" size={28} color="#f00" onPress={didIOffer ? cancelCall : ignoreCall} />
                </View>
                {!didIOffer && <View style={styles.pickBtn}>
                    <Mci name="phone" size={26} color="#0f0" style={{ transform: [{ scaleX: -1 }] }} onPress={pickCall} />
                </View>}
            </View>
        </View>
    )
}

function InCallView({ streams, setStreams, hangUp, toggleAudio, toggleVideo, switchSpeaker, switchCamera, switchToVideo }) {
    const [audio, setAudio] = useState(true)
    const [video, setVideo] = useState(streams[0]?.getVideoTracks()?.[0]?.enabled ?? false)
    const [speaker, setSpeaker] = useState(false)

    const translateX = useSharedValue(2);
    const translateY = useSharedValue(2);
    const startX = useSharedValue(0);
    const startY = useSharedValue(0);

    const MIN_X = 10;
    const MIN_Y = 10;
    const MAX_X = width - 170;
    const MAX_Y = height - 364;

    const panGesture = Gesture.Pan()
        .onBegin(() => {
            startX.value = translateX.value;
            startY.value = translateY.value;
        })
        .onUpdate((e) => {
            translateX.value = startX.value + e.translationX;
            translateY.value = startY.value + e.translationY;
        })
        .onEnd(() => {
            // const maxX = width - 170;
            // const maxY = height - 220;
            translateX.value = withSpring(
                // Math.min(Math.max(0, translateX.value), MAX_X)
                Math.min(Math.max(translateX.value, MIN_X), MAX_X)
            );
            translateY.value = withSpring(
                Math.min(Math.max(translateY.value, MIN_Y), MAX_Y)
                // Math.min(Math.max(0, translateY.value), MAX_Y)
            );
        });

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
        ],
    }));

    return (
        <View style={{ flex: 1 }}>
            {
                streams[0]?.getVideoTracks()?.[0] ?
                    <View style={{ flex: 1 }}>
                        <GestureDetector gesture={panGesture}>
                            <Animated.View style={[styles.localStreamBox, animatedStyle]}>
                                <View style={styles.localStreamBoxIcons}>
                                    <Mi name="fullscreen" size={30} color="#7776" onPress={() => { setStreams([streams[1], streams[0]]) }} />
                                </View>
                                {/* <RTCView
                                    streamURL={streams[0]?.toURL()}
                                    style={{ width: "100%", height: "100%" }}
                                    objectFit="cover"
                                /> */}
                            </Animated.View>
                        </GestureDetector>
                        {/* <RTCView
                            streamURL={streams[1]?.toURL()}
                            style={{ width: "100%", height: "100%" }}
                            objectFit="cover"
                        /> */}
                    </View>
                    : //audio only
                    <View style={styles.audioCall}>
                        <Image
                            source={{
                                uri: `${url}/api/user/img-file/domainImg/1756169590246-try-1001724403.jpg`,
                                headers: { Authorization: "Bearer " + "accessToken" }
                            }}
                            style={styles.image}
                        />
                        <Text style={{ color: "#fff" }}>Peter</Text>
                    </View>
            }
            <View style={styles.btnsView}>
                {
                    streams[0]?.getVideoTracks()?.[0] && <TouchableOpacity style={[styles.togBtn, { backgroundColor: "#ccc5" }]} onPress={switchCamera}>
                        <Mi name="cameraswitch" size={26} color="#fff" />
                    </TouchableOpacity>
                }
                <View style={[styles.togBtn, { backgroundColor: speaker ? "#ccc5" : "#fff" }]}>
                    <Mci name="volume-high" size={26} color={speaker ? "#fff" : "#00f"} onPress={() => { setSpeaker(prev => !prev); switchSpeaker() }} />
                </View>
                {
                    !streams[0]?.getVideoTracks()?.[0] && <View style={[styles.togBtn, { backgroundColor: "#ccc5" }]}>
                        <Ent name="video-camera" size={26} color="#66b" onPress={switchToVideo} />
                    </View>
                }
                {
                    streams[0]?.getVideoTracks()?.[0] && <View style={[styles.togBtn, { backgroundColor: video ? "#ccc5" : "#fff" }]}>
                        <Ion name={video ? "videocam" : "videocam-off"} size={26} color={video ? "#fff" : "#66b"} onPress={() => { setVideo(prev => !prev); toggleVideo() }} />
                    </View>
                }
                <View style={[styles.togBtn, { backgroundColor: audio ? "#ccc5" : "#fff" }]}>
                    <Ion name={audio ? "mic" : "mic-off"} size={26} color={audio ? "#fff" : "#66b"} onPress={() => { setAudio(prev => !prev); toggleAudio() }} />
                </View>
                <View style={[styles.togBtn, { backgroundColor: "#f00" }]}>
                    {/* <Mci name="phone-hangup" size={26} color="#fff" onPress={hangUp} /> */}
                </View>
            </View>
        </View>
    )
}

export default function PeerCall({route}) {
    const name = route.params?.name
    const id = route.params?.id
    
    const {
        setRoomId,
        setCallArgs,
        localStream,
        remoteStream,
        didIOffer,
        pickCall,
        cancelCall,
        ignoreCall,
        hangUp,
        toggleAudio,
        toggleVideo,
        switchSpeaker,
        switchCamera,
        switchToVideo
    } = useCallStore()

    useEffect(() => {
        const loadRoomId = async () => {
            const callData = await AsyncStorage.getItem("pendingCallData");
            if (!callData) return
            const parsedCallData = JSON.parse(callData)
            setRoomId(parsedCallData.roomId);
            setCallArgs(parsedCallData.arg)
            await AsyncStorage.removeItem("pendingCallData");
        };
        loadRoomId();
    }, [setRoomId]);

    const [streams, setStreams] = useState([null, null]);
    useEffect(() => {
        setStreams([localStream, remoteStream]);
    }, [localStream, remoteStream]);

    // const streams = useMemo(() => [localStream, remoteStream], [localStream, remoteStream]);

    return (
        <View style={{ flex: 1 }}>
            {
                remoteStream ?
                    <InCallView
                        streams={streams}
                        setStreams={setStreams}
                        hangUp={hangUp}
                        toggleAudio={toggleAudio}
                        toggleVideo={toggleVideo}
                        switchSpeaker={switchSpeaker}
                        switchCamera={switchCamera}
                        switchToVideo={switchToVideo}
                    />
                    :
                    <RingingView
                        didIOffer={didIOffer}
                        cancelCall={cancelCall}
                        ignoreCall={ignoreCall}
                        pickCall={pickCall}
                        name={name}
                        id={id}
                    />
            }
        </View>
    )
}

const styles = StyleSheet.create({
    audioCall: {
        paddingBottom: 120,
        width: width,
        height: height,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#061432ff"
    },
    btns: {
        flexDirection: "row",
        columnGap: 160,
        alignItems: "center",
    },
    btnsView: {
        flexDirection: "row",
        justifyContent: "space-around",
        columnGap: 20,
        position: "absolute",
        zIndex: 1,
        bottom: 26,
        alignSelf: "center",
        backgroundColor: "#ddd3",
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 14
    },
    image: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: "#ccc",
    },
    going: {
        flexDirection: "row",
        columnGap: 8,
        alignItems: "center",
    },
    localStreamBox: {
        position: "absolute",
        width: 170,
        height: 220,
        overflow: "hidden",
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1
    },
    localStreamBoxIcons: {
        width: "100%",
        zIndex: 2,
        paddingStart: 4,
        flexDirection: "row-reverse",
        position: "absolute",
        top: 0,
        alignItems: "center",
        justifyContent: "space-between",
    },
    pickBtn: {
        backgroundColor: "rgba(205, 236, 205, 1)",
        borderRadius: 40,
        width: 80,
        height: 80,
        alignItems: "center",
        justifyContent: "center"
    },
    ringingView: {
        flex: 1,
        backgroundColor: "#061432ff",
        alignItems: "center",
        paddingTop: 50,
        paddingBottom: 70,
        justifyContent: "space-between"
    },
    togBtn: {
        borderRadius: 25,
        width: 50,
        height: 50,
        alignItems: "center",
        justifyContent: "center"
    },
})