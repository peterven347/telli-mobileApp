import React, { useState, useRef, useEffect } from "react";
import {
    View,
    FlatList,
    Image,
    TouchableOpacity,
    Modal,
    Dimensions,
    StyleSheet,
    Text,
} from "react-native";
import { usePostData } from "../../../store/useStore";

const { width, height } = Dimensions.get("window");


export default function ImageModal() {
    const { images, index, modalVisible, setModalVisible } = usePostData()
    const flatListRef = useRef(null);

    const renderModalItem = ({ item }) => (
        <View style={styles.modalItem}>
            <Image source={{ uri: item }} style={styles.modalImage} />
        </View>
    );

    return (
        <Modal visible={modalVisible} transparent={true} onRequestClose={() => setModalVisible(false)}>
            <View style={styles.modalContainer}>
                <FlatList
                    ref={flatListRef}
                    data={images}
                    renderItem={renderModalItem}
                    keyExtractor={(item, index) => index.toString()}
                    horizontal
                    pagingEnabled
                    initialScrollIndex={index}
                    getItemLayout={(data, index) => ({
                        length: width,
                        offset: width * index,
                        index,
                    })}
                    showsHorizontalScrollIndicator={false}
                />
                <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}>
                    <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        backgroundColor: "black",
    },

    modalItem: {
        width: width,
        backgroundColor: "#fefefe",
        justifyContent: "center",
        alignItems: "center",
    },

    modalImage: {
        width: width,
        height: "100%",
        resizeMode: "contain",
    },

    closeButton: {
        position: "absolute",
        top: 28,
        right: 22,
        backgroundColor: "#fff",
    },

    closeText: {
        color: "#999",
        fontSize: 24,
        fontWeight: "bold",
    },
});