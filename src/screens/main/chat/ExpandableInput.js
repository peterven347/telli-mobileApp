import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Button, FlatList, Image, Keyboard, Linking, Modal, Platform, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { keepLocalCopy, pick, types } from '@react-native-documents/picker'
import { viewDocument } from "@react-native-documents/viewer"
import FileViewer from "react-native-file-viewer";
import Geolocation from '@react-native-community/geolocation';
import RNFS from "react-native-fs"
import Mci from "react-native-vector-icons/MaterialCommunityIcons";
import Mi from "react-native-vector-icons/MaterialIcons"
import Ion from "react-native-vector-icons/Ionicons"
import Sound from 'react-native-nitro-sound';

import { deleteLocalFiles } from "../../../utils/deleteLocalFiles"
import { locationPermission } from "../../../utils/permissions"
import { navigationRef } from "../../../../navigationRef";
import showSnackBar from "../../../utils/snackBar";

const isVideoUri = (uri = '') => {
    return /\.(mp4|mkv|mov|m4v|webm)$/i.test(uri)
}

const openFileWithPath = async (fileUri) => {
    try {
        const path = Platform.OS === 'android' ? decodeURIComponent(fileUri.replace('file://', '')) : fileUri;
        const exists = await RNFS.exists(path);
        if (!exists) {
            showSnackBar('File does not exist');
            return;
        }
        await FileViewer.open(decodeURIComponent(fileUri), {
            showOpenWithDialog: true,
            displayName: path.split('/').pop(),
        });
    } catch (err) {
        showSnackBar("can't open this file")
    }
};

const openFile = (fileUri, sUri) => {
    viewDocument({ uri: sUri }).catch((err) => {
        openFileWithPath(fileUri)
    })
};

const openLocationSettings = () => {
    if (Platform === "ios") {
        Linking.openSettings()
    } else {
        Linking.sendIntent("android.settings.LOCATION_SOURCE_SETTINGS")
    }
};


function FileThumbnail({ item, icon, bgColor, deleteFile }) {
    return (
        <Pressable
            style={[styles.thumbContainer, { backgroundColor: bgColor }]}
            onPress={() => openFile(item.uri, item.sourceUri)}>
            <Mci name={icon} size={40} color="#fff" />
            <Text style={styles.fileName} numberOfLines={1}>
                {item.name}
            </Text>
            <RemoveButton deleteFile={deleteFile} />
        </Pressable>
    );
};

function RemoveButton({ deleteFile }) {
    return (
        <Mci name="window-close" size={24} color="#444" style={styles.rmFile}
            onPress={deleteFile}
        />
    )
};

function RenderThumbNail({ item, index, deleteFile, handleNavigation }) {
    if (item.type.startsWith("image/") || item.type.startsWith("video/"))
        return (
            <Pressable
                style={styles.thumbContainer}
                onPress={handleNavigation}
            >
                <Image source={{ uri: item.localUri || item.uri }} style={{ width: "100%", height: "100%", borderRadius: 8 }} />
                {isVideoUri(item.localUri || item.uri) && <Mi name="play-arrow" color="#fff" size={32} style={styles.playBtn} />}
                <RemoveButton deleteFile={deleteFile} />
            </Pressable>
        )
    if (item.type.startsWith("audio/")) {
        return <FileThumbnail item={item} icon="music" bgColor="#6C63FF" deleteFile={deleteFile} />;
    } else if (item.type === "application/pdf") {
        return <FileThumbnail item={item} icon="file-pdf-box" bgColor="#d32f2f" deleteFile={deleteFile} />;
    } else if (item.type === "application/vnd.ms-excel" || item.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
        return <FileThumbnail item={item} icon="file-excel-box" bgColor="#1D6F42" deleteFile={deleteFile} />;
    } else if (item.type === "application/msword" || item.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        return <FileThumbnail item={item} icon="file-word-box" bgColor="#2B579A" deleteFile={deleteFile} />;
    } else if (item.type === "application/vnd.ms-powerpoint" || item.type === "application/vnd.openxmlformats-officedocument.presentationml.presentation") {
        return <FileThumbnail item={item} icon="file-powerpoint-box" bgColor="#FF4B4B" deleteFile={deleteFile} />;
    } else {
        return <FileThumbnail item={item} icon="file" bgColor="#aaa" deleteFile={deleteFile} />;
    }
};

