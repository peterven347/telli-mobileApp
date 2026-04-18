import React, { useEffect, useState } from 'react';
import { Modal, PermissionsAndroid, Platform, StatusBar, StyleSheet, Text, View, } from 'react-native';
import { requireNativeComponent } from 'react-native';

const StreamView = requireNativeComponent('StreamView');

export default function Streamer({ navigation }) {
    const [ready, setReady] = useState(false);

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
            {/* <Text style={{color: "#fff", zIndex: 66}}>fghuiop</Text> */}
            <View style={styles.container}>
                {/* <StatusBar
                    hidden
                    animated
                    showHideTransition={"slide"}
                /> */}
                <StreamView
                    style={styles.stream}
                    rtmpUrl="rtmp://10.155.157.133:1935/cam2"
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
