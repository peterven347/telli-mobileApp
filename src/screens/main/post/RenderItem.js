import React, { } from "react"
import { Alert, Image, Pressable, Share, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { POST_URL, useLikeComment, useLikePost } from "../../../apis/post.api";
import { postDate } from '../../../utils/dateFormats';
import { useCloudName } from "../../../store/useStore";
import MemoizedImage from "./MemoizedImage";
import ParsedText from "../../../components/ParsedText";

const formatCounts = (num) => {
    if (!num) return 0;
    return new Intl.NumberFormat('en', {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(num);
}

const RenderItem = ({ item, index, parent_post_id, navigation, handlePress, userId }) => {
    const { mutate } = parent_post_id ? useLikeComment({ postId: parent_post_id }) : useLikePost()
    const { cloudName } = useCloudName()
    return (
        <View style={styles.renderItem}>
            {!userId && <View style={styles.reelHeader}>
                <TouchableOpacity activeOpacity={0.7} onPress={() => { navigation.navigate("profile", { userId: item.creator_id, userName: item.creator_name }) }} >
                    <Image source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${item.creator_id}` }} style={styles.profileImg} />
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
            {item.text &&
                <ParsedText text={item.text} onMentionPress={(e) => { navigation.navigate("profile", { userName: e }) }} />
                // <View>
                //     <Text selectable style={styles.note} onPress={() => { navigation.push("comments", item) }}>{item.text}</Text>
                // </View>
            }
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 3, marginHorizontal: 3, gap: 1 }}>
                {item.images?.map((i, index) => (
                    <MemoizedImage key={i}
                        mediaIndex={index}
                        media={item.images.map(i => ({ uri: `https://res.cloudinary.com/${cloudName}/image/upload/posts/${item._id}-${i}` }))}
                        uri={`${item._id}-${i}`}
                        navigation={navigation}
                    />
                ))}
            </View>

            <View style={styles.footer}>
                <View style={{ flexDirection: "row", columnGap: "20%" }}>
                    <Pressable style={styles.footerIcon} onPress={() => { mutate(item._id) }}>
                        {
                            item.isLiked ?
                                <Mci name="heart" size={20} color="#f44" /> :
                                <Mci name="heart-outline" size={20} color="#ccc" />
                        }
                        <Text style={{ fontSize: 12 }}>{formatCounts(item.likesCount)}</Text>
                    </Pressable>
                    <View style={styles.footerIcon}>
                        <TouchableOpacity onPress={() => { navigation.navigate("textBoard", { postId: item._id, isForAComment: !!parent_post_id }) }}>
                            {/* <TouchableOpacity onPress={() => { navigation.push("comments", item) }}> */}
                            <Mci name="chat-outline" size={20} color="#ccc" />
                        </TouchableOpacity>
                        <Text style={{ fontSize: 12 }}>{formatCounts(item.commentsCount)}</Text>
                    </View>
                </View>
                <View style={[styles.footerIcon, { minWidth: "auto" }]}>
                    <TouchableOpacity onPress={() => { Share.share({ message: `${POST_URL}/posts/${item._id}` }) }}>
                        <Mci name="share-outline" size={20} color="#ccc" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    footer: {
        width: '100%',
        paddingTop: 12,
        paddingBottom: 4,
        paddingHorizontal: 4,
        flexDirection: "row",
        alignSelf: "center",
        justifyContent: "space-between"
    },
    footerIcon: {
        alignItems: "center",
        flexDirection: "row",
        columnGap: 6,
        minWidth: "12%"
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
        // borderBottomWidth: 0.5,
        borderBottomColor: "#ccc",
    },
    renderItem: {
        marginHorizontal: 4,
        marginBottom: 3,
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
        fontSize: 14,
        //marginStart: -1
    },
    userNameView: {
        marginEnd: "auto",
        flexDirection: "column",
    }
});


export default RenderItem