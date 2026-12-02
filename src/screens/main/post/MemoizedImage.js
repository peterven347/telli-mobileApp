import React, { memo } from "react";
import { Image, Pressable, StyleSheet, Text } from "react-native";
import { useCloudName } from "../../../store/useStore";

const OUTER_RADIUS = 8;

const CORNER_MAP = {
  1: { 0: ['tl', 'tr', 'bl', 'br'] },
  2: {
    0: ['tl', 'bl'],
    1: ['tr', 'br'],
  },
  3: {
    0: ['tl', 'tr'],
    1: ['bl'],
    2: ['br'],
  },
  4: {
    0: ['tl'],
    1: ['tr'],
    2: ['bl'],
    3: ['br'],
  },
};

function getRadiusStyle(len, index) {
  const rounded = CORNER_MAP[len]?.[index] ?? [];
  const r = (corner) => (rounded.includes(corner) ? OUTER_RADIUS : 0);

  return {
    borderTopLeftRadius: r('tl'),
    borderTopRightRadius: r('tr'),
    borderBottomLeftRadius: r('bl'),
    borderBottomRightRadius: r('br'),
  };
  //   return {
  //   borderStartStartRadius: r('tl'),
  //   borderStartEndRadius: r('tr'),
  //   borderEndStartRadius: r('bl'),
  //   borderEndEndRadius: r('br'),
  // };
}

const MemoizedImage = memo(({ uri, mediaIndex, media, navigation }) => {
  const { cloudName } = useCloudName()
  const len = media.length
  return (
    <Pressable style={{ maxHeight: 260, width: "48%", flexGrow: 1, backgroundColor: "#ccc", borderRadius: 20 }} onPress={() => { navigation.navigate("imagesCarousel", { media, mediaIndex }) }}>
      <Image style={[styles.noteImg, { height: len === 1 || len === 2 ? 260 : 130 }, getRadiusStyle(len, mediaIndex),
        // {
        //     borderEndStartRadius:
        //         len === 1 ? null :
        //             len === 2 ? index === 0 ? 0 : null :
        //                 len === 3 ? index === 0 ? 0 : null :
        //                     len === 4 ? index === 0 || index === 2 ? 0 : null : null,
        //     borderEndEndRadius:
        //         len === 1 ? null :
        //             len === 2 ? index === 0 ? 0 : null :
        //                 len === 3 ? index === 0 ? 0 : null :
        //                     len === 4 ? index === 0 || index === 2 ? 0 : null : null,
        //     borderStartEndRadius:
        //         len === 1 ? null :
        //             len === 2 || len === 3 ? index === 1 ? 0 : null :
        //                 len === 4 ? index === 1 || index === 3 ? 0 : null : null,
        //     borderStartStartRadius:
        //         len === 1 ? null :
        //             len === 2 || len === 3 ? index === 1 ? 0 : null :
        //                 len === 4 ? index === 1 || index === 3 ? 0 : null : null,
        //     borderBottomStartRadius:
        //         len === 3 || len === 4 ? index === 0 || index === 1 ? 0 : null : null,
        //     borderBottomEndRadius:
        //         len === 3 || len === 4 ? index === 0 || index === 1 ? 0 : null : null,
        //     borderTopStartRadius:
        //         len === 3 || len === 4 ? index === 2 || index === 3 ? 0 : null : null,
        //     borderTopEndRadius:
        //         len === 3 || len === 4 ? index === 2 || index === 3 ? 0 : null : null
        // }
      ]}
        source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/posts/${uri}` }}
      />
    </Pressable>
  )
})

const styles = StyleSheet.create({
  noteImg: {
    width: "100%",
    height: "100%",
    flexGrow: 1,
    // borderbo
    // borderBottomRadius: 40,
    // borderEndStartRadius: 13,
    // borderRadius: 8,
  }
})

export default MemoizedImage;