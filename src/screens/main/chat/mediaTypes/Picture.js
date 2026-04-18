import { Image, Pressable, StyleSheet, Text } from "react-native"

export default function Picture({ item, handlePress, handleLongPress }) {
    return (
        <Pressable
            onPress={() => handlePress(item._id)}
            onLongPress={() => handleLongPress(item)}
        >
            <Image source={{ uri: item.uri }} style={{ width: 230, height: 280, borderRadius: 4, backgroundColor: '#ccc' }} />
            <Text style={[styles.time, {color: item._id ? '#111' : '#999'}]}>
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