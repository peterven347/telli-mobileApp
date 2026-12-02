import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native"
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { viewDocument } from "@react-native-documents/viewer"
import FileViewer from "react-native-file-viewer";
import RNFS from "react-native-fs"
import showSnackBar from "../../../../utils/snackBar"
import { useSelectMessages } from "../../../../store/useStore"
import { useUser } from "../../../../store/useStore"

const formatFileSize = (bytes) => {
    if (!bytes) return null
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const formatted = (bytes / Math.pow(k, i)).toFixed(2);
    return `${formatted} ${sizes[i]}`;
};

const openFileWithPath = async (fileUri) => {
    try {
        const path = Platform.OS === 'android' ? decodeURIComponent(fileUri.replace('file://', '')) : fileUri;
        const exists = await RNFS.exists(path);
        if (!exists) {
            showSnackBar('File not found');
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

export default function Doc({ item, icon, bgColor }) {
    const toggleSelectedMessage = useSelectMessages((state) => state.toggleSelectedMessage);
    const selectedMessages = useSelectMessages((state) => state.selectedMessages);
    const isSelected = selectedMessages.has(item._id);

    const userId = useUser.getState().user._id
    isMine = item.creator_id.equals(userId)

    const bubbleStyle = useMemo(() => [
        styles.bubble,
        {
            alignItems: isMine ? 'flex-end' : 'flex-start',
            backgroundColor: isSelected ? "#b4c6a766" : null,
        }
    ], [isSelected]);
    const timestampStyle = [styles.time, { color: item._id ? "#111" : "#999" }]

    const handlePress = () => selectedMessages.size > 0 && toggleSelectedMessage(item);
    const handleLongPress = () => item._id && toggleSelectedMessage(item);

    return (
        <Pressable
            onPress={handlePress}
            onLongPress={handleLongPress}
            style={bubbleStyle}
        >
            <View style={{
                backgroundColor: isMine ? '#DCF8C6' : '#E5E5EA',
            }}>
                <Pressable
                    style={[styles.flex, {
                        paddingStart: 4,
                        borderTopLeftRadius: isMine ? 8 : 0,
                        borderTopRightRadius: isMine ? 0 : 8
                    }]}
                    onPress={() => {
                        if (selectedMessages.size > 0) toggleSelectedMessage(item);
                        else {
                            openFile(item.uri, item.localUri);
                        };
                    }}
                    onLongPress={handleLongPress}
                >
                    <View style={[styles.icon, { backgroundColor: bgColor }]}>
                        <Mci name={icon} color="#fff" size={34} />
                    </View>
                    <View style={[styles.fileNameView, { backgroundColor: bgColor + "11" }]}>
                        <Text numberOfLines={2} style={styles.fileName}>{decodeURIComponent(item.uri.split('/').pop())}</Text>
                    </View>
                </Pressable>
                <View style={styles.footer}>
                    <Text style={[styles.size]}>{formatFileSize(item.size)}</Text>
                    <Text style={timestampStyle}>
                        {new Date(item.createdAt || item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </View>
            </View>
        </Pressable>
    )
};

const styles = StyleSheet.create({
    bubble: {
        width: "100%",
    },
    fileName: {
        fontSize: 11,
        fontWeight: "500"
    },
    fileNameView: {
        width: "86%",
        padding: 4,
        borderRadius: 4,
        justifyContent: "center"
    },
    flex: {
        flexDirection: "row",
        columnGap: 4,
        width: "70%",
        padding: 6,
        paddingTop: 10,
        paddingEnd: 8,
    },
    footer: {
        justifyContent: "space-between",
        flexDirection: "row",
        paddingHorizontal: 4,
        marginTop: 4
    },
    icon: {
        justifyContent: "center",
        alignItems: "center"
    },
    size: {
        fontWeight: 500,
        fontSize: 9
    },
    time: {
        fontSize: 10,
        textAlign: 'right',
        right: 5
    },
})