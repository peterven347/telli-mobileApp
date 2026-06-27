import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Dimensions, FlatList, Modal, Image, Keyboard, KeyboardAvoidingView, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { Easing, interpolate, LinearTransition, useAnimatedKeyboard, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { Button, TextInput } from 'react-native-paper';
import Ant from "react-native-vector-icons/AntDesign";
import { pick, types } from '@react-native-documents/picker'
import { Camera, useCameraDevice } from "react-native-vision-camera"
import Mci from "react-native-vector-icons/MaterialCommunityIcons";
import Oct from "react-native-vector-icons/Octicons";
import Sli from "react-native-vector-icons/SimpleLineIcons";
import { useCreateComment, useCreatePost } from "../../../apis/post.api";
import showSnackBar from '../../../../utils/snackBar';

const { width } = Dimensions.get('window');

export default function TextBoard({ navigation, route }) {
    const postId = route.params?.postId
    const isForAComment = route.params?.isForAComment
    const commentMutation = useCreateComment({
        postId: route.params?.postId,
        enabled: !!postId
    });
    const postMutation = useCreatePost({
        enabled: !postId
    });
    const mutation = postId ? commentMutation : postMutation;
    const { mutate, isLoading, isSuccess, isError } = mutation;

    const [imageData, setImageData] = useState([])
    const [textInput, setTextInput] = useState("")
    const inputRef = useRef(null);
    const flatListRef = useRef(null);
    const camera = useRef(null)
    const [cameraOn, setCameraOn] = useState(false)
    const [camSide, setCamSide] = useState("back")
    const device = useCameraDevice(camSide);

    const rotateCamera = () => {
        if (camSide === "back") {
            setCamSide("front")
        } else {
            setCamSide("back")
        }
    };

    const camCapture = async () => {
        const file = await camera.current?.takePhoto()
        const fileName = file.path.split("/").pop()
        setCameraOn(false)
        setImageData(prev => {
            const pics = prev.concat([{ fileName: fileName, type: "image/jpeg", uri: `file://${file.path}` }])
            requestAnimationFrame(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
            });
            return pics
        })
        Keyboard.dismiss()
    };

    const openGallery = async () => {
        if (imageData.length >= 4) {
            showSnackBar("Allows max. 4 pictures")
            return
        }
        try {
            const files = await pick({
                mode: "import",
                allowMultiSelection: true,
                type: [types.images],
            })
            if (imageData.some(obj1 => files.some(obj2 => obj2.fileName === obj1.fileName))) {
                showSnackBar("Image already selected")
                return
            }
            setImageData(prev => {
                const pics = prev.concat(files.map(i => ({
                    fileName: i.name,
                    uri: i.uri,
                    type: i.type
                })))
                requestAnimationFrame(() => {
                    flatListRef.current?.scrollToEnd({ animated: true });
                });
                return pics
            })
        } catch (err) {

        }
        Keyboard.dismiss()
    };

    const sendPost = () => {
        const mutateData = { text: textInput, images: imageData, isForAComment: isForAComment }
        if (!textInput.trim() && imageData.length === 0) return;
        if (!isLoading) {
            Keyboard.dismiss();
            mutate(
                postId ? { ...mutateData, postId } : { ...mutateData },
                {
                    onSuccess: (data) => {
                        navigation.goBack();
                        showSnackBar('Post uploaded');
                    },                     
                    onError: (err) => {
                        console.log(err)
                        showSnackBar('An error occurred');
                    },
                }
            );
        }
    };

    const translateX = useSharedValue(width)

    const keyboard = useAnimatedKeyboard({
        isStatusBarTranslucentAndroid: true,
    })
    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: -keyboard.height.value }],
        paddingTop: keyboard.height.value,
    }));

    useLayoutEffect(() => {
        navigation.getParent()?.setOptions({
            tabBarStyle: { display: 'none' },
        });

        return () =>
            navigation.getParent()?.setOptions({
                tabBarStyle: {
                    borderTopWidth: 0, zIndex: 1, position: "absolute"
                },
            });
    }, []);

    useEffect(() => {
        setTimeout(() => {
            inputRef.current?.focus();
        }, 100);
    }, [])

    return (
        <View style={{ flex: 1, backgroundColor: "#fff" }}>
            <Modal visible={cameraOn} onRequestClose={() => setCameraOn(false)}>
                <Camera
                    ref={camera}
                    style={{ flex: 1 }}
                    device={device}
                    photo={true}
                    isActive={true}
                />
                <View style={styles.cameraBtn}>
                    <TouchableOpacity style={styles.innerCameraBtn} onPress={camCapture} />
                </View>
            </Modal>
            <View style={styles.header}>
                <Pressable hitSlop={4} onPress={() => { navigation.goBack() }} >
                    <Mci name="window-close" size={26} color="#888" />
                </Pressable>
                <Button
                    icon={() => <Oct name="check" size={24} color="#444" />}
                    mode="contained" loading={isLoading}
                    style={{ paddingStart: 20, backgroundColor: isLoading ? "#66d4" : "#66dc" }}
                    onPress={sendPost}
                />
            </View>
            <Animated.View style={[animatedStyle, { backgroundColor: "#fff", flex: 1 }]}>
                <TextInput
                    value={textInput}
                    placeholder='Write here'
                    mode="outlined"
                    multiline={true}
                    ref={inputRef}
                    textColor='#444'
                    onChangeText={(e) => setTextInput(e)}
                    outlineStyle={{ borderWidth: 0, borderRadius: 0 }}
                    style={{ backgroundColor: "#fff", paddingBottom: 14, flex: 1 }}
                />
                <View style={styles.imgContainer}>
                    <FlatList
                        ref={flatListRef}
                        horizontal
                        keyboardShouldPersistTaps="always"
                        showsHorizontalScrollIndicator={false}
                        data={imageData}
                        keyExtractor={item => item.fileName + Math.random()}
                        renderItem={({ item }) => (
                            <>
                                <Image style={styles.img} source={{ uri: item.uri }} resizeMode="cover" />
                                <Mci name="window-close" size={24} color="#444" style={styles.rmImg}
                                    onPress={() => { setImageData(prev => prev.filter(i => i.uri !== item.uri)) }}
                                />
                            </>
                        )}
                    />
                    <View style={styles.bottomView}>
                        <Sli name="camera" size={28} onPress={() => setCameraOn(true)} />
                        <Ant name="picture" size={28} color="#333" onPress={openGallery} />
                    </View>
                </View>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    bottomView: {
        width: "100%",
        height: 56,
        paddingEnd: 14,
        columnGap: 32,
        flexDirection: "row-reverse",
        alignItems: "center",
    },
    cameraBtn: {
        width: 80,
        height: 80,
        position: "absolute",
        bottom: 40, zIndex: 1,
        borderRadius: 60,
        borderWidth: 4,
        borderColor: "#66b",
        backgroundColor: "transparent",
        justifyContent: "center",
        alignItems: "center",
        alignSelf: "center"
    },
    header: {
        height: 56,
        paddingHorizontal: 12,
        marginBottom: 20,
        zIndex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    img: {
        width: 130,
        height: 200,
        borderRadius: 16,
        marginHorizontal: 2,
    },
    imgContainer: {
        paddingHorizontal: 8,
        // marginTop: "auto",
        // marginBottom: 8
    },
    innerCameraBtn: {
        width: 80,
        height: 80,
        backgroundColor: "#fff",
        borderRadius: 60
    },
    rmImg: {
        position: "absolute",
        right: 7,
        top: 5
    },
});