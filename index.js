/**
 * @format
 */

import 'react-native-gesture-handler';
import 'react-native-get-random-values';
import * as Keychain from "react-native-keychain"
import AsyncStorage from '@react-native-async-storage/async-storage';
import Crypto from "react-native-quick-crypto";
import notifee, { AndroidGroupAlertBehavior, AndroidImportance, AndroidCategory, EventType } from '@notifee/react-native';
import Realm, { BSON } from 'realm';
import { Alert, AppRegistry } from 'react-native';
import { getApp } from '@react-native-firebase/app';
import { getMessaging, getInitialNotification, onMessage, onNotificationOpenedApp, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { url, socketEmit } from './src/apis/socket';
import { schemas } from './src/db/schema';
import { isSameDay } from './src/utils/isSameDay';
import { createChat } from './src/utils/createChat';
import { decrypt } from './src/utils/decrypt';
import { findContactByPhoneNumber } from './src/utils/findContactByPhoneNumber';
import { name as appName } from './app.json';
import App from './App';
import { navigationRef } from './navigationRef';
import { useCallStore } from './src/store/useStore';

const messaging = getMessaging(getApp());
const {
    randomBytes,
    createCipheriv,
    createDecipheriv,
    publicEncrypt,
    privateDecrypt,
} = Crypto;
const midnightTimestamp = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
};


const displayNotification = async (message) => {
    const groupId = message.title

    await notifee.displayNotification({
        id: `${groupId}_summary`,
        title: message.title ?? "New message",
        body: message.body ?? "open telli",
        android: {
            channelId: "chats",
            groupId: groupId,
            groupSummary: true,
            groupAlertBehavior: AndroidGroupAlertBehavior.SUMMARY,
            // circularLargeIcon: true,
            // largeIcon: `${url}/chat/sector_img/${message.img}.jpg`,
            // smallIcon: 'splashscreen',
            // color: "#6666BB",
            pressAction: {
                id: 'chat',
            },
        },
    });

    await notifee.displayNotification({
        title: message.title ?? "New message",
        body: message.body ?? "open telli",
        android: {
            channelId: 'chats',
            groupId: groupId,
            groupAlertBehavior: AndroidGroupAlertBehavior.SUMMARY,
            circularLargeIcon: true,
            largeIcon: `${url}/chat/sector_img/${message.img}.jpg`,
            smallIcon: 'splashscreen',
            color: "#6666BB",
            timestamp: Date.now(),
            showTimestamp: true,
        },
        ios: {
            threadId: groupId
        },
    });
};

const displayCallNotification = async (caller) => {
    await notifee.displayNotification({
        id: `call-${caller.id}`,
        title: `Incoming call`,
        body: caller.name,
        data: {
            roomId: caller.roomId,
            arg: caller.arg
        },
        android: {
            channelId: 'calls',
            category: AndroidCategory.CALL,
            importance: AndroidImportance.HIGH,
            circularLargeIcon: true,
            smallIcon: 'splashscreen',
            color: "#6666BB",
            largeIcon: `${url}/chat/sector_img/${caller.id}.jpg`,
            fullScreenAction: {
                id: 'default',
            },
            fullScreenIntent: true,
            actions: [
                {
                    title: '<font color="#FF3B30"><b>Decline</b></font>',
                    icon: 'ic_decline',
                    pressAction: { id: 'decline' }
                },
                {
                    title: '<font color="#34C759"><b>Answer</b></font>',
                    icon: 'ic_answer',
                    pressAction: {
                        id: 'answer',
                        launchActivity: 'default'
                    },
                },
            ],
            autoCancel: false,
            ongoing: true,
            loopSound: true
        },
    });
}

async function handleAnswerCall(notification) {
    await notifee.cancelNotification(notification.id);
    await AsyncStorage.setItem("pendingCallData", JSON.stringify(notification.data));
    if (navigationRef.isReady()) {
        navigationRef.navigate('peerCall');
    }
}

async function handleDeclineCall(notification) {
    await notifee.cancelNotification(notification.id);
    // signal decline
    // e.g. socket.emit('call-declined', { roomId, callerId });
}

notifee.onForegroundEvent(({ type, detail }) => {
    if (detail.pressAction?.id === 'answer') {
        console.log(1)
    }
    if (detail.pressAction?.id === 'decline') {
        notifee.cancelNotification(detail.notification.id);
        console.log(2)
        // send decline signal to caller
    }
});

notifee.onBackgroundEvent(async ({ type, detail }) => {
    const { notification, pressAction } = detail;
    if (type === EventType.ACTION_PRESS) {

        if (pressAction.id === 'answer') {
            await handleAnswerCall(notification);
        } else if (pressAction.id === 'decline') {
            await handleDeclineCall(notification);
        }
    }
});

