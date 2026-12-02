import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, BackHandler, FlatList, StyleSheet, Text } from "react-native"
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import Skeleton from 'react-native-reanimated-skeleton';
import RenderItem from "./RenderItem"
import { Easing } from 'react-native-reanimated';
import { useDeletePost } from "../../../apis/post.api";
import { useUser } from "../../../store/useStore";

const FlatListandBottomSheet = ({ navigation, route, query, parent_post_id }) => {
    const flatListRef = useRef(null);
    const indexRef = useRef(null);
    const bottomSheetRef = useRef(null);

    const [pressedPost, setPressedPost] = useState({})
    const { mutate: deletePostMutation } = useDeletePost(pressedPost.post_id)
    const userId = useUser.getState().user._id

    const debounce = (func, delay) => {
        let timeoutId = null;
        return function (...args) {
            if (timeoutId) clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                func(...args);
            }, delay);
        };
    };

    const { data, error, fetchNextPage, status, hasNextPage, isFetchingNextPage } = query

    const loadMore = useCallback(
        debounce(() => {
            if (hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
            }
        }, 300),
        [hasNextPage, isFetchingNextPage, fetchNextPage]
    );

    const handleSheetChanges = useCallback((index) => {
        indexRef.current = index;
    }, []);

    const showBottomSheet = () => {
        bottomSheetRef.current.snapToIndex(1, {
            duration: 200,
            easing: Easing.out(Easing.ease)
        })
    };

    const handlePress = (i, index) => {
        setPressedPost({ post_id: i._id, creator_id: i.creator_id })
        flatListRef.current.scrollToIndex({ index, animated: true });
        showBottomSheet()
    };

    const deletePost = () => {
        deletePostMutation(pressedPost.post_id, {
            onSuccess: () => {
                bottomSheetRef.current.close()
            }
        })
    }

    const fn = () => {
    }

    const renderBackdrop = useCallback(
        (props) => (
            <BottomSheetBackdrop
                {...props}
                disappearsOnIndex={-1}
                appearsOnIndex={0}
                opacity={0.1}
            />
        ), []);

    useEffect(() => {
        const backAction = () => {
            if (indexRef.current == 1) {
                bottomSheetRef.current?.close();
                return true;
            }
            return false;
        };

        const backHandler = BackHandler.addEventListener(
            'hardwareBackPress', backAction
        );

        return () => backHandler.remove();
    }, []);

    const renderSkeletonRow = () => (
        <Skeleton
            isLoading
            containerStyle={{ alignItems: 'flex-start', }}
            layout={[
                { key: 'avatar', width: 50, height: 50, borderRadius: 25, marginRight: 12 },
                {
                    key: 'text',
                    children: [
                        { key: 'title', width: 140, height: 16, marginBottom: 6 },
                        { key: 'subtitle', width: 100, height: 12 },
                    ],
                },
            ]}
        />
    );
    return (
        <>
            <FlatList
                ref={flatListRef}
                data={data?.pages.flatMap(page => (page.posts ?? page.comments) || []) || []}
                keyExtractor={(item) => item._id}
                renderItem={({ item, index }) =>
                    <RenderItem
                        item={item}
                        index={index}
                        parent_post_id={parent_post_id}
                        navigation={navigation}
                        handlePress={handlePress}
                    />}
                showsVerticalScrollIndicator={false}
                onEndReached={loadMore}
                removeClippedSubviews={false}
                ListFooterComponent={() =>
                    isFetchingNextPage ? <ActivityIndicator size="small" /> : null
                }
                // ListEmptyComponent={renderSkeletonRow}
                contentContainerStyle={{ paddingBottom: 70, marginBottom: 50 }}
            />
            <BottomSheet
                ref={bottomSheetRef}
                index={-1}
                enableContentPanningGesture={false}
                snapPoints={['50%']}
                handleIndicatorStyle={{ backgroundColor: "#66b" }}
                enableOverDrag={false}
                backdropComponent={renderBackdrop}
                opacity={0.2}
                onChange={handleSheetChanges}
                backgroundStyle={{ borderTopLeftRadius: 30, borderTopRightRadius: 30, }}
            >
                <BottomSheetView style={styles.bottomSheetView}>
                    {pressedPost.creator_id === userId && <Text onPress={deletePost}>Delete Post</Text>}
                    {pressedPost.creator_id !== userId && <Text onPress={fn}>Follow</Text>}
                    {pressedPost.creator_id !== userId && <Text onPress={fn}>Block</Text>}
                    {pressedPost.creator_id !== userId && <Text onPress={fn}>Report</Text>}
                    {pressedPost.creator_id !== userId && <Text onPress={fn}>Turn on notification</Text>}
                </BottomSheetView>
            </BottomSheet></>
    )
}

const styles = StyleSheet.create({
    bottomSheetView: {
        padding: 8,
        paddingTop: 16,
        // backgroundColor: 'red'
    },
    sendButton: {
        marginLeft: 8,
        borderRadius: 24,
        paddingHorizontal: 26,
        paddingVertical: 1,
        backgroundColor: '#66b',
        justifyContent: 'center',
    },
    top: {
        flexDirection: 'row',
        padding: 4,
        marginBottom: 1,
        backgroundColor: '#fff',
    },
    topIcons: {
        flex: 1,
        paddingStart: 4,
        columnGap: 44,
        flexDirection: "row",
        alignItems: "center",
    }
});

export default FlatListandBottomSheet