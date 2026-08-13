import React, { useState } from 'react';
import { StyleSheet, View, Dimensions, Pressable } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import Animated from 'react-native-reanimated';
import ProductionGallery, { GalleryImage } from '../ProductionGallery';

const { width } = Dimensions.get('window');
const COLUMN_SIZE = width / 3 - 4; // Native 3-column square metric math

const MOCK_DATA: GalleryImage[] = Array.from({ length: 30 }).map((_, i) => ({
  id: String(i),
  uri: `https://picsum.photos{i}`,
}));

export default function ImageGridFeed() {
  const [viewerVisible, setViewerVisible] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const openGallery = (index: number) => {
    setSelectedIndex(index);
    setViewerVisible(true);
  };

  const renderGridItem = ({ item, index }: { item: GalleryImage; index: number }) => {
    return (
      <Pressable onPress={() => openGallery(index)} style={styles.gridCell}>
        <Animated.Image
          source={{ uri: item.uri }}
          // Crucial: The origin tag MUST exactly match the destination tag
          sharedTransitionTag={`image-${item.id}`}
          style={styles.thumbnail}
        />
      </Pressable>
    );
  };

  return (
    <View style={styles.feedRoot}>
      <FlashList
        data={MOCK_DATA}
        renderItem={renderGridItem}
        numColumns={3}
        estimatedItemSize={COLUMN_SIZE}
        keyExtractor={(item) => item.id}
      />
      
      {/* Full screen overlay system */}
      <ProductionGallery
        visible={viewerVisible}
        data={MOCK_DATA}
        initialIndex={selectedIndex}
        onDismiss={() => setViewerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  feedRoot: { flex: 1, backgroundColor: '#111', paddingTop: 40 },
  gridCell: { margin: 2, width: COLUMN_SIZE, height: COLUMN_SIZE },
  thumbnail: { width: '100%', height: '100%', borderRadius: 4 },
});
