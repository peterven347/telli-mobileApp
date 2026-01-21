import React, {useEffect} from 'react';
import {
  View,
  Button,
  NativeModules,
  requireNativeComponent
} from 'react-native';
import SplashScreen from 'react-native-splash-screen';

const { NodeMediaPublisher } = NativeModules;
const NodeMediaPreview = requireNativeComponent('NodeMediaPreview');

export default function App() {
    useEffect(() => {SplashScreen.hide()}, []); 
  return (
    <View style={{ flex: 1 }}>
      <NodeMediaPreview style={{ flex: 1 }} />

      <Button
        title="Start Publish"
        onPress={() =>
          NodeMediaPublisher.start(
            'rtmp://10.155.157.133:1935/cam2'
          )
        }
      />

      <Button
        title="Stop Publish"
        onPress={() => NodeMediaPublisher.stop()}
      />
    </View>
  );
}
