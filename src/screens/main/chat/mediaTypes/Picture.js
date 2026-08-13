import { Image, Pressable, StyleSheet, Text } from "react-native"
// import { useChatImages } from "../../../../store/useStore"
import Mi from "react-native-vector-icons/MaterialIcons"

function isVideoUri(uri = '') {
    return /\.(mp4|mkv|mov|m4v|webm)$/i.test(uri)
}

export default function Picture({ item, handlePress, handleLongPress, navigation, media, mediaIndex }) {
    return (
        <Pressable
            onPress={() => handlePress() && navigation.push("imagesCarousel", { media, mediaIndex })}
            onLongPress={() => handleLongPress(item)}
            style={{ width: 250, height: 280 }}
        >
            <Image source={{ uri: item.uri }} style={{ width: "100%", height: "100%", borderRadius: 4, backgroundColor: '#ccc' }} />
            <Text style={[styles.time, { color: item._id ? '#111' : '#999' }]}>
                {new Date(item.createdAt || item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
            {isVideoUri(item.uri) && <Mi name="play-arrow" color="#fff" size={40} style={styles.playBtn} />}
        </Pressable>
    )
};

const styles = StyleSheet.create({
    playBtn: {
        backgroundColor: "#ccc4",
        position: "absolute",
        borderRadius: 20,
        width: 40,
        height: 40,
        top: '50%',
        left: '50%',
        marginTop: -20,
        marginLeft: -20,
    },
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