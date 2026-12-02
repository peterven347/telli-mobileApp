/**
 * @format
 */

import 'react-native-gesture-handler';
import 'react-native-get-random-values';
import * as Keychain from "react-native-keychain"
import AsyncStorage from '@react-native-async-storage/async-storage';
import Crypto from "react-native-quick-crypto";
import notifee, { AndroidColor, AndroidGroupAlertBehavior, AndroidImportance, AndroidCategory, AndroidVisibility, EventType } from '@notifee/react-native';
import InCallManager from 'react-native-incall-manager';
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
import { useCallStore } from './src/store/useStore';
import { name as appName } from './app.json';
import { navigationRef } from './navigationRef';
import App from './App';


notifee.registerForegroundService((notification) => {
    return new Promise(() => {
        // notifee.onForegroundEvent(({ type, detail }) => {
        //     if (type === EventType.ACTION_PRESS && detail.pressAction.id === 'stop') {
        //         notifee.stopForegroundService();
        //     }
        // });
    });
});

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
            circularLargeIcon: true,
            largeIcon: `${url}/chat/sector_img/${message.id}.jpg`,
            smallIcon: 'splashscreen',
            color: "#6666BB",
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
            largeIcon: `${url}/chat/sector_img/${message.id}.jpg`,
            smallIcon: 'splashscreen',
            color: "#6666BB",
            timestamp: Date.now(),
            showTimestamp: true,
            style: {
                type: AndroidStyle.MESSAGING,
                group: true,
                person: {
                    name: "user",
                    icon: "https://picsum.photos/id/0/5000/3333"
                },
                messages: [
                    {
                        text: message.body,
                        timestamp: Date.now(),
                        person: {
                            // uri: ,
                            name: JSON.stringify(message),
                            icon: "https://picsum.photos/id/0/5000/3333",
                            id: message.id
                        }
                    }
                ]
            }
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
            asForegroundService: true,
            color: AndroidColor.RED,
            colorized: true,
            category: AndroidCategory.CALL,
            visibility: AndroidVisibility.PUBLIC,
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
            ongoing: true,
            autoCancel: false,
            // loopSound: true,
            timestamp: Date.now(),
            showTimestamp: true,
        },
    });
};


async function handleAnswerCall(notification) {
    InCallManager.stopRingtone();
    InCallManager.stop();
    // await notifee.cancelNotification(notification.id);
    await AsyncStorage.setItem("pendingCallData", JSON.stringify(notification.data));
    if (navigationRef.isReady()) {
        navigationRef.navigate('peerCall');
    }
};

async function handleDeclineCall(notification) {
    console.log(notification.data.roomId)
    InCallManager.stopRingtone();
    InCallManager.stop();
    socketEmit("ignore-call", "room1");
    // await notifee.cancelNotification(notification.id);
};

notifee.onForegroundEvent(({ type, detail }) => {
    if (detail.pressAction?.id === 'answer') {
        console.log(1)
    }
    if (detail.pressAction?.id === 'decline') {
        // notifee.cancelNotification(detail.notification.id);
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

    const sector = realm.objectForPrimaryKey('Sector', message.creator_id);
    if (!sector) {
        const title = await findContactByPhoneNumber(creator_number)
        createChat(creator_number, { ...message })
        displayNotification({ title: title, body: message.note, id: message.creator_id })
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
        displayNotification({ title: sector.title, body: message.note, id: message.creator_id })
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
        const message = await JSON.parse(decrypted)
        const sector = realm.objectForPrimaryKey('Sector', message.creator_id);
        if (!sector) {
            const title = await findContactByPhoneNumber(creator_number)
            createChat(creator_number, { ...message })
            displayNotification({ title: title, body: message.note, id: message.creator_id })
        } else {
            realm.write(() => {
                if (!isSameDay(sector.time)) {
                    realm.create("Data", { id: new BSON.ObjectId(), type: "date-info", domain_id: message.domain_id, sector_id: message.creator_id, creator_id: message.creator_id, createdAt: midnightTimestamp() })
                }
                realm.create("Data", { ...message, sector_id: new BSON.ObjectId(message.creator_id), _id: _id, id: new BSON.ObjectId(message.id) })
                if (sector) {
                    sector.time = Number(time)
                    sector.unread = sector.unread + 1
                }
                const domain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId(message.domain_id));
                if (domain) {
                    domain.time = Date.now()
                }
            })
            displayNotification({ title: sector.title, body: message.note, id: message.creator_id })
        }
        socketEmit("ackMessages", { streamKey, ids: [redisId] })
    }
    if (ACTION === "join-call") {
        const { roomId, creatorId, arg } = remoteMessage.data //request phone number too for undefined sector.title
        const sector = realm.objectForPrimaryKey("Sector", new BSON.ObjectId(creatorId))

        displayCallNotification({ name: sector?.title, id: creatorId, arg: JSON.parse(arg), roomId })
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