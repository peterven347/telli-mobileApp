import React, { memo } from "react";
import { Image, Pressable, StyleSheet } from "react-native";
import { usePostData } from "../../../store/useStore";
import { useToken } from "../../../store/useStore";
import { url } from "../../../apis/socket";

const POST_URL = url + "/post"

const MemoizedImage = memo(({ uri, index, images }) => {
    const { setModalVisible, setImages, setCurrentIndex } = usePostData()
    const { accessToken } = useToken()
    const len = images.length
    return (
        <Pressable style={{ maxHeight: 260, width: "48%", flexGrow: 1 }} onPress={() => { setCurrentIndex(index); setImages(images.map(i => `${POST_URL}/post_img/${i}`)); setModalVisible(true) }}>
            <Image style={[styles.noteImg, { height: len === 1 || len === 2 ? 260 : 130 },
            {
                borderEndStartRadius:
                    len === 1 ? null :
                        len === 2 ? index === 0 ? 0 : null :
                            len === 3 ? index === 0 ? 0 : null :
                                len === 4 ? index === 0 || index === 2 ? 0 : null : null,
                borderEndEndRadius:
                    len === 1 ? null :
                        len === 2 ? index === 0 ? 0 : null :
                            len === 3 ? index === 0 ? 0 : null :
                                len === 4 ? index === 0 || index === 2 ? 0 : null : null,
                borderStartEndRadius:
                    len === 1 ? null :
                        len === 2 || len === 3 ? index === 1 ? 1 : null :
                            len === 4 ? index === 1 || index === 3 ? 0 : null : null,
                borderStartStartRadius:
                    len === 1 ? null :
                        len === 2 || len === 3 ? index === 1 ? 0 : null :
                            len === 4 ? index === 1 || index === 3 ? 0 : null : null,
                borderBottomStartRadius:
                    len === 3 || len === 4 ? index === 0 || index === 1 ? 0 : null : null,
                borderBottomEndRadius:
                    len === 3 || len === 4 ? index === 0 || index === 1 ? 0 : null : null,
                borderTopStartRadius:
                    len === 3 || len === 4 ? index === 2 || index === 3 ? 0 : null : null,
                borderTopEndRadius:
                    len === 3 || len === 4 ? index === 2 || index === 3 ? 0 : null : null
            }
            ]}
                source={{ uri: `${POST_URL}/post_img/${uri}` }}
            />
        </Pressable>
    )
})

const styles = StyleSheet.create({
    noteImg: {
        width: "100%",
        height: "100%",
        borderRadius: 4,
        flexGrow: 1,
        borderBottomEndRadius: 430,
        borderEndStartRadius: 13,
    }
})

export default MemoizedImage;