import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, Text, Image, StyleSheet, TouchableOpacity, TextInput, Pressable, Alert, Button } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Ion from 'react-native-vector-icons/Ionicons';
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { useToken, useUser } from '../../../../store/useStore';
import { socket, socketEmit, url } from '../../../../apis/socket';
import { POST_URL } from '../../../../apis/post.api';

const initaiteStreaming = async () => {
    const { accessToken } = useToken.getState()
    const { user } = useUser.getState()
    try {
        const httpCall = await fetch(`${url}/livestream/start_stream`, {
            headers: {
                Authorization: "Bearer " + accessToken
            }
        })
        const res = await httpCall.json()
        if (res._id === user._id) {
            return true
        } return false
    } catch (err) {
        return false
    }
}

const TiltedDots = ({ onPress }) => {
    return (
        <Pressable hitSlop={10} style={styless.container} onPress={onPress}>
            <View style={[styless.dot, styless.dotSmall]} />
            <View style={[styless.dot, styless.dotMedium]} />
            <View style={[styless.dot, styless.dotLarge]} />
        </Pressable>
    );
};

const RenderItem = ({ channel, navigation }) => {
    return (
        <Pressable style={styles.ChannelCard} onPress={() => {
            socketEmit("joinLiveStream", { streamId: channel._id });
            navigation.navigate("viewer", channel)
        }}>
            <Image source={{ uri: `${POST_URL}/sector_img/${channel._id}.jpg` }} style={{ width: 60, height: 60, borderRadius: 50 }} />
            <View style={{ flex: 1, height: 60, marginLeft: 10, backgroundColor: "", justifyContent: "center" }}>
                <Text style={{ fontSize: 16, fontWeight: '600' }}>{channel.user_name}</Text>
                <View style={{ flexDirection: 'row', backgroundColor: "" }}>
                    <Text style={{ fontSize: 12, color: '#666' }}>{channel.bio}</Text>
                </View>
            </View>
        </Pressable>
    );
}


export default function Channels({ navigation }) {
    const [channels, setChannels] = useState([])

    const getStreams = async () => {
        const { accessToken } = useToken.getState()
        try {
            const httpCall = await fetch(`${url}/livestream/streams`, {
                headers: {
                    Authorization: "Bearer " + accessToken
                }
            })
            const res = await httpCall.json()
            setChannels(res)
        } catch (err) {
            console.log(err)
        }
    }

    useFocusEffect(
        useCallback(() => {
            getStreams();
        }, [])
    );

    useEffect(() => {
        if (!socket) return
        if (!socket.connected) {
            socket.connect()
        }
        socket.on("endLiveStream", (data) => {
            navigation.goBack()
            Alert.alert("stream has ended")
        })
    }, [])

    const startStream = () => {
        navigation.navigate("streamer")
        navigation.getParent()?.setOptions({
            tabBarStyle: { display: 'none' },
        });
    }

    return (
        <View style={{ flex: 1, backgroundColor: '#fff' }}>
            <View style={styles.searchAndDots}>
                <Mci name="arrow-left-thin" size={26} onPress={() => { navigation.goBack() }} />
                <View style={styles.search}>
                    <Ion name="search" size={20} color="#666" />
                    <TextInput
                        placeholder="search"
                        style={{ backgroundColor: "#ccc", width: "90%", height: 44, borderRadius: 50 }}
                        placeholderTextColor="#999"
                    />
                </View >
                <TiltedDots onPress={() => initaiteStreaming() && startStream()} />
            </View>
            <FlatList
                data={channels}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => <RenderItem channel={item} navigation={navigation} />}
                contentContainerStyle={{ paddingBottom: 20 }}
            />
        </View>
    );
};

const styless = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        transform: [{ rotate: '-12deg' }],
    },
    dot: {
        backgroundColor: '#66b',
        borderRadius: 50,
        marginHorizontal: 2,
    },
    dotSmall: {
        width: 4,
        height: 4,
    },
    dotMedium: {
        width: 6,
        height: 6,
    },
    dotLarge: {
        width: 9,
        height: 9,
    },
});

const styles = StyleSheet.create({
    ChannelCard: {
        flexDirection: 'row',
        margin: 10,
        padding: 10,
        backgroundColor: '#f9f9f9',
        borderRadius: 50,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 2,
        alignItems: "center"
    },
    search: {
        width: "80%",
        flexDirection: 'row',
        // flex: 1,
        marginStart: 9,
        marginEnd: "auto",
        paddingStart: 8,
        backgroundColor: '#ccc',
        borderRadius: 50,
        alignItems: 'center'
    },
    searchAndDots: {
        width: "100%",
        alignSelf: "center",
        flexDirection: "row",
        paddingHorizontal: 4,
        alignItems: "center",
        margin: 10,
    },
})