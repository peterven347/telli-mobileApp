import React, { useCallback } from "react";
import { Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { url } from '../../../apis/socket';
import { postDate } from "../../../utils/dateFormats";
import { useCloudName } from "../../../store/useStore";
import { useInfiniteComments, useInfinitePosts, useLikeComment, useLikePost } from "../../../apis/post.api";
import FlatListandBottomSheet from "./FlatListandBottomSheet";
import MemoizedImage from "./MemoizedImage";

const POST_URL = url + "/post"

const formatCounts = (num) => {
    if (!num) return 0;
    return new Intl.NumberFormat('en', {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(num);
};

export default function Comments({ navigation, route }) {
    const { cloudName } = useCloudName()
    // console.log(route.params)
    const { mutate } = route.params.parent_post_id ? useLikeComment({ commentId: route.params._id }) : useLikePost()

    const commentsQuery = useInfiniteComments({
        postId: route.params._id,
        enabled: true,
    });

    const commentAsPostQuery = useInfiniteComments({
        postId: route.params.parent_post_id,
        enabled: !!route.params.parent_post_id,
    });

    const postsQuery = useInfinitePosts({
        enabled: !route.params.parent_post_id,
    });

    const pageQuery = route.params.parent_post_id ? commentAsPostQuery : postsQuery;
    const { data } = pageQuery
    const post = data?.pages?.flatMap(page => (route.params.parent_post_id ? page.comments : page.posts) || [])?.find(p => p._id === route.params._id) || {};

    return (
        <View style={[styles.post, {}]}>
            <View style={{ backgroundColor: "#fff", paddingHorizontal: 2, borderBottomColor: "#ccc", borderBottomWidth: 3 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 10 }}>
                    <Mci name="arrow-left-thin" size={28} onPress={() => { navigation.pop() }} />
                    <Mci name="close" size={26} onPress={() => { navigation.popToTop() }} />
                </View>
                <View style={styles.reelHeader}>
                    <TouchableOpacity activeOpacity={0.7} onPress={() => { navigation.navigate("profile", { userId: post.creator_id, userName: post.creator_name }) }} >
                        <Image source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${post.creator_id}` }} style={styles.profileImg} />
                    </TouchableOpacity>
                    <View style={styles.userNameView}>
                        <Text style={styles.userName}>{post.creator_name}</Text>
                        <Text style={{ fontSize: 10 }}>{postDate(post._id)} <Text style={{ color: "#6eafb2", fontStyle: "italic" }}></Text></Text>
                    </View>
                    <View style={{ flexDirection: "row", columnGap: 12, marginBottom: "auto" }}>
                        <TouchableOpacity style={{ marginEnd: 4 }} onPress={() => { }}>
                            <Text style={styles.tripleDots}>...</Text>
                        </TouchableOpacity>
                    </View>
                </View>
                {post.text && <View>
                    <Text selectable style={styles.note}>{post.text}</Text>
                </View>}
                <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 3, marginHorizontal: 3, gap: 1 }}>
                    {post.images?.map((i, index) => (
                        <MemoizedImage key={i}
                            mediaIndex={index}
                            media={post.images.map(i => ({ uri: `https://res.cloudinary.com/${cloudName}/image/upload/posts/${post._id}-${i}` }))}
                            uri={`${post._id}-${i}`}
                            navigation={navigation}
                        />
                    ))}
                </View>

                <View style={styles.footer}>
                    <View style={{ flexDirection: "row", columnGap: "25%" }}>
                        <Pressable style={styles.footerIcon} onPress={() => { mutate(post._id) }}>
                            {
                                post.isLiked ?
                                    <Mci name="heart" size={20} color="#f44" /> :
                                    <Mci name="heart-outline" size={20} color="#ccc" />
                            }
                            <Text style={{ fontSize: 12 }}>{formatCounts(post.likesCount)}</Text>
                        </Pressable>
                        <View style={styles.footerIcon}>
                            <TouchableOpacity onPress={() => { navigation.navigate("textBoard", { postId: post._id, isForAComment: !!route.params.parent_post_id }) }}>
                                <Mci name="chat-outline" size={20} color="#ccc" />
                            </TouchableOpacity>
                            <Text style={{ fontSize: 12 }}>{formatCounts(post.commentsCount)}</Text>
                        </View>
                    </View>
                <View style={[styles.footerIcon, { minWidth: "auto" }]}>
                        <TouchableOpacity onPress={() => { Share.share({ message: "fgh" }) }}>
                            <Mci name="share-outline" size={20} color="#ccc" />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>


            <View style={{ paddingHorizontal: 8, backgroundColor: "#ccc", flex: 1 }}>
                <FlatListandBottomSheet navigation={navigation} route={route} query={commentsQuery} parent_post_id={route.params._id} />
            </View>
            <Text
                style={styles.commentButton}
                onPress={() => { navigation.navigate("textBoard", { postId: post._id, isForAComment: !!route.params.parent_post_id }) }}>
                post a comment
            </Text>
        </View >
    )
}

const styles = StyleSheet.create({
    commentButton: {
        width: "25%",
        height: 23,
        borderRadius: 8,
        color: "#fefefe",
        backgroundColor: "#66b",
        textAlign: "center",
        textAlignVertical: "center",
        position: "absolute",
        bottom: 70,
        right: 18
    },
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
    post: {
        flex: 1,
        // marginHorizontal: 4,
        // marginBottom: 54,
        borderRadius: 2,
        backgroundColor: "#fff",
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
})