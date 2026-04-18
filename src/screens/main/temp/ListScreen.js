import React, { useRef } from "react";
import { View, TouchableOpacity, Image } from "react-native";

const ListScreen = ({ navigation }) => {
  const ref = useRef(null);

  const handlePress = () => {
    ref.current?.measure((x, y, width, height, pageX, pageY) => {
      navigation.navigate('SharedTransition', {
        item: {
          mediaUrl: 'https://placekitten.com/300/300',
          mediaSpecs: { width, height, pageX, pageY, borderRadius: 20   },
        },
      });
    });
  };

  return (
    <View style={{ padding: 20 }}>
      <View ref={ref}>
        <TouchableOpacity onPress={handlePress}>
          <Image
            source={{ uri: 'https://placehold.co/600x400/ff0000/FFFFFF/png' }}
            style={{ width: 300, height: 200, borderRadius: 20 }}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ListScreen;
