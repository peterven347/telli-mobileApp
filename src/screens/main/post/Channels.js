import React, { useEffect } from 'react';
import { View, FlatList, Text, Image, StyleSheet, TouchableOpacity, TextInput, Pressable } from 'react-native';
import Ion from 'react-native-vector-icons/Ionicons';
import Mi from "react-native-vector-icons/MaterialIcons";
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { Avatar } from 'react-native-paper';
import Oct from "react-native-vector-icons/Octicons"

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
        <Pressable style={styles.ChannelCard} onPress={() => { navigation.navigate("viewer", channel) }}>
            <Image source={{ uri: channel.img }} style={{ width: 60, height: 60, borderRadius: 50 }} />
            <View style={{ flex: 1, height: 60, marginLeft: 10, backgroundColor: "", justifyContent: "center" }}>
                <Text style={{ fontSize: 16, fontWeight: '600' }}>{channel.name}</Text>
                <View style={{ flexDirection: 'row', backgroundColor: "" }}>
                    {/* {channel.isLive && <Oct name="dot-fill" size={4} style={{ marginTop: 5, marginEnd: 4 }}/>} */}
                    <Text style={{ fontSize: 12, color: '#666' }}>{channel.description}</Text>
                </View>
            </View>
        </Pressable>
    );
}

const channels = [
    {
        _id: "101",
        name: "Tunde_1",
        img: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/BB1msFQx?w=0&h=0&q=60&m=6&f=jpg&u=t",
        description: "Explore the wonders of science, nature, and technology with Discovery Channel.",
        streamUrl: "http://10.23.62.152:8889/cam2",
        isLive: true
    },
    {
        _id: "102",
        name: "grind and grind",
        img: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/BB1msFQx?w=0&h=0&q=60&m=6&f=jpg&u=t",
        description: "HBO brings you award-winning series, movies, and exclusive content.",
        streamUrl: "http://10.125.253.133:8000/live/test.flv",
    },
    {
        _id: "103",
        name: "CNN",
        img: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/BB1msFQx?w=0&h=0&q=60&m=6&f=jpg&u=t",
        description: "Stay updated with the latest world and local news from CNN.",
        streamUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
    }
]

export default function Channels({ navigation }) {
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
                <TiltedDots onPress={() => navigation.navigate("streamer")} />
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