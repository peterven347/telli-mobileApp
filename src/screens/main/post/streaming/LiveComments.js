import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, Image, FlatList, Pressable, StyleSheet, Text, TextInput, View, Alert } from 'react-native';
import Mi from "react-native-vector-icons/MaterialIcons";
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import Animated, { useAnimatedKeyboard, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { socket, socketEmit, url } from '../../../../apis/socket';
import { POST_URL } from '../../../../apis/post.api';
import { useToken } from '../../../../store/useStore';


const { width } = Dimensions.get('window');

function RenderItem({ data, handleTextLayout, toggleExpand }) {
    return (
        <View style={styles.renderItem}>
            <Image
                source={{ uri: `${POST_URL}/sector_img/${data._id}.jpg` }}
                style={styles.avatar}
            />

            <Text numberOfLines={3} onTextLayout={(e) => handleTextLayout(data._id, e)}>
                <Text style={styles.userName}>{data.userName}{"\n"}</Text>
                <Text style={styles.comment}>{data.comment}</Text>
            </Text>
        </View>
    )
}

export default function LiveComments({ routeName, channelId }) {
    const [showScrollButton, setShowScrollButton] = useState(false)
    const flatListRef = useRef(null)
    const scrollOffSet = useRef(0)

    const [textInput, setTextInput] = useState("")


    const [commentsData, setCommentsData] = useState([])

    // const [commentsData, setCommentsData] = useState(
    //     comments.map((c) => ({ ...c, expanded: false }))
    // );

    const translateX = useSharedValue(0)

    const keyboard = useAnimatedKeyboard({
        isStatusBarTranslucentAndroid: true,
    })
    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.value }, { translateY: -keyboard.height.value }],
    }));
    const handleTextLayout = (id, e) => {
        const lines = e.nativeEvent.lines.length;
        setCommentsData((prev) => {
            const index = prev.findIndex((c) => c._id === id);
            if (index === -1) return prev;

            if (prev[index].noOfLines === lines) {
                return prev;
            }

            const updated = [...prev];
            updated[index] = {
                ...updated[index],
                noOfLines: lines,
            };

            return updated;
        });
    };

    const toggleExpand = (id) => {
        setCommentsData((prev) =>
            prev.map((c) =>
                c._id === id ? { ...c, expanded: !c.expanded } : c
            )
        );
    };

    const getStreamComments = async () => {
        const { accessToken } = useToken.getState()
        try {
            const httpCall = await fetch(`${url}/livestream/comments`, {
                headers: {
                    Authorization: "Bearer " + accessToken
                }
            })
            const res = await httpCall.json()
            setComments(res)
        } catch (err) {
            console.log(err)
        }
    }

    const addComment = async () => {
        if (textInput) {
            socketEmit("addStreamComment", { note: textInput, streamId: channelId })
        }
    }

    useEffect(() => {
        if (routeName === "viewer") {
            getStreamComments()
        }
    }, [])

    useEffect(() => {
        if (!socket) {
            Alert.alert("an error occured")
            return
        }
        socket.on("addStreamComment", (comment) => {
            setTextInput("")
            setCommentsData((prev) => [comment, ...prev])
            requestAnimationFrame(() => {
                flatListRef.current?.scrollToOffset({
                    offset: scrollOffSet.current - 30,
                    animated: true,
                });
            });
        })
    }, [])

    return (
        <Animated.View style={[styles.containerA, animatedStyle]}>
            <View style={[styles.container, { height: routeName === "viewer" ? "100%" : "120%", bottom: routeName === "viewer" ? 40 : 9 }]}>
                <FlatList
                    inverted
                    ref={flatListRef}
                    maintainVisibleContentPosition={{
                        minIndexForVisible: 0,
                    }}
                    showsVerticalScrollIndicator={false}
                    onScroll={(event) => {
                        const { contentOffset } = event.nativeEvent.contentOffset.y
                        scrollOffSet.current = contentOffset.y;
                        const scrolledAwayFromBottom = contentOffset.y < 20;
                        setShowScrollButton(scrolledAwayFromBottom);
                    }}
                    style={{ width: "150%" }}
                    scrollEventThrottle={16}
                    data={commentsData}
                    renderItem={({ item }) => <RenderItem data={item} handleTextLayout={handleTextLayout} toggleExpand={toggleExpand} />}
                />
            </View >
            {
                showScrollButton &&
                <Pressable onPress={() => { flatListRef.current.scrollToOffset({ offset: 0, animated: true }) }} style={styles.scrollHelper}>
                    <Mi name="keyboard-arrow-down" size={22} color="#fff" />
                </Pressable>
            }
            {
                routeName === "viewer" &&
                <View style={styles.textBox} >
                    <TextInput placeholder="comment..." placeholderTextColor={"#bbb"} value={textInput} multiline numberOfLines={3} maxLength={120} style={styles.textInput} onChangeText={(e) => setTextInput(e)} />
                    <Mci name="send" size={28} color="#af7" marginBottom={4} onPress={addComment} />
                </View>
            }
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    renderItem: {
        flexDirection: "row",
        alignItems: "flex-start",
        width: "60%",
        marginHorizontal: 6,
        marginVertical: 8,
    },
    avatar: {
        width: 35,
        height: 35,
        borderRadius: 50,
        marginRight: 8,
    },
    container: {
        position: "absolute",
        width: "70%",
    },
    containerA: {
        height: "46%",
        position: "absolute",
        bottom: 0,
        width: "100%",
    },
    scrollHelper: {
        width: 32,
        height: 32,
        borderRadius: "50%",
        position: "absolute",
        bottom: 64,
        right: -120,
        backgroundColor: "#00f6",
        justifyContent: "center",
        alignItems: "center"
    },
    textBox: {
        width: width - 20,
        marginHorizontal: 2,
        position: "absolute",
        bottom: 0,
        marginBottom: 6,
        marginTop: 4,
        paddingTop: 6,
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between",
    },
    textInput: {
        width: "86%",
        borderRadius: 20,
        paddingHorizontal: 8,
        maxHeight: 100,
        color: "#222",
        backgroundColor: "#f0f0f0",
    },
    userName: {
        fontWeight: "bold",
        fontSize: 12,
        color: "#66b",
    },
    comment: {
        fontSize: 12,
        color: "#fff",
    },
});
