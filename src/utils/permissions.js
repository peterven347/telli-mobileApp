import { PermissionsAndroid, Platform } from "react-native"
import getContacts from "./getContacts";

export const contactPermission = async () => {
    if (Platform.OS === 'android') {
        const contactsGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CONTACTS)
        if (contactsGranted) {
            await getContacts()
            return true
        }
        return false
    }
};

export const locationPermission = async () => {
    if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            {
                title: 'Location Permission',
                message: 'This app needs access to your location.',
                buttonPositive: 'Allow',
                buttonNegative: 'Deny',
            },
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            return false;
        }
        return true
    }
};

export const cameraAndAudioPermission = async () => {
    if (Platform.OS === 'android') {
        try {
            const granted = await PermissionsAndroid.requestMultiple([
                PermissionsAndroid.PERMISSIONS.CAMERA,
                PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
            ]);
            const cameraGranted = granted['android.permission.CAMERA'] === PermissionsAndroid.RESULTS.GRANTED;
            const audioGranted = granted['android.permission.RECORD_AUDIO'] === PermissionsAndroid.RESULTS.GRANTED;
        } catch (err) {
            console.warn(err);
        }
    }
};

// export const AudioPermission = async () => {
// 	if (Platform.OS !== 'android') return true;
// 	const res = await PermissionsAndroid.request(
// 		PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
// 	);
// 	return res === PermissionsAndroid.RESULTS.GRANTED;
// }