function LocView({ modalVisible, setModalVisible, setLocation, handleSendMessage }) {
    const [lat, setLat] = useState(null)
    const [long, setLong] = useState(null)
    const [accuracy, setAccuracy] = useState(null)
    const [altitude, setAltitude] = useState(null)

    let watchId;
    const getLocation = async () => {
        Geolocation.getCurrentPosition(
            position => {
                setLat(position.coords.latitude);
                setLong(position.coords.longitude);
                setAccuracy(position.coords.accuracy);
                setAltitude(position.coords.altitude);
            },
            err => {
                setTimeout(() => {
                    setModalVisible(false)
                }, 500);
                if (err.code === 2) {
                    Alert.alert(
                        "",
                        "Enable GPS",
                        [
                            { text: "Cancel", onPress: () => {} },
                            { text: "Turn on", onPress: openLocationSettings }
                        ]
                    )
                }
                if (err.code === 3) {
                    Alert.alert("Move out of walls")
                }
                console.log(err.message)
            },
            {
                enableHighAccuracy: true,
                timeout: 30000,
                maximumAge: 10000,
            },
        );

        watchId = Geolocation.watchPosition(
            position => {
                setLat(position.coords.latitude);
                setLong(position.coords.longitude);
                setAccuracy(position.coords.accuracy);
                setAltitude(position.coords.altitude);
            },
            err => { console.log(err.message) },
            {
                enableHighAccuracy: true,
                distanceFilter: 1,
                interval: 2000,
                fastestInterval: 1000,
            },
        );
    }
    useEffect(() => {
        getLocation();
        return () => {
            if (watchId !== undefined) {
                Geolocation.clearWatch(watchId);
            }
        }
    }, [])

    return (
        <Modal
            backdropColor={"#0001"}
            animationType="slide"
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
        >
            <Pressable style={{ flex: 1 }} onPress={() => { setModalVisible(false) }}>
                <Pressable style={styles.locView}>
                    {
                        lat ?
                            <View>
                                <Text>Latitude: {lat}</Text>
                                <Text>Longitude: {long}</Text>
                                <Text>Accuracy: {accuracy} meters</Text>
                                <Text>Altitude: {altitude} meters</Text>

                                {
                                    accuracy <= 5 && <View //
                                        style={styles.sendLoc}>
                                        <Button title="send"
                                            onPress={() => {
                                                setLocation({ type: "location", uri: lat + "-" + long });
                                                setModalVisible(false);
                                                handleSendMessage();
                                            }} />
                                    </View>
                                }
                            </View>
                            :
                            <View style={{ alignItems: "center" }}>
                                <ActivityIndicator size={24} style={{ marginTop: 110 }} />
                                <Text>fetching location...</Text>
                            </View>
                    }
                </Pressable>
            </Pressable>
        </Modal>
    )
}


const BAR_COUNT = 26;
const MIN_DB = -50;
const MAX_BAR_HEIGHT = 26;
const MIN_BAR_HEIGHT = 2;
const dbToLevel = (db) => {
    const clamped = Math.max(MIN_DB, Math.min(0, db));
    return (clamped - MIN_DB) / -MIN_DB;
};
const makeBars = () => Array.from({ length: BAR_COUNT }, (_, i) => ({ id: -(i + 1), level: 0 }));

