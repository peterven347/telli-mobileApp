import { Image, Pressable, StyleSheet, Text } from "react-native"
import Mi from "react-native-vector-icons/MaterialIcons"
import { navigationRef } from "../../../../../navigationRef"
import { useSelectMessages } from "../../../../store/useStore"
import { useUser } from "../../../../store/useStore"

const isVideoUri = (uri = '') => {
    return /\.(mp4|mkv|mov|m4v|webm)$/i.test(uri)
}

const formattedTime = (time) => new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export default function Picture({ item, media, mediaIndex }) {
    const toggleSelectedMessage = useSelectMessages((state) => state.toggleSelectedMessage);
    const selectedMessages = useSelectMessages((state) => state.selectedMessages);
    const isSelected = selectedMessages.has(item._id);

    const userId = useUser.getState().user._id
    const isMine = item.creator_id.equals(userId)

    const handlePress = () => selectedMessages.size > 0 && toggleSelectedMessage(item);
    const handleLongPress = () => item._id && toggleSelectedMessage(item);

    return (
        <Pressable
            onPress={handlePress}
            onLongPress={handleLongPress}
            style={[
                styles.picture,
                {
                    alignItems: isMine ? 'flex-end' : 'flex-start',
                    backgroundColor: isSelected ? "#b4c6a766" : null
                }]}
        >
            <Pressable
                style={styles.image}
                onPress={() => {
                    if (selectedMessages.size > 0) toggleSelectedMessage(item);
                    else {
                        navigationRef.navigate("imagesCarousel", { media, mediaIndex })
                    };
                }}
                onLongPress={handleLongPress}
            >
                <Image source={{ uri: item.uri }} style={styles.image} />
                <Text style={[styles.time, { color: item._id ? '#111' : '#999' }]}>
                    {formattedTime(item.createdAt || item.time)}
                </Text>
                {isVideoUri(item.uri) && <Mi name="play-arrow" color="#fff" size={40} style={styles.playBtn} />}
            </Pressable>
        </Pressable>
    )
};

const styles = StyleSheet.create({
    image: {
        width: 250,
        height: 280,
        borderRadius: 4,
        backgroundColor: "#ccc",
    },
    picture: {
        width: "100%",
        height: 280,
        backgroundColor: "red"
    },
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