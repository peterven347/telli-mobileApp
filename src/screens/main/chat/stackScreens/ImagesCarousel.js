import React, { useEffect, useRef, useState, useCallback, memo } from 'react'
import Zoom from 'react-native-zoom-reanimated'
import Animated, { useSharedValue, useAnimatedStyle, withSpring, interpolate, Extrapolation } from 'react-native-reanimated'
import { View, FlatList, Dimensions, StyleSheet } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import { scheduleOnRN } from 'react-native-worklets'
import { VideoView, useEvent, useVideoPlayer } from 'react-native-video';
import { useAudio } from '../../../../store/useStore'

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window')

const isVideoUri = (uri = '') => {
    return /\.(mp4|mkv|mov|m4v|webm)$/i.test(uri)
}

const PictureItem = memo(function PictureItem({ media, flatListRef, onDismiss }) {
    const translateY = useSharedValue(0)
    const opacity = useSharedValue(1)

    const dismissGesture = usePanGesture({
        activeOffsetY: ([-10, 10]),
        failOffsetX: ([-15, 15]),
        onUpdate: ((event) => {
            translateY.value = event.translationY
            opacity.value = interpolate(
                Math.abs(event.translationY),
                [0, SCREEN_HEIGHT * 0.4],
                [1, 0.4],
                Extrapolation.CLAMP
            )
        }),
        onDeactivate: ((event) => {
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
    const currAudioId = useAudio((s) => s.currAudioId)
    const setCurrAudioId = useAudio((s) => s.setCurrAudioId)

    const player = useVideoPlayer(
        { uri: media.uri || media.localUri },
        (_player) => {
            // _player.play();
        }
    );

    const onPausePlay = async () => {
        try {
            // if (soundRef) {
            if (currAudioId) {
                console.log(soundRef)
                await soundRef?.pausePlayer()
            }
            setCurrAudioId('')
        } catch (error) {
            console.error('Failed to stop playback:', error)
        }
    }

    // const stopAudioIfPlaying = useCallback(() => {
    //     if (isCurrentAudio) {
    //         const { currAudio, setCurrAudioId } = useAudio.getState();
    //         setCurrAudioId("");
    //         currAudio?.pausePlayer();
    //     }
    // }, [isCurrentAudio]);



    useEvent(player, 'onPlaybackStateChange', (e) => {
        if (e.isPlaying) {
            onPausePlay()
        }
    });

    useEffect(() => {
        if (isActive) {
            player.play();
        } else {
            player.pause();
        }

    }, [isActive]);

    return (
        <VideoView
            // style={styles.slide}
            style={styles.media}
            ref={videoViewRef}
            player={player}
            controls
            enterPictureInPictureOnLeave={true}
            resizeMode="contain"
        />
    )
})

const RenderItem = memo(function RenderItem({ item, isActive, flatListRef, onDismiss }) {

    if (isVideoUri(item.uri || item.localUri)) {
        return <VideoItem media={item} isActive={isActive} />
    }
    return <PictureItem media={item} flatListRef={flatListRef} onDismiss={onDismiss} />
})


export default function ImagesCarousel({ navigation, route }) {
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
                isActive={index === currentIndex}
                flatListRef={flatListRef}
                onDismiss={onDismiss}
            />
        ),
        [currentIndex]
    )

    return (
        <View style={styles.root}>
            <Animated.View style={styles.container}>
                <View style={{ flex: 1, backgroundColor: '#000' }}>
                    <FlatList
                        ref={flatListRef}
                        data={media || []}
                        keyExtractor={(item, _) => item.uri || item.localUri}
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
        </View>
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