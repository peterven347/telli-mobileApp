import React, { memo, useEffect, useState, useRef } from 'react';
import { View, Text, Button, Pressable, StyleSheet, Image } from 'react-native';
import { uploadFile } from "../../utils/uploadFile"
import { downloadFile } from "../../utils/downloadEncFile"
import { url } from '../../apis/socket';
import { useChatBoxSectorId, useToken } from '../../store/useStore';
import { schemas } from '../../db/schema';
import Realm from 'realm';
import RNFS from 'react-native-fs';
import * as Keychain from 'react-native-keychain';
import { VideoView, useEvent, useVideoPlayer } from 'react-native-video';


const VideoItem = memo(function VideoItem() {
  const videoViewRef = useRef(null)

  const player = useVideoPlayer(
    { uri: "file:///data/user/0/com.telli/files/1786018906287-1001285143.mp4" },
    (_player) => {
      // _player.play();
    }
  );

  return (
    <VideoView style={styles.slide}
      ref={videoViewRef}
      player={player}
      style={{width: 100, height: 199, backgroundColor: '#ccc'}}
      controls
      enterPictureInPictureOnLeave={true}
      resizeMode="contain"
    />
  )
})

export default function FileUploadComponent() {
  const [sector, setSector] = useState(null);
  const privateKey = useRef("");
  const { accessToken } = useToken()

  const loadKey = async () => {
    const credentials = await Keychain.getGenericPassword({
      service: "com.telli.keys",
    });
    if (credentials) {
      privateKey.current = credentials.password;
    }
  };

  useEffect(() => {
    loadKey();

    let realm;

    const loadSector = async () => {
      realm = await Realm.open({ schema: schemas });

      const sector = realm
        .objects("Sector")
        .filtered(
          "_id == $0",
          "6a69b00f405af0b968385d5b"
        )[0];

      setSector(sector);
    };

    loadSector();

    return () => {
      if (realm && !realm.isClosed) {
        realm.close();
      }
    };
  }, []);

  return (
    <>
      <Pressable
        style={styles.container}
        onPress={() => uploadFile({
          filePath: "file:///data/user/0/com.telli/files/c0f32847-a3a5-4141-9254-417cf5fe0a2b/1001285143.mp4",
          fileName: "testFile",
          recipientPublicKeyPem: sector.publicKey,
          apiBaseUrl: url,
          authToken: accessToken
        })}
      >
        <Text>{sector?.title ?? "Loading..."}</Text>
      </Pressable>
      <Pressable
        style={[styles.container, { backgroundColor: "red" }]}
        onPress={() => downloadFile({
          uploadId: "5dcfe94e-9738-4be4-91d8-f3244496416a",
          myPrivateKeyPem: privateKey.current,
          authToken: accessToken,
          destPath: `file://${RNFS.DocumentDirectoryPath}/${"name.mp4"}`
        })}
      >
        <Image source={{ uri: `${RNFS.DocumentDirectoryPath}/${"name.mp4"}` }} style={{ width: 100, height: 100, borderRadius: 4, backgroundColor: '#ccc' }} />
        <VideoItem/>
        {/* <Text>{privateKey.current}</Text> */}
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, alignItems: 'center', flex: 1, backgroundColor: "blue" },
});
