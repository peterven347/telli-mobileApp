import { Image, Pressable, StyleSheet, Text } from "react-native"
import { useChatImages } from "../../../../store/useStore"

export default function Picture({ item, handlePress, handleLongPress }) {
    const setModalVisible = useChatImages((state) => state.setModalVisible)
    return (
        <Pressable
            onPress={() => handlePress(item._id) && setModalVisible(true)}
            onLongPress={() => handleLongPress(item)}
        >
            <Image source={{ uri: item.uri }} style={{ width: 250, height: 280, borderRadius: 4, backgroundColor: '#ccc' }} />
            <Text style={[styles.time, { color: item._id ? '#111' : '#999' }]}>
                {new Date(item.createdAt || item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
        </Pressable>
    )
};

const styles = StyleSheet.create({
    time: {
        position: 'absolute',
        bottom: 2,
        right: 6,
        fontSize: 10,
        backgroundColor: "#fff3",
        paddingHorizontal: 3,
        borderRadius: 3,
    }
})