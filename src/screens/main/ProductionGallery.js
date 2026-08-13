import React, { useRef } from 'react';
import { FlatList, StyleSheet, Dimensions, Modal } from 'react-native';
// import { FlashList } from '@shopify/flash-list';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    runOnJS,
    interpolate,
    Extrapolation,
    SharedTransition,
    withTiming
} from 'react-native-reanimated';
import Zoom from 'react-native-zoom-reanimated';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');


export default function ProductionGallery({ visible, data, initialIndex, onDismiss }) {
    const customTransition = undefined;
    // const flashListRef = useRef<FlashList<GalleryImage>>(null);
    const flashListRef = useRef(null);
    const translateY = useSharedValue(0);
    const opacity = useSharedValue(1);

    // Swipe-to-Dismiss Gesture
    const dismissGesture = Gesture.Pan()
        .onUpdate((event) => {
            translateY.value = event.translationY;
            opacity.value = interpolate(
                Math.abs(event.translationY),
                [0, SCREEN_HEIGHT * 0.3],
                [1, 0.0],
                Extrapolation.CLAMP
            );
        })
        .onEnd((event) => {
            if (Math.abs(event.velocityY) > 800 || Math.abs(translateY.value) > SCREEN_HEIGHT * 0.2) {
                // Fly out to dismiss
                translateY.value = withTiming(event.translationY > 0 ? SCREEN_HEIGHT : -SCREEN_HEIGHT, { duration: 200 }, () => {
                    runOnJS(onDismiss)();
                    // Reset values cleanly after closure context finishes execution
                    translateY.value = 0;
                    opacity.value = 1;
                });
            } else {
                // Snap back to grid center
                translateY.value = withSpring(0);
                opacity.value = withSpring(1);
            }
        });

    const containerAnimatedStyle = useAnimatedStyle(() => ({
        backgroundColor: `rgba(0, 0, 0, ${opacity.value})`,
    }));

    const renderItem = ({ item }) => {
        return (
            <GestureDetector gesture={dismissGesture}>
                <Animated.View style={styles.slideWrapper}>
                        <Zoom parentScrollRef={flashListRef} style={styles.zoomContainer}>
                        <Animated.Image
                            source={{ uri: item.uri }}
                            // Attaching the identical dynamic tag creates the shared transition mapping binding
                            sharedTransitionTag={`image-${item.id}`}
                            sharedTransitionStyle={customTransition}
                            style={[
                                styles.image,
                                // useAnimatedStyle(() => ({
                                //     transform: [{ translateY: translateY.value }],
                                // }))
                            ]}
                            resizeMode="contain"
                        />
                    </Zoom>
                </Animated.View>
            </GestureDetector>
        );
    };

    return (
        <Modal visible={visible} transparent animationType="none" onRequestClose={onDismiss}>
            <GestureHandlerRootView style={styles.root}>
                <Animated.View style={[styles.container, containerAnimatedStyle]}>
                    <FlatList
                        ref={flashListRef}
                        data={data}
                        renderItem={renderItem}
                        // estimatedItemSize={SCREEN_WIDTH}
                        // initialScrollIndex={initialIndex}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        keyExtractor={(item) => item.id}
                    />
                </Animated.View>
            </GestureHandlerRootView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    container: { flex: 1 },
    slideWrapper: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, justifyContent: 'center', alignItems: 'center' },
    zoomContainer: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT },
    image: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.7 },
});
