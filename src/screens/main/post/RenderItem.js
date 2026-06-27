import React, { } from "react"
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { url } from '../../../apis/socket';
import { likePost } from "../../../apis/post.api";
import { postDate } from '../../../../utils/dateFormats';
import MemoizedImage from "./MemoizedImage";

const POST_URL = url + "/post"

const formatCounts = (num) => {
    if (!num) return 0;
    return new Intl.NumberFormat('en', {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(num);
}

const RenderItem = ({ item, index, navigation, handlePress, userId }) => {
    return (
        <View style={styles.renderItem}>
            {!userId && <View style={styles.reelHeader}>
                <TouchableOpacity activeOpacity={0.7} onPress={() => { navigation.navigate("profile", { userId: item.creator_id, userName: item.creator_name }) }} >
                    <Image source={{ uri: `${POST_URL}/sector_img/${item.creator_id}.jpg` }} style={styles.profileImg} />
                </TouchableOpacity>
                <View style={styles.userNameView}>
                    <Text style={styles.userName}>{item.creator_name}</Text>
                    <Text style={{ fontSize: 10 }}>{postDate(item._id)} <Text style={{ color: "#6eafb2", fontStyle: "italic" }}></Text></Text>
                </View>
                <View style={{ flexDirection: "row", columnGap: 12, marginBottom: "auto" }}>
                    <TouchableOpacity style={{ marginEnd: 4 }} onPress={() => { handlePress(item, index); }}>
                        <Text style={styles.tripleDots}>...</Text>
                    </TouchableOpacity>
                </View>
            </View>}
            {item.text && <View>
                <Text selectable style={styles.note} onPress={() => { navigation.push("comments", item) }}>{item.text}</Text>
            </View>}
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 3, marginHorizontal: 3, gap: 1 }}>
                {item.pictureFile?.map((i, index) => (
                    <MemoizedImage key={i}
                        index={index}
                        images={item.pictureFile}
                        uri={i}
                    />
                ))}
            </View>

            <View style={styles.footer}>
                <View style={styles.footerIcon}>
                    <TouchableOpacity onPress={() => { likePost(item._id) }}>
                        <Mci name="heart-outline" size={20} color="#ccc" />
                    </TouchableOpacity>
                    <Text style={{ fontSize: 12 }}>{formatCounts(item.noOfLikes)}</Text>
                </View>
                <View style={styles.footerIcon}>
                    <TouchableOpacity onPress={() => { navigation.push("comments", item) }}>
                        <Mci name="chat-outline" size={20} color="#ccc" />
                    </TouchableOpacity>
                    <Text style={{ fontSize: 12 }}>{formatCounts(item.noOfComments)}</Text>
                </View>
                <View style={styles.footerIcon}>
                    <TouchableOpacity>
                        <Mci name="share-outline" size={20} color="#ccc" />
                    </TouchableOpacity>
                    <Text style={{ fontSize: 12 }}>1M</Text>
                </View>
                <View style={styles.footerIcon}>
                    <TouchableOpacity>
                        <Mci name="book-outline" size={20} color="#ccc" />
                    </TouchableOpacity>
                    <Text style={{ fontSize: 12 }}>2.8k</Text>
                </View>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    footer: {
        width: '100%',
        paddingVertical: 12,
        paddingHorizontal: 4,
        flexDirection: "row",
        alignSelf: "center",
        justifyContent: "space-between"
    },
    footerIcon: {
        alignItems: "center",
    },
    note: {
        fontSize: 13,
        fontWeight: 500,
        lineHeight: 18,
        letterSpacing: 0.2,
        marginTop: 2,
        marginStart: 4,
        color: "#222",
    },
    profileImg: {
        width: 40,
        height: 40,
        borderRadius: 25,
        backgroundColor: "#ccc",
        marginEnd: 6
    },
    reelHeader: {
        flexDirection: "row",
        width: "100%",
        paddingVertical: 4,
        borderBottomWidth: 0.5,
        borderBottomColor: "#ccc",
    },
    renderItem: {
        marginHorizontal: 4,
        marginBottom: 10,
        borderRadius: 2,
        backgroundColor: "#fff",
    },
    tripleDots: {
        fontSize: 26,
        marginTop: -15,
        color: "#333"
    },
    userName: {
        fontWeight: 500,
        fontSize: 14
    },
    userNameView: {
        marginEnd: "auto",
        flexDirection: "column",
    }
});


export default RenderItem