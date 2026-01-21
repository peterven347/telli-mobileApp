import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import {
    Gesture,
    GestureDetector,
    GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
} from "react-native-reanimated";

const { width, height } = Dimensions.get("window");

const BOX_SIZE = 120;

const MIN_X = 40;
const MIN_Y = 100;
const MAX_X = width - BOX_SIZE - 40;
const MAX_Y = height - BOX_SIZE - 100;

const clamp = (value, min, max) => {
    "worklet";
    return Math.min(Math.max(value, min), max);
};

export default function App() {
    const translateX = useSharedValue(width / 3);
    const translateY = useSharedValue(height / 3);

    const startX = useSharedValue(0);
    const startY = useSharedValue(0);

    const panGesture = Gesture.Pan()
        .onBegin(() => {
            startX.value = translateX.value;
            startY.value = translateY.value;
        })
        .onUpdate((e) => {
            // Free drag (no limits here)
            translateX.value = startX.value + e.translationX;
            translateY.value = startY.value + e.translationY;
        })
        .onEnd(() => {
            // Snap back to bounds
            translateX.value = withSpring(
                clamp(translateX.value, MIN_X, MAX_X),
                // { damping: 15, stiffness: 150 }
            );

            translateY.value = withSpring(
                clamp(translateY.value, MIN_Y, MAX_Y),
                // { damping: 15, stiffness: 150 }
            );
        });

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
        ],
    }));

    return (
        <GestureHandlerRootView style={styles.container}>
            <View style={styles.background} />
            <GestureDetector gesture={panGesture}>
                <Animated.View style={[styles.box, animatedStyle]} />
            </GestureDetector>
        </GestureHandlerRootView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    background: {
        flex: 1,
        backgroundColor: "#1e90ff",
    },
    box: {
        position: "absolute",
        width: BOX_SIZE,
        height: BOX_SIZE,
        backgroundColor: "#ff6347",
        borderRadius: 14,
    },
});
