import React, { useEffect, useRef, useState } from "react";
import { BackHandler, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDomainImg } from "../../../store/useStore"
import { pick, types } from '@react-native-documents/picker'
import { Camera, useCameraDevice, useCameraPermission, usePhotoOutput } from "react-native-vision-camera"
import Ant from "react-native-vector-icons/AntDesign";
import Sli from "react-native-vector-icons/SimpleLineIcons";

export default function ButtomSheetForImg({ bottomSheetRef, imgisForSector }) {
    const { setDomainImgUri, setSectorImgUri } = useDomainImg()
    const indexRef = useRef(null);
    const camera = useRef(null)
    const { hasPermission, requestPermission } = useCameraPermission()
    const [cameraOn, setCameraOn] = useState(false)
    const [camSide, setCamSide] = useState("back")
    const device = useCameraDevice(camSide);
    const photoOutput = usePhotoOutput();
    const [isReady, setIsReady] = useState(false);


    const rotateCamera = () => {
        if (camSide === "back") {
            setCamSide("front")
        } else {
            setCamSide("back")
        }
    }

    const camCapture = async () => {
        try {
            const photo = await photoOutput.capturePhoto({}, {});
            const tempPath = await photo.saveToTemporaryFileAsync();
            photo.dispose();

            const fileName = `${Date.now()}.jpg`;
            const permanentPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;

            await RNFS.moveFile(tempPath, permanentPath);
            const fileUri = `file://${permanentPath}`;
            setCameraOn(false)
            if (imgisForSector) {
                setSectorImgUri({ fileName: fileName, type: "image/jpeg", uri: fileUri })
            } else {
                setDomainImgUri({ fileName: fileName, type: "image/jpeg", uri: fileUri66666666 })
            }
        } catch (err) {
            console.log(err)
        }
    }

    const openGallery = async () => {
        const file = await pick({
            mode: "import",
            allowMultiSelection: false,
            type: [types.images]
        })
        bottomSheetRef.current.close()
        if (imgisForSector) {
            setSectorImgUri({ fileName: file[0].name, type: file[0].type, uri: file[0].uri })
        } else {
            setDomainImgUri({ fileName: file[0].name, type: file[0].type, uri: file[0].uri })
        }
    }


    useEffect(() => {
        if (!hasPermission) requestPermission()
    }, [hasPermission, requestPermission])


    useEffect(() => {
        const backAction = () => {
            if (indexRef?.current !== null && indexRef?.current !== -1) {
                bottomSheetRef.current.close()
                return true;
            } else {
                return false
            }
        };
        const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
        return () => backHandler.remove();
    }, [])

    return (
        <View>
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


            <View style={styles.titleView}>
                <Text style={styles.title}>Select domain image</Text>
            </View>
            <Pressable style={styles.pressables} onPress={() => setCameraOn(true)}>
                <View style={styles.iconBg}>
                    <Sli name="camera" size={20} color="#119" />
                </View>
                <Text style={styles.text}>Take a photo</Text>
            </Pressable>
            <Pressable style={styles.pressables} onPress={openGallery}>
                <View style={styles.iconBg}>
                    <Ant name="picture" size={21} color="#119" />
                </View>
                <Text style={styles.text}>Select from gallery</Text>
            </Pressable>
            <TouchableOpacity activeOpacity={0.8} style={[styles.pressables, styles.cancel]} onPress={() => bottomSheetRef.current.close()}>
                <Text style={styles.text}>Cancel</Text>
            </TouchableOpacity>
        </View>
    )
}

const styles = StyleSheet.create({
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
    cancel: {
        height: 50,
        paddingEnd: 12,
        marginTop: 40,
        backgroundColor: "#cccd",
        justifyContent: "center",
    },
    iconBg: {
        width: 40,
        height: 40,
        borderRadius: 8,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#44b6"
    },
    innerCameraBtn: {
        width: 80,
        height: 80,
        backgroundColor: "#fff",
        borderRadius: 60
    },
    pressables: {
        width: "90%",
        height: 70,
        borderWidth: 0.5,
        borderRadius: 10,
        columnGap: 12,
        paddingStart: 12,
        marginBottom: 12,
        borderColor: "#bbb",
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "center",
        backgroundColor: "#fff",
    },
    text: {
        fontSize: 18,
        fontWeight: 700,
        color: "#444"
    },
    title: {
        color: "#999",
        fontWeight: "500",
    },
    titleView: {
        width: "90%",
        marginBottom: 6,
        alignSelf: "center"
    }
})