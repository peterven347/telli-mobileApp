import React, { useEffect, useState } from "react"
import { Image, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native"
import { TabBar, TabView } from "react-native-tab-view";
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import FlatListandBottomSheet from "./FlatListandBottomSheet";
import { useInfiniteUserPosts } from "../../../apis/post.api";
import { useGetUser } from "../../../apis/user.api";
import { useCloudName } from "../../../store/useStore";

const Post = ({ navigation, route, userId }) => {
    const userPostsQuery = useInfiniteUserPosts({ userId: userId })
    return (
        <FlatListandBottomSheet navigation={navigation} route={route} query={userPostsQuery} />
    )
}
const Highlight = ({ userId }) => {
    return (
        <Text>
            {/* <Text>{userId}</Text> */}
        </Text>
    )
}

const renderTabBar = props => (
    <TabBar
        {...props}
        activeColor="#000"
        inactiveColor="@000"
        pressColor="#fff"
        pressOpacity={0}
        indicatorStyle={{ backgroundColor: "#66b" }}
        style={{ backgroundColor: "#fff" }}
        tabStyle={{ paddingBottom: 0 }}
    />
);

function Tab({ navigation, userId }) {
    const layout = useWindowDimensions();
    const [index, setIndex] = useState(0);
    const routes = [
        { key: "post", title: "Posts" },
        { key: "highlight", title: "Highlights" },
    ];

    const renderScene = ({ route }) => {
        switch (route.key) {
            case "post":
                return <Post navigation={navigation} route={route} userId={userId} />;
            case "highlight":
                return <Highlight navigation={navigation} userId={userId} route={route} />;
            default:
                return null;
        }
    };

    return (
        <TabView
            navigationState={{ index, routes }}
            onIndexChange={setIndex}
            renderScene={renderScene}
            renderTabBar={(props) => renderTabBar({ ...props, layout: layout })}
            initialLayout={{ width: layout.width }}
        />
    );
}

export default function Profile({ navigation, route }) {
    const { userId, userName } = route.params
    const { cloudName } = useCloudName()
    const { data: user, isLoading } = useGetUser(userId, userName);
    console.log(user)
    // const user =  {
    //     _id: userId,
    //     name: userName,
    // backdrop: "https://engage2.mtn.ng/resize/150/asset/205800445541/image/craft.webp",
    // bio: `a powerful and flexible low-level interface for streaming arbitrary application data between two peers, all in real time`,
    // followers: 9,
    // posts: 5
    // }

    return (
        <>
            <TouchableOpacity onPress={() => { navigation.reset({ index: 0, routes: [{ name: "frontPage" }] }) }} style={styles.backBtn}>
                <Mci name="arrow-left-thin" size={32} margin="auto" color="#fff" />
            </TouchableOpacity>
            <Image source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${userId}` }} style={styles.backdrop} />
            <View style={styles.profileImgView}>
                <Image source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${userId}` }} style={styles.profileImg} />
            </View>
            <Text style={styles.userName}>{userName}</Text>
            <View style={{ marginHorizontal: 8 }}>
                <Text style={styles.bio}>{user?.bio}</Text>
                <View style={{ width: "50%", flexDirection: "row", justifyContent: "space-between" }}>
                    <Text>
                        <Text style={{ fontWeight: 600 }}>{user?.followers} </Text>
                        <Text>followers</Text>
                    </Text>
                    <Text>
                        <Text style={{ fontWeight: 600 }}>{user?.posts} </Text>
                        <Text>posts</Text>
                    </Text>
                </View>
                {/* <View style={{ flexDirection: "row", justifyContent: "space-around", marginTop: 28, marginBottom: 8 }}>
                    <View style={styles.actions}></View>
                    <View style={styles.actions}></View>
                    <View style={styles.actions}></View>
                </View> */}
            </View>
            <Tab navigation={navigation} userId={userId} />
        </>
    )
}

const styles = StyleSheet.create({
    actions: {
        height: 12,
        borderRadius: 4,
        width: "25%",
        backgroundColor: "#66bc"
    },
    backdrop: {
        width: "100%",
        height: "20%"
    },
    bio: {
        marginVertical: 10
    },
    backBtn: {
        width: 32,
        height: 32,
        marginStart: 10,
        position: "absolute",
        top: 10,
        zIndex: 1,
        borderRadius: 16,
        backgroundColor: "#eee6"
    },
    footer: {
        width: '100%',
        paddingVertical: 12,
        paddingHorizontal: 4,
        flexDirection: "row",
        alignSelf: "center",
        justifyContent: "space-between"
    },
    profileImg: {
        width: 80,
        height: 80,
        borderRadius: 40,
        margin: "auto"
    },
    profileImgView: {
        width: 82,
        height: 82,
        borderRadius: 41,
        backgroundColor: "#fff",
        alignSelf: "center",
        marginTop: -41
    },
    renderItem: {
        marginHorizontal: 4,
        marginBottom: 10,
        borderRadius: 2,
        backgroundColor: "#fff",
    },
    renderTabBarItem: {
        flex: 1,
        margin: 1,
        alignItems: "center",
        paddingVertical: 6
    },
    tripleDots: {
        fontSize: 26,
        marginTop: -15,
        color: "#333"
    },
    userName: {
        fontWeight: 600,
        fontSize: 16,
        textAlign: "center"
    },
})