onMessage(messaging, async remoteMessage => {
    console.log("fbm on")
    const realm = await Realm.open({ schema: schemas });
    const { buf, creator_number, _id, redisId, streamKey, time } = remoteMessage.data

    if (!buf) return;
    const decrypted = await decrypt(buf);
    const message = JSON.parse(decrypted)

    // if (message.uri) {
    //     downloadFile(`${url}/chat/${message.name}`, message.name)
    // }

    const sector = realm.objectForPrimaryKey('Sector', message.creator_id);
    if (!sector) {
        const title = await findContactByPhoneNumber(creator_number)
        createChat(creator_number, { ...message })
        displayNotification({ title: title, body: message.note, img: message.creator_id })
    } else {
        realm.write(() => {
            if (!isSameDay(sector.time)) {
                realm.create("Data", { id: new BSON.ObjectId(), type: "date-info", domain_id: message.domain_id, sector_id: message.creator_id, creator_id: message.creator_id, createdAt: midnightTimestamp() })
            }
            realm.create("Data", { ...message, sector_id: message.creator_id, _id: _id, id: new BSON.ObjectId(message.id) })
            if (sector) {
                sector.time = Number(time)
                sector.unread = sector.unread + 1
            }
            const domain = realm.objectForPrimaryKey("Domain", message.domain_id);
            if (domain) {
                domain.time = Date.now()
            }
        })
        displayNotification({ title: sector.title, body: message.note, img: message.creator_id })
    }
    socketEmit("ackMessages", { streamKey, ids: [redisId] })
    // realm.close()
});

setBackgroundMessageHandler(messaging, async remoteMessage => {
    const realm = await Realm.open({ schema: schemas });
    const ACTION = remoteMessage.data.ACTION
    if (ACTION === "direct-message") {
        const { buf, creator_number, _id, redisId, streamKey, time } = remoteMessage.data
        if (!buf) return;
        const decrypted = await decrypt(buf);
        const message = JSON.parse(decrypted)
        const sector = realm.objectForPrimaryKey('Sector', message.creator_id);
        if (!sector) {
            const title = await findContactByPhoneNumber(creator_number)
            createChat(creator_number, { ...message })
            displayNotification({ title: title, body: message.note, img: message.creator_id })
        } else {
            realm.write(() => {
                if (!isSameDay(sector.time)) {
                    realm.create("Data", { id: new BSON.ObjectId(), type: "date-info", domain_id: message.domain_id, sector_id: message.creator_id, creator_id: message.creator_id, createdAt: midnightTimestamp() })
                }
                realm.create("Data", { ...message, sector_id: message.creator_id, _id: _id, id: new BSON.ObjectId(message.id) })
                if (sector) {
                    sector.time = Number(time)
                    sector.unread = sector.unread + 1
                }
                const domain = realm.objectForPrimaryKey("Domain", message.domain_id);
                if (domain) {
                    domain.time = Date.now()
                }
            })
            displayNotification({ title: sector.title, body: message.note, img: message.creator_id })
        }
        socketEmit("ackMessages", { streamKey, ids: [redisId] })
    }
    if (ACTION === "join-call") {
        console.log( remoteMessage.data)
        const { roomId, creatorId, arg } = remoteMessage.data
        const sector = realm.objectForPrimaryKey("Sector", creatorId)
        console.log({ name: sector.title, id: creatorId, roomId, arg })
        displayCallNotification({ name: sector.title, id: creatorId, roomId, arg })
    }
    // realm.close()
});

onNotificationOpenedApp(messaging, async remoteMessage => {
    Alert.alert("index.js")
});

getInitialNotification(messaging).then(remoteMessage => {
    if (remoteMessage) {
        console.log('FCM opened app from terminated state:', remoteMessage);
    }
});


// async function checkInitialCallAction() {
//     console.log(876543)
//     const initialNotification = await notifee.getInitialNotification();
//     if (initialNotification?.pressAction?.id === 'answer') {
//         if (navigationRef.isReady()) {
//             navigationRef.navigate('peerCall');
//         }
//     }
// }
// checkInitialCallAction()

async function setupNotificationChannels() {
    try {
        await notifee.createChannelGroup({
            id: 'messages',
            name: 'Direct Messages',
        });

        await notifee.createChannel({
            id: 'chats',
            name: 'Chat Notifications',
            groupId: 'messages',
        });

        await notifee.createChannel({
            id: 'calls',
            name: 'Incoming calls',
            importance: AndroidImportance.HIGH,
            sound: 'default',
            // sound: 'ringtone', // must exist at android/app/src/main/res/raw/ringtone.mp3
            vibration: true,
            vibrationPattern: [300, 500],
        });
    } catch (e) {
        console.error('Error creating notification channels:', e);
    }
}
setupNotificationChannels()

AppRegistry.registerComponent(appName, () => App);