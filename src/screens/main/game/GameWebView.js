import React, { useEffect } from "react";
import { ActivityIndicator, Alert, Image, ImageBackground, Modal, StatusBar, StyleSheet, Text, useWindowDimensions, View, } from "react-native";
import { WebView } from "react-native-webview";
import Orientation from "react-native-orientation-locker";
import { Portal } from "react-native-paper";

export default function GameWebView({ navigation, route }) {
    const { width, height } = useWindowDimensions()
    useEffect(() => {
        StatusBar.setHidden(true);
        return () => {
            StatusBar.setHidden(false);
        };
    }, []);

    // useEffect(() => {
    //     Orientation.lockToLandscape();
    //     return () => {
    //         Orientation.unlockAllOrientations();
    //     };
    // }, []);
    //https://www.mo4tech.com/react-native-modal-component-android-overrides-the-status-bar.html

    return (
        <Portal onRequestClose={() => navigation.goBack()}>
            <WebView
                style={{ flex: 1 }}
                originWhitelist={["*"]}
                source={{ uri: route.params.webUrl }}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                mediaPlaybackRequiresUserAction={false}
                allowsInlineMediaPlayback={true}
                startInLoadingState={true}
                renderLoading={() => (
                    <ImageBackground
                        source={{ uri: route.params.bg }}
                        resizeMode="cover"
                        style={{ width, height }}
                    >
                        <View style={styles.loadingView}>
                            <Text style={{ marginBottom: 10 }}>Loading...</Text>
                            <ActivityIndicator size="small" color={"#66b"} />
                        </View>
                    </ImageBackground>
                )}
                onMessage={(event) =>
                    console.log("Message from WebView:", event.nativeEvent.data)
                }
                onError={(syntheticEvent) => {
                    const { nativeEvent } = syntheticEvent;
                    console.log("WebView error:", nativeEvent);
                    navigation.goBack()
                }}
                androidHardwareAccelerationDisabled={false}
                onPermissionRequest={(event) => {
                    Alert.alert("GOT PERMISSION REQUEST");
                    console.log(event.resources);
                    event.grant(event.resources);
                }}
            />
        </Portal>
    );
}

const styles = StyleSheet.create({
    loadingView: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
});