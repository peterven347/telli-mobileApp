/**
 * @format
 */

import 'react-native-gesture-handler';
import 'react-native-get-random-values';
import notifee from '@notifee/react-native';
import Realm, { BSON } from 'realm';
import { Alert, AppRegistry } from 'react-native';
import { getApp } from '@react-native-firebase/app';
import { getMessaging, onMessage, onNotificationOpenedApp, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { name as appName } from './app.json';
import App from './App';
import { url } from './src/apis/socket';
import { schemas } from './src/db/schema';
import { createChat } from './utils/createChat';
import { isSameDay } from './utils/isSameDay';
import * as Keychain from "react-native-keychain"
import Crypto from "react-native-quick-crypto";
import { socketEmit } from './src/apis/socket';

const {
    randomBytes,
    createCipheriv,
    createDecipheriv,
    publicEncrypt,
    privateDecrypt,
} = Crypto;

const messaging = getMessaging(getApp());

const loadKey = async () => {
    const credentials = await Keychain.getGenericPassword({
        service: "com.telli.keys",
    });

    if (credentials) {
        return credentials.password.replace(/\\n/g, "\n");
    }
};

const decrypt = async (encryptedString) => {
    try {
        const privateKey = await loadKey();
        if (!privateKey) {
            throw new Error("Keys not found");
        }

        if (!encryptedString) {
            return;
        }

        // Decode payload string
        const payload = JSON.parse(
            Buffer.from(encryptedString, "base64").toString("utf8")
        );

        const { encryptedKey, iv, data } = payload;

        // Decrypt AES key
        const aesKey = privateDecrypt(
            privateKey,
            Buffer.from(encryptedKey, "base64")
        );

        // Decrypt data
        const decipher = createDecipheriv(
            "aes-256-cbc",
            aesKey,
            Buffer.from(iv, "base64")
        );

        let decrypted = decipher.update(data, "base64", "utf8");
        decrypted += decipher.final("utf8");
        return decrypted

    } catch (error) {
        console.log("Decrypt error:", error);
    }
};

async function displayNotification(message) {
    await notifee.displayNotification({
        id: `msg-${Date.now()}`,
        title: message.title ?? "New message",
        body: message.body ?? "open telli",
        android: {
            channelId: "chat",
            largeIcon: `${url}/chat/sector_img/${message.img}.jpg`,
            smallIcon: 'splashscreen',
            color: "#6666BB",
            pressAction: {
                id: 'chat',
            },
            groupId: `${message.title}`,
        },
    });
};

notifee.onForegroundEvent(({ type, detail }) => {
    console.log("onForegroundEvent")
    switch (type) {
        case type.PRESS:
            console.log('Notification pressed in foreground');
            console.log(detail.notification);
            // Navigate here if needed
            break;
        case type.DISMISSED:
            console.log('Notification dismissed');
            break;
    }
});

notifee.onBackgroundEvent(async ({ type, detail }) => {
    console.log("onBackgroundEvent")
    const realm = await Realm.open({ schema: schemas });

    // realm.write(() => {
    //     realm.create('Message', {
    //         id: detail.notification.data.id,
    //         text: detail.notification.data.text,
    //     });
    // });

    realm.close();
    if (type === EventType.PRESS) {
        console.log('Notification pressed in background');
        console.log(detail.notification);
        // Store navigation intent if needed
    }
});

onMessage(messaging, async remoteMessage => {
    const realm = await Realm.open({ schema: schemas });
    const { buf, time, _id, streamKey, redisId, creator_number } = remoteMessage.data
    const encryptedBase64 = buf;
    if (!encryptedBase64) return;
    const encryptedBuffer = Buffer.from(
        encryptedBase64,
        "base64"
    );
    const decrypted = await decrypt(encryptedBase64);
    const message = JSON.parse(decrypted)
    if (message.uri) {
        // downloadFile(`${url}/chat/${message.name}`, message.name)
    }

    const sectorsInContacts = realm.objectForPrimaryKey('Sector', message.sector_id);
    if (!sectorsInContacts) {
        createChat(creator_number, { ...message })
        displayNotification({ title: creator_number, body: message.note, img: message.creator_id })
    } else {
        // realm.write(() => {
        // const sector = realm.objectForPrimaryKey("Sector", message.sector_id);
        // if (!isSameDay(sector.time)) {
        //     realm.create("Data", { id: new BSON.ObjectId(), domain_id: message.domainId, sector_id: message.sector_id, creator_id: "user", createdAt: midnightTimestamp(), dateInfo: "true" })
        // }
        // realm.create("Data", { _id: _id, ...message })
        // if (sector) {
        //     sector.time = time
        //     // sector.unread = chatBoxSectorId === sector._id ? sector?.unread ?? 0 : (sector?.unread ?? 0) + 1
        // }
        // const domain = realm.objectForPrimaryKey("Domain", "ccccccc");
        // if (domain) {
        //     domain.time = Date.now()
        // }
        // })
        displayNotification({ title: sectorsInContacts.title, body: message.note, img: message.creator_id })
    }
    socketEmit("ackMessages", { streamKey, ids: [redisId] })
});

onNotificationOpenedApp(messaging, async remoteMessage => {
    Alert.alert("index.js")
});

setBackgroundMessageHandler(messaging, async remoteMessage => {
});

// async function checkInitialNotification() {
//     const remoteMessage = await messaging().getInitialNotification();
//     if (remoteMessage) {
//         console.log(
//             'FCM opened app from terminated state:',
//             remoteMessage
//         );
//     }
// }

// checkInitialNotification();

async function setupNotificationChannels() {
    try {
        await notifee.createChannel({
            id: 'chat',
            name: 'Chat Messages',
        });
    } catch (e) {
        console.error('Error creating notification channels:', e);
    }
}
setupNotificationChannels()

AppRegistry.registerComponent(appName, () => App);