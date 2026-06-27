import React, { useMemo } from "react";
import { Modal, TouchableOpacity, Text, View, StyleSheet } from "react-native";
import ImageView from "react-native-image-viewing";
import { useChatImages } from "../../../store/useStore";

export default function ChatBoxImages({ chatBoxImages, imageIndex }) {
    const { modalVisible, setModalVisible } = useChatImages();

    const images = useMemo(() => {
        return chatBoxImages.map((item) => ({
            uri: item.uri,
        }));
    }, [chatBoxImages]);

    return (
        <ImageView
            images={images}
            imageIndex={imageIndex || 0}
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
            backgroundColor="#000"
            swipeToCloseEnabled={true}
            doubleTapToZoomEnabled={true}
            HeaderComponent={({ imageIndex }) => (
                <View style={styles.header}>
                    <Text style={styles.counter}>
                        {imageIndex + 1} / {images.length}
                    </Text>

                    <TouchableOpacity onPress={() => setModalVisible(false)}>
                        <Text style={styles.close}>✕</Text>
                    </TouchableOpacity>
                </View>
            )}
        />
    );
}

const styles = StyleSheet.create({
    header: {
        marginTop: 40,
        width: "100%",
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        alignItems: "center",
    },
    counter: {
        color: "#fff",
        fontSize: 14,
    },
    close: {
        color: "#fff",
        fontSize: 22,
        fontWeight: "bold",
    },
});