export default function ExpandableInput({ textInput, setTextInput, files, setFiles, setLocation, setCameraOn, handleSendMessage }) {
    const [expanded, setExpanded] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingPaused, setRecordingPaused] = useState(false);
    const [recordTime, setRecordTime] = useState(null);
    const [bars, setBars] = useState(makeBars);
    const recordingUri = useRef(null)
    const nextId = useRef(0);
    const filesFlatListRef = useRef(null)

    const height = useSharedValue(0);

    const pushLevel = useCallback((level) => {
        setBars((prev) => [...prev.slice(1), { id: nextId.current++, level }]);
    }, []);

    const expandStyle = useAnimatedStyle(() => ({
        height: height.value,
    }));

    const toggleExpand = () => {
        setExpanded(prev => !prev);
        height.value = withTiming(!expanded ? 70 : 0, { duration: 250 });
    };

    const pickFiles = async (mode, type) => {
        try {
            Keyboard.dismiss()
            toggleExpand()
            const files = await pick({
                mode: mode,
                allowMultiSelection: true,
                type: type
            })
            const localCopies = await keepLocalCopy({
                files: files.map(f => ({
                    uri: f.uri,
                    fileName: f.name ?? 'Telli' + Date.now(),
                })),
                destination: 'documentDirectory',
            });
            const localWithMetadata = localCopies.map((copy, i) => ({
                ...copy,
                type: files[i].type ?? null,
                name: files[i].name,
                size: files[i].size,
            }));

            setFiles(prev => {
                const combined = [...prev, ...localWithMetadata];
                const unique = Array.from(new Map(combined.map(f => [f.sourceUri, f])).values());
                requestAnimationFrame(() => {
                    filesFlatListRef.current?.scrollToEnd({ animated: true });
                });
                return unique;
            });
        } catch (err) {
            console.log(err)
        }
    };

    const onStartRecord = async () => {
        try {
            setIsRecording(true);
            recordingUri.current = await Sound.startRecorder(undefined, undefined, true);

            Sound.addRecordBackListener((e) => {
                const db = e.currentMetering;
                setRecordTime(`${Math.floor((e.currentPosition / 1000) / 60)}:${Math.floor((e.currentPosition / 1000) % 60)
                    .toString()
                    .padStart(2, '0')}`
                );
                pushLevel(db == null ? 0 : dbToLevel(db));
            });

        } catch (error) {
            console.error('Failed to start recording:', error);
        } finally {
        }
    };

    const onPause = async () => {
        setRecordingPaused(prev => !prev)
        if (recordingPaused) {
            await Sound.resumeRecorder()
        } else {
            await Sound.pauseRecorder()
        }
    };

    const onStopRecord = async () => {
        setIsRecording(false)
        setRecordingPaused(false)
        setBars(makeBars)
        try {
            setIsRecording(false);
            const result = await Sound.stopRecorder();
            Sound.removeRecordBackListener();
            deleteLocalFiles(result)
        } catch (error) {
            console.error('Failed to stop recording:', error);
        } finally {
        }
    };

    const onStopRecordAndSend = async () => {
        if (isRecording) {
            try {
                const result = await Sound.stopRecorder();
                Sound.removeRecordBackListener();
                setFiles([{ uri: result, name: "voice rec. " + Date.now() + ".mp3", type: "audio/mp3" }])
                setIsRecording(false)
                setRecordingPaused(false)
            } catch (error) {
                console.error(error);
            } finally {
            }
        }
        handleSendMessage()
    };

    useEffect(() => {
        return () => {
            onStopRecord()
        };
    }, []);

    return (
        <View>
            {modalVisible && <LocView modalVisible={modalVisible} setModalVisible={setModalVisible} setLocation={setLocation} handleSendMessage={handleSendMessage} />}
            <FlatList
                horizontal
                ref={filesFlatListRef}
                keyboardShouldPersistTaps="always"
                showsHorizontalScrollIndicator={false}
                data={files}
                keyExtractor={item => item.sourceUri || item.uri}
                contentContainerStyle={{ columnGap: 4, alignItems: "center", paddingHorizontal: 4 }}
                renderItem={({ item, index }) =>
                    <RenderThumbNail
                        item={item}
                        index={index}
                        deleteFile={() => {
                            setFiles(prev => prev.filter(i => (i.localUri || i.uri) !== (item.localUri || item.uri)));
                            deleteLocalFiles(item.localUri || item.uri)
                        }}
                        handleNavigation={() => {
                            navigationRef.navigate("imagesCarousel", { media: files.filter(i => i.type.startsWith("image/") || i.type.startsWith("video/")), mediaIndex: index })
                        }}
                    />}
            />
            <View style={styles.textBox}>
                {
                    !isRecording ?
                        <Animated.View style={styles.wrapper}>
                            <Animated.View style={expandStyle}>
                                <View style={styles.iconInner}>
                                    <Mci name="camera-outline" size={24} color="grey" onPress={() => { Keyboard.dismiss(); toggleExpand(); setCameraOn() }} />
                                    <Mci name="image-outline" size={24} color="grey" onPress={() => { pickFiles("import", [types.images, types.video]) }} />
                                    <Mci name="attachment" size={24} color="grey" onPress={() => { pickFiles("open", [types.allFiles]) }} />
                                    <Ion name="location" size={24} color="grey" onPress={() => { Keyboard.dismiss(); (!!locationPermission() && setModalVisible(true)) }} />
                                    {/* <Ion name="person-circle" size={24} color="grey" /> */}
                                </View>
                            </Animated.View>
                            <TouchableOpacity hitSlop={10} style={styles.mediaIcon} onPress={toggleExpand}>
                                <Mci name="dots-vertical-circle-outline" size={26} color="grey" />
                            </TouchableOpacity>

                            <TextInput
                                multiline
                                color="#222"
                                placeholder={files.length > 0 ? "add message" : "Type a message..."}
                                placeholderTextColor="#ccc"
                                value={textInput}
                                style={styles.input}
                                onChangeText={setTextInput}
                            />
                        </Animated.View>
                        :
                        <View style={styles.recordBox}>
                            <Mci name="delete" size={30} color="#f33" onPress={onStopRecord} />
                            <Text style={{ width: 36 }}>{recordTime}</Text>
                            <View style={styles.waveform}>
                                {bars.map((b) => (
                                    <View
                                        key={b.id}
                                        style={[
                                            styles.bar,
                                            { height: MIN_BAR_HEIGHT + b.level * (MAX_BAR_HEIGHT - MIN_BAR_HEIGHT) },
                                        ]}
                                    />
                                ))}
                            </View>

                            <Mci name={recordingPaused ? "microphone-outline" : "pause"} size={28} color="#66b" onPress={onPause} />
                        </View>
                }
                {
                    textInput || files.length > 0 || isRecording ?
                        <TouchableOpacity onPress={onStopRecordAndSend} style={styles.sendButton}>
                            <Mci name="send" size={32} color="#66b" />
                        </TouchableOpacity>
                        :
                        <TouchableOpacity onPress={onStartRecord} style={styles.sendButton}>
                            <Mci name="microphone" size={32} color="#66b" />
                        </TouchableOpacity>
                }
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    fileName: {
        fontSize: 11,
        color: "#fff",
        marginTop: 2,
        paddingHorizontal: 4,
    },
    iconInner: {
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
        height: "90%",
    },
    input: {
        maxHeight: 150,
        minHeight: 41,
        paddingStart: 48,
    },
    mediaIcon: {
        backgroundColor: "#fafafa",
        justifyContent: "center",
        alignItems: "center",
        height: 40,
        width: 40,
        borderRadius: 20,
        position: "absolute",
        bottom: 0,
        start: 1,
        zIndex: 1,
    },
    locView: {
        backgroundColor: "#fefefe",
        height: 320,
        marginTop: "auto",
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 24,
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.9,
        shadowRadius: 10
    },
    playBtn: {
        backgroundColor: "#ccc4",
        position: "absolute",
        borderRadius: 20,
        width: 32,
        height: 32,
        top: '50%',
        left: '50%',
        marginTop: -18,
        marginLeft: -18,
    },
    recordBox: {
        width: "86%",
        borderRadius: 20,
        marginTop: 6,
        padding: 3,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: '#f2f2f2',
    },
    rmFile: {
        position: "absolute",
        right: 2,
        top: 2
    },
    sendButton: {
        marginBottom: 3
    },
    sendLoc: {
        marginTop: 20
        // width: '80%',
        // backgroundColor: '#2196F3',
        // borderRadius: 2,
        // paddingVertical: 8,
        // paddingHorizontal: 16,
        // alignItems: 'center',
        // justifyContent: 'center',
    },
    textBox: {
        backgroundColor: "#fff",
        flexDirection: 'row',
        alignItems: "flex-end",
        columnGap: 16,
    },
    thumbContainer: {
        width: 160,
        height: 100,
        borderRadius: 8,
        justifyContent: "center",
        alignItems: "center"
    },
    wrapper: {
        width: "86%",
        backgroundColor: '#f2f2f2',
        borderRadius: 20,
        marginTop: 6,
    },



    waveform: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: MAX_BAR_HEIGHT + 8,
        gap: 3,
    },

    bar: {
        width: 3,
        borderRadius: 1,
        backgroundColor: '#66b',
    },
});
