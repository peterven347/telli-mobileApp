import React, { useEffect, useState } from "react"
import { ActivityIndicator, Image, ImageBackground, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native"
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import RNFS from "react-native-fs"
import Ant from "react-native-vector-icons/AntDesign"
import { keepLocalCopy, pick, types } from '@react-native-documents/picker'
import { useCloudName, useSettings, useToken, useUser } from "../../store/useStore"
import { updateImg } from "../../apis/chat.api"
import { socket } from "../../apis/socket"

function TabToggle({ name, active, toggleTabActive, disabled }) {
    return (
        <View style={styles.tabToggles}>
            <View style={styles.routeIcon}>
                <Mci
                    size={24}
                    color="#aaa"
                    name={
                        name === "Chat" ? "chat" :
                            name === "Feed" ? "text" :
                                name === "Game" ? "gamepad-circle" :
                                    null
                    } />
                <Text>{name}</Text>
            </View>
            <Switch
                value={active}
                disabled={disabled}
                thumbColor={active ? "#fff" : "#f4f3f4"}
                trackColor={{
                    false: active ? "#767577" : "#E0E0E0",
                    true: active ? "#81b0ff" : "#BDBDBD",
                }}
                onValueChange={toggleTabActive}
            />
        </View>
    )
}

export default function ProfileScreen() {
    const { user } = useUser()
    const { cloudName } = useCloudName()
    const { setAccessToken } = useToken()
    const { profileImgUri, setProfileImgUri, chatTabActive, toggleChatTabActive, feedTabActive, toggleFeedTabActive, gameTabActive, toggleGameTabActive, tempTabActive, toggleTempTabActive } = useSettings()

    const [settingImage, setSettingImage] = useState(false)

    const selectImage = async () => {
        try {
            const image = await pick({
                mode: "import",
                type: [types.images]
            })
            setSettingImage(true)
            const success = await updateImg(image[0].uri, user._id, "profile_photo")
            if (success === 200) {
                const localCopy = await keepLocalCopy({
                    files: [{ uri: image[0].uri, fileName: "profile_photo" }],
                    destination: 'documentDirectory',
                });
                setProfileImgUri(localCopy[0].localUri)
            }
        } catch (err) {
            console.log(err)
        } finally {
            setSettingImage(false)
        }
    };

    const profilePhoto = async (filePath) => {
        try {
            const cleanPath = filePath.replace('file://', '');
            const fileExists = await RNFS.exists(cleanPath);
            if (fileExists) {
                return
            }
            setProfileImgUri(`https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${user._id}`)
        } catch (error) {
            console.log(error);
            setProfileImgUri(`https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${user._id}`)
        }
    };

    useEffect(() => {
        const loadProfileImg = async () => {
            await profilePhoto(profileImgUri)
        }
        loadProfileImg()
    }, []);

    return (
        <ScrollView>
            <ImageBackground source={{ uri: profileImgUri }} style={styles.headerView}>
                <Pressable onPress={selectImage} style={{ position: 'relative' }}>
                    <Image
                        source={{
                            uri: profileImgUri,
                            cache: "reload"
                        }}
                        style={styles.profileImg}
                    />
                    {settingImage && (
                        <ActivityIndicator
                            size="small"
                            color="#fff"
                            style={styles.imgIndicator}
                        />
                    )}
                </Pressable>
                <View style={{ marginTop: 6, rowGap: 8, width: "72%" }}>
                    <Text style={styles.userName}>{user.user_name}</Text>
                    <Text style={styles.userName}>{user.email}</Text>
                    <Text style={styles.userName}>{user.phone_number}</Text>
                    <Text numberOfLines={6} ellipsizeMode="tail" style={styles.bio}>{user.bio ?? "edit bio"}</Text>
                </View>
            </ImageBackground>

            {/* <View style={styles.theme}>
                <Text>Theme</Text>
                <Text>system default</Text>
            </View> */}

            <Text style={styles.titleText}>Tabs</Text>
            <View style={styles.togglesView}>
                <TabToggle name={"Chat"} active={chatTabActive} toggleTabActive={toggleChatTabActive} disabled={!feedTabActive && !gameTabActive} />
                <TabToggle name={"Feed"} active={feedTabActive} toggleTabActive={toggleFeedTabActive} disabled={!chatTabActive && !gameTabActive} />
                <TabToggle name={"Game"} active={gameTabActive} toggleTabActive={toggleGameTabActive} disabled={!chatTabActive && !feedTabActive} />
                {/* <TabToggle name={"temp"} active={tempTabActive} toggleTabActive={toggleTempTabActive} disabled={false} /> */}
            </View>
            <View style={styles.signOut}>
                <Ant name="logout" size={22} color="#f22" />
                <Text style={{ color: "#f22" }} onPress={() => { setAccessToken(""); socket.disconnect() }}>Log out</Text>
            </View>
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    bio: {
        fontSize: 12
    },
    headerView: {
        flexDirection: "row",
        columnGap: 4,
        borderBottomWidth: 0.5,
        borderBottomColor: "#ccc",
        padding: 4
    },
    imgIndicator: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: [{ translateX: -10 }, { translateY: -10 }],
    },
    profileImg: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: "#ccc"
    },
    routeIcon: {
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
    },
    signOut: {
        marginStart: 2,
        marginTop: 6,
        gap: 9,
        marginStart: 14,
        flexDirection: "row",
        alignItems: "center",
    },
    tabToggles: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    theme: {
        flexDirection: "row",
        justifyContent: "space-between",
        padding: 8,
        paddingVertical: 16,
        borderBottomWidth: 0.5,
        borderColor: "#ccc"
    },
    titleText: {
        marginStart: 8,
        padding: 0,
        fontSize: 20,
        marginTop: 8
    },
    togglesView: {
        backgroundColor: "#ccc",
        borderRadius: 16,
        margin: 8,
        marginTop: 0,
        padding: 8,
        paddingHorizontal: 10,
        rowGap: 10,

        backgroundColor: '#ffffff',
        shadowColor: '#66b',
        shadowOpacity: 0.08,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
    },
    userName: {
        fontWeight: "800"
    }
})