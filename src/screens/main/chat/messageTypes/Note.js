import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native"
import { useSelectMessages } from "../../../../store/useStore"
import { useUser } from "../../../../store/useStore"
import ParsedText from "../../../../components/ParsedText";

const formattedTime = (time) => new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export default function Note({ item }) {
    const toggleSelectedMessage = useSelectMessages((state) => state.toggleSelectedMessage);
    const selectedMessages = useSelectMessages((state) => state.selectedMessages);
    const isSelected = selectedMessages.has(item._id);

    const userId = useUser.getState().user._id
    const isMine = item.creator_id.equals(userId)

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
            numberOfLines={0}
            onPress={handlePress}
            onLongPress={handleLongPress}
            style={bubbleStyle}
        >
            <View style={[styles.view, {
                paddingStart: 4,
                backgroundColor: isMine ? '#DCF8C6' : '#E5E5EA',
                borderTopLeftRadius: isMine ? 8 : 0,
                borderTopRightRadius: isMine ? 0 : 8
            }]}>
                <ParsedText text={item.note}/>
                <Text style={timestampStyle}>
                    {formattedTime(item.createdAt)}
                </Text>
            </View>
        </Pressable >
    );
}

const styles = StyleSheet.create({
    bubble: {
        width: "100%",
    },
    time: {
        fontSize: 10,
        textAlign: 'right',
        right: 6,
        marginStart: 16,
    },
    view: {
        borderRadius: 8,
        borderBottomEndRadius: 0,
        maxWidth: '80%',
    }
})