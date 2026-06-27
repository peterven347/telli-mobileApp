import React, { useCallback, useEffect, useRef } from "react";
import { ActivityIndicator, BackHandler, FlatList, StyleSheet, Text } from "react-native"
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
// import { useInfiniteComments, useInfinitePosts, useInfiniteUserPosts } from "../../../apis/post.api";
import RenderItem from "./RenderItem"

import { Easing } from 'react-native-reanimated';
import { usePostData } from "../../../store/useStore";

const FlatListandBottomSheet = ({ navigation, route, query }) => {
    const { setImages, setCurrentIndex, setModalVisible } = usePostData()
    const flatListRef = useRef(null);
    const indexRef = useRef(null);
    const bottomSheetRef = useRef(null);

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

    const handlePress = (item, index) => {
        flatListRef.current.scrollToIndex({ index, animated: true });
        showBottomSheet()
    };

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

    return (
        <>
            <FlatList
                ref={flatListRef}
                data={data?.pages.flatMap(page => (route.name === "frontPage" ? page.posts : page.comments) || []) || []}
                keyExtractor={(item) => item._id}
                renderItem={({ item, index }) =>
                    <RenderItem
                        item={item}
                        index={index}
                        navigation={navigation}
                        setModalVisible={setModalVisible}
                        setImages={setImages}
                        setCurrentIndex={setCurrentIndex}
                        handlePress={handlePress}
                    />}
                showsVerticalScrollIndicator={false}
                onEndReached={loadMore}
                removeClippedSubviews={false}
                ListFooterComponent={() =>
                    isFetchingNextPage ? <ActivityIndicator size="small" /> : null
                }
                contentContainerStyle={{ paddingBottom: 70, marginBottom: 50 }}
            />
            <BottomSheet
                ref={bottomSheetRef}
                index={-1}
                enableContentPanningGesture={false}
                snapPoints={['55%']}
                handleIndicatorStyle={{ backgroundColor: "#66b" }}
                enableOverDrag={false}
                backdropComponent={renderBackdrop}
                opacity={0.2}
                onChange={handleSheetChanges}
                backgroundStyle={{ borderTopLeftRadius: 20, borderTopRightRadius: 20, }}
            >
                <BottomSheetView style={styles.bottomSheetView}>
                    <Text></Text>
                </BottomSheetView>
            </BottomSheet></>
    )
}

const styles = StyleSheet.create({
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