import React from 'react';
import { View, Text, Button, StyleSheet, Platform, Alert } from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  AndroidStyle
} from '@notifee/react-native';
import { BSON } from 'realm';
import AsyncStorage from '@react-native-async-storage/async-storage';

async function showPersistentNotification() {
  if (Platform.OS !== 'android') {
    Alert.alert(
      'Android only',
      'Non-dismissible ongoing notifications are not supported on iOS.',
    );
    return;
  }
  // Create the notification channel.
  const channelId = await notifee.createChannel({
    id: 'persistent-notification',
    name: 'Persistent Notifications',
    importance: AndroidImportance.HIGH,
  });
  // Display an ongoing notification.
  await notifee.displayNotification({
    title: 'Persistent Notification',
    body: 'This notification cannot be dismissed with a swipe.',
    android: {
      channelId,
      ongoing: true,
      autoCancel: false,
      importance: AndroidImportance.HIGH,
      pressAction: {
        id: 'default',
      },
      fullScreenAction: {
        id: "default",
        mainComponent: "appName"
      },
      visibility: AndroidVisibility.PUBLIC,
      smallIcon: 'splashscreen',
      style: {
        type: AndroidStyle.MESSAGING,
        group: true,
        person: {
          name: "user",
          icon: "https://picsum.photos/id/0/5000/3333"
        },
        messages: [
          {
            text: "Hiiiiiii",
            timestamp: Date.now(),
            person: {
              name: "Pet55e",
              // icon: "https://picsum.photos/id/0/5000/3333", 
            }
          },
          {
            text: "ii",
            timestamp: Date.now(),
            person: {
              name: "Pete",
              icon: "https://picsum.photos/id/0/5000/3333"
            }
          },
          {
            text: "iiuuuuuuuuuuu",
            timestamp: Date.now(),
            person: {
              name: "Pete"
            }
          },
          {
            text: "iiuuuuuuuuuuu",
            timestamp: Date.now(),
            person: {
              name: "Pete"
            }
          }
        ]
      }
    },
  });
}
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Persistent Notification Demo</Text>
      <Button
        title="Show Notification"
        onPress={() =>
          // console.log(new BSON.ObjectId('cccccccccccccccccccccccc'))
      AsyncStorage.removeItem("currDomainId")
          }
      />
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 20,
  },
});