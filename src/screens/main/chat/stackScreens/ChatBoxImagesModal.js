import React, { useEffect, useRef, useState, useCallback, memo } from 'react'
import Zoom from 'react-native-zoom-reanimated'
import Animated, { useSharedValue, useAnimatedStyle, withSpring, interpolate, Extrapolation } from 'react-native-reanimated'
import { BackHandler, Modal, View, Text, FlatList, Dimensions, StyleSheet } from 'react-native'
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler'
import { scheduleOnRN } from 'react-native-worklets'
import { VideoView, useEvent, useVideoPlayer } from 'react-native-video';
import { useAudio, useChatImages } from '../../../../store/useStore'

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window')

const isVideoUri = (uri = '') => {
    return /\.(mp4|mkv|mov|m4v|webm)$/i.test(uri)
}

const PictureItem = memo(function PictureItem({ media, flatListRef, onDismiss }) {
    const translateY = useSharedValue(0)
    const opacity = useSharedValue(1)

    const dismissGesture = Gesture.Pan()
        .activeOffsetY([-10, 10])
        .failOffsetX([-15, 15])
        .onUpdate((event) => {
            translateY.value = event.translationY
            opacity.value = interpolate(
                Math.abs(event.translationY),
                [0, SCREEN_HEIGHT * 0.4],
                [1, 0.4],
                Extrapolation.CLAMP
            )
        })
        .onEnd((event) => {
            if (Math.abs(event.velocityY) > 800 || Math.abs(translateY.value) > SCREEN_HEIGHT * 0.25) {
                translateY.value = withSpring(
                    event.translationY > 0 ? SCREEN_HEIGHT : -SCREEN_HEIGHT,
                    { velocity: event.velocityY },
                    () => {
                        if (onDismiss) scheduleOnRN(onDismiss)
                    }
                )
            } else {
                translateY.value = withSpring(0)
                opacity.value = withSpring(1)
            }
        })

    const imageAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value }],
    }))

    return (
        <GestureDetector gesture={dismissGesture}>
            <Animated.View style={styles.slideWrapper}>
                <Zoom parentScrollRef={flatListRef} style={styles.zoomContainer}>
                    <Animated.Image
                        source={{ uri: media.uri || media.sourceUri }}
                        style={[styles.image, imageAnimatedStyle]}
                        resizeMode="contain"
                    />
                </Zoom>
            </Animated.View>
        </GestureDetector>
    )
})

const VideoItem = memo(function VideoItem({ media, isActive }) {
    const videoViewRef = useRef(null)
    const soundRef = useAudio((s) => s.soundRef)
    const setCurrAudioId = useAudio((s) => s.setCurrAudioId)

    const player = useVideoPlayer(
        { uri: media.uri || media.localUri },
        (_player) => {
            // _player.play();
        }
    );

    const onPausePlay = async () => {
        try {
            await soundRef?.pausePlayer()
            setCurrAudioId('')
        } catch (error) {
            console.error('Failed to stop playback:', error)
        }
    }

    useEvent(player, 'onPlaybackStateChange', (e) => {
        if (e.isPlaying) onPausePlay()
    });

    useEffect(() => {
        if (isActive) {
            player.play();
        } else {
            player.pause();
        }
    }, [isActive, player]);

    // useEffect(() => {
    //     if (videoViewRef.current?.canEnterPictureInPicture()) {
    //         videoViewRef.current.enterPictureInPicture();
    //     }
    // }, []);

    return (
        <VideoView style={styles.slide}
            ref={videoViewRef}
            player={player}
            style={styles.media}
            controls
            enterPictureInPictureOnLeave={true}
            resizeMode="contain"
        />
    )
})

const RenderItem = memo(function RenderItem({ item, index, currentIndex, flatListRef, onDismiss }) {
    const isActive = index === currentIndex

    if (isVideoUri(item.uri || item.localUri)) {
        return <VideoItem media={item} isActive={isActive} />
    }
    return <PictureItem media={item} flatListRef={flatListRef} onDismiss={onDismiss} />
})


export default function ChatBoxImagesModal({ navigation, route }) {
    const { media, mediaIndex } = route.params
    const [currentIndex, setCurrentIndex] = useState(mediaIndex || 0)
    const flatListRef = useRef(null)

    const onDismiss = useCallback(() => navigation.pop(), [true])

    const onViewableItemsChanged = useRef(({ viewableItems }) => {
        if (viewableItems.length > 0) {
            setCurrentIndex(viewableItems[0].index ?? 0)
        }
    }).current

    const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 80 }).current

    const getItemLayout = useCallback(
        (_, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
        }),
        []
    )

    const renderItem = useCallback(
        ({ item, index }) => (
            <RenderItem
                item={item}
                index={index}
                currentIndex={currentIndex}
                flatListRef={flatListRef}
                onDismiss={onDismiss}
            />
        ),
        [currentIndex, onDismiss]
    )

    return (
        <GestureHandlerRootView style={styles.root}>
            <Animated.View style={styles.container}>
                <View style={{ flex: 1, backgroundColor: '#000' }}>
                    <FlatList
                        ref={flatListRef}
                        data={media || []}
                        keyExtractor={(item, _) => item.sourceUri || item.uri}
                        // keyExtractor={keyExtractor}
                        renderItem={renderItem}
                        horizontal
                        pagingEnabled
                        initialScrollIndex={currentIndex}
                        getItemLayout={getItemLayout}
                        onViewableItemsChanged={onViewableItemsChanged}
                        viewabilityConfig={viewabilityConfig}
                        showsHorizontalScrollIndicator={false}
                    />
                </View>
            </Animated.View>
        </GestureHandlerRootView>
    )
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    slide: {
        width: SCREEN_WIDTH,
        justifyContent: 'center',
        alignItems: 'center',
    },
    slideWrapper: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT,
        justifyContent: 'center',
        alignItems: 'center',
    },
    zoomContainer: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT,
    },
    media: {
        width: SCREEN_WIDTH,
        height: '100%',
    },
    container: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT,
    },
})