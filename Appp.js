import React, { useState, useRef } from "react";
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

const { width } = Dimensions.get("window");

const IMAGES = [
  { id: "1", uri: "https://picsum.photos/id/1015/600/600" },
  { id: "2", uri: "https://picsum.photos/id/1016/600/600" },
  { id: "3", uri: "https://picsum.photos/id/1018/600/600" },
  { id: "4", uri: "https://picsum.photos/id/1020/600/600" },
];

export default function App() {
  const [modalVisible, setModalVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const flatListRef = useRef(null);

  const openModal = (index) => {
    setCurrentIndex(index);
    setModalVisible(true);
  };

  const renderItem = ({ item, index }) => (
    <TouchableOpacity onPress={() => openModal(index)}>
      <Image source={{ uri: item.uri }} style={styles.thumbnail} />
    </TouchableOpacity>
  );

  const renderModalItem = ({ item }) => (
    <View style={styles.modalItem}>
      <Image source={{ uri: item.uri }} style={styles.modalImage} />
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={IMAGES}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
      />

      <Modal visible={modalVisible} transparent={true}>
        <View style={styles.modalContainer}>
          <FlatList
            ref={flatListRef}
            data={IMAGES}
            renderItem={renderModalItem}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            initialScrollIndex={currentIndex}
            getItemLayout={(data, index) => ({
              length: width,
              offset: width * index,
              index,
            })}
            showsHorizontalScrollIndicator={false}
          />

          {/* Close button */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setModalVisible(false)}
          >
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
  },

  thumbnail: {
    width: 100,
    height: 100,
    margin: 10,
    borderRadius: 10,
  },

  modalContainer: {
    flex: 1,
    backgroundColor: "black",
  },

  modalItem: {
    width: width,
    justifyContent: "center",
    alignItems: "center",
  },

  modalImage: {
    width: width,
    height: width,
    resizeMode: "contain",
  },

  closeButton: {
    position: "absolute",
    top: 50,
    right: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 10,
    borderRadius: 20,
  },

  closeText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
});