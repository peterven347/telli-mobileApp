import React, { useEffect } from "react";
import { StatusBar, View, Alert, Modal } from "react-native";
import { WebView } from "react-native-webview";

export default function GameWebView({ navigation, route }) {
    return (
        <Modal statusBarTranslucent onRequestClose={() => navigation.goBack()}>
            <View style={{ flex: 1 }}>
                <StatusBar
                    hidden
                    animated
                    showHideTransition={"slide"}
                />
                <WebView
                    originWhitelist={["*"]}
                    source={{ uri: route.params.webUrl }}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    mediaPlaybackRequiresUserAction={false}
                    allowsInlineMediaPlayback={true}
                    startInLoadingState={true}
                    onMessage={(event) =>
                        console.log("Message from WebView:", event.nativeEvent.data)
                    }
                    onError={(syntheticEvent) => {
                        const { nativeEvent } = syntheticEvent;
                        console.warn("WebView error:", nativeEvent);
                    }}
                    androidHardwareAccelerationDisabled={false}
                    onPermissionRequest={(event) => {
                        Alert.alert("GOT PERMISSION REQUEST");
                        console.log(event.resources);
                        event.grant(event.resources);
                    }}
                />
            </View>
        </Modal>
    );
}
