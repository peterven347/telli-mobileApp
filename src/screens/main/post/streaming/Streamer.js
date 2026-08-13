import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, PermissionsAndroid, Platform, requireNativeComponent, StatusBar, StyleSheet, Text, View } from 'react-native';
import Fa6 from "react-native-vector-icons/FontAwesome6"
import Ion from "react-native-vector-icons/Ionicons"
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { url } from '../../../../apis/socket';
import { useUser } from "../../../../store/useStore"
import { useToken } from '../../../../store/useStore';
import LiveComments from './LiveComments';
import { Portal } from 'react-native-paper';

const StreamView = requireNativeComponent('StreamView');

export default function Streamer({ route, navigation }) {
    const [ready, setReady] = useState(false);
    const [connected, setConnected] = useState(false);
    const { user } = useUser()
    const rtmpUrl = url.split(":")[1]
    const [cameraFacing, setCameraFacing] = useState("front")
    const [torchEnabled, setTorchEnabled] = useState(false)

    const stopStreaming = async () => {
        const { accessToken } = useToken.getState()
        try {
            const httpCall = await fetch(`${url}/livestream/stop_stream`, {
                headers: {
                    Authorization: "Bearer " + accessToken
                }
            })
            const res = await httpCall.json()
        } catch (err) {
        }
    }

    const switchCamera = () => {
        if (cameraFacing === "front") {
            setCameraFacing("back")
            if (torchEnabled) {
                setTorchEnabled(false)
                setTimeout(() => {
                    setTorchEnabled(true)
                }, 100);
            }
        } else {
            setCameraFacing("front")
        }
    }

    const toggleFlash = () => {
        setTorchEnabled(prev => !prev)
    }

    useEffect(() => {
        async function requestPermissions() {
            if (Platform.OS !== 'android') return;

            const granted = await PermissionsAndroid.requestMultiple([
                PermissionsAndroid.PERMISSIONS.CAMERA,
                PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
            ]);

            const cameraGranted =
                granted[PermissionsAndroid.PERMISSIONS.CAMERA] ===
                PermissionsAndroid.RESULTS.GRANTED;

            const audioGranted =
                granted[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] ===
                PermissionsAndroid.RESULTS.GRANTED;

            if (cameraGranted && audioGranted) {
                setReady(true);
            } else {
                console.warn('Camera or microphone permission denied');
            }
        }

        requestPermissions();
    }, []);

    useEffect(() => {
        return () =>
            navigation.getParent()?.setOptions({
                tabBarStyle: {
                    borderTopWidth: 0, zIndex: 1, position: "absolute"
                },
            });
    }, []);

    if (!ready) {
        return (
            <Text>Waiting for permissions...</Text>
        );
    }

    return (
        <Portal >
            <View style={styles.container}>
                <StatusBar hidden={true} translucent/>
                <StreamView
                    style={{ flex: 1 }}
                    rtmpUrl={`rtmp:${rtmpUrl}:1935/${user._id}`}
                    cameraFacing={cameraFacing}
                    torchEnabled={torchEnabled}
                    onCameraError={(e) => console.log('Camera error:', e.nativeEvent.message)}
                    onConnectionStarted={(e) => { }}
                    onConnectionSuccess={() => { setConnected(true) }}
                    onConnectionFailed={(e) => console.log('Connection failed:', e.nativeEvent.reason)}
                    // onNewBitrate={(e) => console.log('Bitrate:', e.nativeEvent.bitrate)}
                    onDisconnect={() => { stopStreaming }}
                    onAuthError={() => console.log('Auth error')}
                    onAuthSuccess={() => console.log('Auth success')}
                />
                <View style={styles.header}>
                    <Ion name="close" color="#fff" size={30} marginBottom={30} style={{}} onPress={stopStreaming} />
                    <Fa6 name="camera-rotate" color="#fff" size={28} onPress={switchCamera} />
                    {cameraFacing === "back" && (
                        <Mci
                            name={torchEnabled ? "lightbulb-on" : "lightbulb-off-outline"}
                            color={torchEnabled ? "yellow" : "#fff"}
                            size={28}
                            onPress={toggleFlash}
                        />
                    )}
                </View>
                <LiveComments routeName={route.name} />
            </View>
        </Portal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        position: "absolute",
        top: 30,
        rowGap: 24,
        backgroundColor: "transparent",
        alignSelf: "flex-end",
        marginEnd: 12,
        alignItems: "center",
    }
});
