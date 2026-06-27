import React, { use, useEffect, useState } from 'react';
import { Modal, PermissionsAndroid, Platform, StatusBar, StyleSheet, Text, View, } from 'react-native';
import { requireNativeComponent } from 'react-native';
import { url } from '../../../apis/socket';
import { useUser } from "../../../store/useStore"

const StreamView = requireNativeComponent('StreamView');

export default function Streamer({ navigation }) {
    const [ready, setReady] = useState(false);
    const { user } = useUser()
    const rtmpUrl = url.split(":")[1]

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

    if (!ready) {
        return (
            <Text>Waiting for permissions...</Text>
        );
    }

    return (
        <Modal statusBarTranslucent onRequestClose={() => { navigation.goBack() }}>
            <View style={styles.container}>
                {/* <StatusBar
                    hidden
                    animated
                    showHideTransition={"slide"}
                /> */}
                <StreamView
                    style={styles.stream}
                    rtmpUrl={`rtmp:${rtmpUrl}:1935/${user._id}`}
                />
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    stream: {
        flex: 1,
        width: '100%',
        backgroundColor: '#fff',

    },
});
