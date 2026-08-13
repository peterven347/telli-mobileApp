import React, { useEffect, useRef, useState } from "react";
import { FlatList, Image, Keyboard, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { keepLocalCopy, pick, types } from '@react-native-documents/picker'
import { viewDocument } from "@react-native-documents/viewer"
import FileViewer from "react-native-file-viewer";
import RNFS from "react-native-fs"
import Mci from "react-native-vector-icons/MaterialCommunityIcons";
import Mi from "react-native-vector-icons/MaterialIcons"
import Ion from "react-native-vector-icons/Ionicons"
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
                <Image source={{ uri: item.localUri || item.uri }} style={{ width: "100%", height: "100%", borderRadius: 8}} />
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

export default function ExpandableInput({ textInput, setTextInput, files, setFiles, setCameraOn, handleSendMessage, navigation }) {
    const [expanded, setExpanded] = useState(false);
    const height = useSharedValue(0);
    const filesFlatListRef = useRef(null)


    const toggleExpand = () => {
        setExpanded(prev => !prev);
        height.value = withTiming(!expanded ? 70 : 0, { duration: 250 });
    };

    const expandStyle = useAnimatedStyle(() => ({
        height: height.value,
    }));

    const pickFiles = async (mode, type) => {
        try {
            Keyboard.dismiss()
            toggleExpand()
            const files = await pick({
                mode: mode,
                requestLongTermAccess: true,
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

    return (
        <View>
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
                        deleteFile={() => setFiles(prev => prev.filter(i => (i.sourceUri || i.uri) !== (item.sourceUri || item.uri)))}
                        handleNavigation={() => {
                            navigation.navigate("imagesCarousel", { media: files.filter(i => i.type.startsWith("image/") || i.type.startsWith("video/")), mediaIndex: index })
                        }}
                    />}
            />
            <View style={styles.textBox}>
                <Animated.View style={styles.wrapper}>
                    <Animated.View style={expandStyle}>
                        <View style={styles.iconInner}>
                            <Mci name="camera-outline" size={24} color="grey" onPress={() => { Keyboard.dismiss(); toggleExpand(); setCameraOn() }} />
                            <Mci name="image-outline" size={24} color="grey" onPress={() => { pickFiles("import", [types.images, types.video]) }} />
                            <Mci name="attachment" size={24} color="grey" onPress={() => { pickFiles("open", [types.allFiles]) }} />
                            <Ion name="location" size={24} color="grey" />
                            <Ion name="person-circle" size={24} color="grey" />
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
                <TouchableOpacity onPress={() => handleSendMessage()} style={styles.sendButton}>
                    <Mci name={textInput || files.length > 0 ? "send" : "microphone-outline"} size={32} color="#66b" />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        width: "86%",
        backgroundColor: '#f2f2f2',
        borderRadius: 20,
        marginTop: 6,
    },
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
    rmFile: {
        position: "absolute",
        right: 2,
        top: 2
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
        borderRadius: 8 ,
        justifyContent: "center",
        alignItems: "center"
    },
});
