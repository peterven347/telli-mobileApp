import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSnackBar } from "../store/useStore";

export default function ToastView() {
    const { snackBar } = useSnackBar();

    const translateY = useRef(new Animated.Value(40)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (snackBar.visible) {
            setVisible(true);

            Animated.parallel([
                Animated.timing(translateY, {
                    toValue: 0,
                    duration: 250,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 250,
                    useNativeDriver: true,
                }),
            ]).start();
        } else if (visible) {
            Animated.parallel([
                Animated.timing(translateY, {
                    toValue: 40,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start(() => setVisible(false));
        }
    }, [snackBar.visible]);

    if (!visible) return null;

    return (
        <View pointerEvents="none" style={styles.container}>
            <Animated.View
                style={[
                    styles.toast,
                    snackBar.type === "error" && styles.error,
                    snackBar.type === "success" && styles.success,
                    {
                        opacity,
                        transform: [{ translateY }],
                    },
                ]}
            >
                <Text style={styles.text}>{snackBar.text}</Text>
            </Animated.View>
        </View>
    );

}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        bottom: 60,
        left: 0,
        right: 0,
        alignItems: "center",
    },
    toast: {
        maxWidth: "85%",
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: "#222",

        // Shadow (iOS)
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },

        // Elevation (Android)
        elevation: 6,
    },

    text: {
        color: "#fff",
        fontSize: 14,
        textAlign: "center",
    },

    success: {
        backgroundColor: "#2e7d32",
    },

    error: {
        backgroundColor: "#c62828",
    },

});
