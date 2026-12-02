import React, { useMemo } from "react";
import { Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native"
import { useSelectMessages } from "../../../../store/useStore"
import { useUser } from "../../../../store/useStore"

const formattedTime = (time) => new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
// const staticMapUrl = (lat, lon, zoom = 15, width = 400, height = 300) =>
//   `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lon}&zoom=${zoom}&size=${width}x${height}&markers=color:red%7C${lat},${lon}&key=YOUR_API_KEY`;

const openInMaps = (lat, lon) => {
    const url = Platform.select({
        ios: `maps:0,0?q=${lat},${lon}`,
        android: `geo:0,0?q=${lat},${lon}`,
    });
    Linking.openURL(url).catch(() => {
        Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`);
    });
};

export default function Location({ item }) {
    const toggleSelectedMessage = useSelectMessages((state) => state.toggleSelectedMessage);
    const selectedMessages = useSelectMessages((state) => state.selectedMessages);
    const isSelected = selectedMessages.has(item._id);

    const userId = useUser.getState().user._id
    isMine = item.creator_id.equals(userId)

    const bubbleStyle = useMemo(() => [
        styles.bubble,
        {
            alignItems: isMine ? 'flex-end' : 'flex-start',
            backgroundColor: isSelected ? "#b4c6a766" : null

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
            <Pressable
                onPress={() => {
                    if (selectedMessages.size > 0) toggleSelectedMessage(item);
                    else {
                        const [lat, long] = item.uri.split("-")
                        openInMaps(lat, long)
                    };
                }}
                onLongPress={handleLongPress}
                style={[styles.view, {
                    paddingStart: 4,
                    backgroundColor: isMine ? '#DCF8C6' : '#E5E5EA',
                    borderRadius: 8,
                }]}
            >
                <Text style={styles.symbol}>📍</Text>
                <Text style={timestampStyle}>{formattedTime(item.createdAt)}</Text>
            </Pressable>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    bubble: {
        width: '100%',
    },
    view: {
        width: 130,
        height: 120,
        alignItems: "center",
        justifyContent: "center"
    },
    symbol: {
        fontSize: 30,
        fontWeight: "bold"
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