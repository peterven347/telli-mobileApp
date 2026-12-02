import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import Mci from 'react-native-vector-icons/MaterialCommunityIcons';
import Ion from 'react-native-vector-icons/Ionicons';
import { Avatar, RadioButton, TextInput } from 'react-native-paper';
import { Easing } from 'react-native-reanimated';
import { useRealm } from '@realm/react';
import { BSON } from 'realm';
import { refreshAccessToken, url } from '../../../../apis/socket';
import { updateImg } from '../../../../apis/chat.api';
import { useCloudName, useDelegateContact, useDomain, useDomainImg, useToken, useUser } from "../../../../store/useStore";
import showSnackBar from '../../../../utils/snackBar';
import BottomSheetForImg from '../BottomSheetForImg';
const emailRegex = /^(?=.{1,256}$)(?=.{1,64}@.{1,255}$)(?=[^@]+@[^@]+\.[a-zA-Z]{2,63}$)^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

export default function AddDomain({ navigation }) {
    const realm = useRealm()
    const bottomSheetRef = useRef(null);
    const indexRef = useRef(null)
    const cloudName = useCloudName()
    const { setCurrDomainId } = useDomain()
    const { domainImgUri, setDomainImgUri, sectorImgUri, setSectorImgUri } = useDomainImg()
    const { accessToken } = useToken()
    const { user } = useUser()
    const { selected, setSelected } = useDelegateContact()
    const [checked, setChecked] = useState("public")
    const [domainName, setDomainName] = useState("")
    const [sectorName, setSectorName] = useState("")
    const [cacheContact, setCacheContact] = useState([])
    const [imgisForSector, setImgisForSector] = useState(false)
    const [delegates, setDelegates] = useState([{ id: 1, email: "", res: "" }]);

    const scrollRef = useRef(null)

    const createDomain = async () => {
        Keyboard.dismiss()
        if (!domainName || !sectorName) {
            showSnackBar("Incomplete Data")
            return
        }
        try {
            const emails = [
                ...new Set(
                    delegates
                        .map((i) => i.email)
                        .filter((email) => email && email !== user.email && emailRegex.test(email))
                ),
            ];

            const phones = [...new Set(selected.flatMap((i) => i.phoneNumbers))];

            const payload = {
                name: domainName,
                status: checked,
                title: sectorName,
                delegates: [...emails, ...phones].join(","),
            };

            const httpCall = await fetch(`${url}/chat/domain`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + accessToken,
                },
                body: JSON.stringify(payload),
            });

            const res = await httpCall.json()
            if (res.error === 'Unauthorized') {
                let accessToken_ = await refreshAccessToken()
                console.log(accessToken)
                if (accessToken_) {
                    createDomain()
                }
            } else if (res.success === false) {
                showSnackBar(res.message)
            } else if (res.success === true) {
                console.log(99999)
                // realm.write(() => {
                //     realm.create("Sector", {
                //         ...res.sector,
                //         _id: new BSON.ObjectId(res.sector._id),
                //         creator_id: new BSON.ObjectId(res.sector.creator_id),
                //         domain_id: new BSON.ObjectId(res.sector.domain_id),
                //         members: res.sector.members.map(i => ({ ...i, _id: new BSON.ObjectId(i._id) }))
                //     })
                //     realm.create("Domain", {
                //         ...res.domain,
                //         _id: new BSON.ObjectId(res.domain._id),
                //         creator_id: new BSON.ObjectId(res.domain.creator_id)
                //     })
                // })
                const domainImgSuccess = await updateImg(domainImgUri.uri, res.domain._id, "sectors")
                const sectorImgSuccess = await updateImg(sectorImgUri.uri, res.sector._id, "sectors")
                console.log(domainImgSuccess)
                console.log(sectorImgSuccess)

                // setDelegates([{ id: 1, email: "", res: "" }])
                // setSectorName("")
                // setDomainName("")
                // setDomainImgUri({})
                // setSectorImgUri({})
                // setCurrDomainId(res.domain._id)
                // navigation.navigate("main")
            }
        } catch (err) {
            console.log(err)
        }
    };

    const handleSheetChanges = useCallback((index) => {
        indexRef.current = index;
    }, []);

    const showBottomSheet = () => {
        if (Keyboard.isVisible()) {
            Keyboard.dismiss()
            setTimeout(() => {
                bottomSheetRef
                    .current.snapToIndex(1, {
                        duration: 200,
                        easing: Easing.out(Easing.ease)
                    })
            }, 370)
        } else {
            bottomSheetRef
                .current.snapToIndex(1, {
                    duration: 200,
                    easing: Easing.out(Easing.ease)
                })
        }
    };

    const renderBackdrop = useCallback(
        (props) => (
            <BottomSheetBackdrop
                {...props}
                disappearsOnIndex={-1}
                appearsOnIndex={0}
            />
        ), []);

    useEffect(() => {
        const backAction = () => {
            if (indexRef.current == 1) {
                bottomSheetRef.current?.close();
                return true;
            }
            return false;
        };

        const backHandler = BackHandler.addEventListener(
            'hardwareBackPress', backAction
        );

        return () => backHandler.remove();
    }, []);

    return (
        <View style={{ backgroundColor: "#fff", flex: 1 }}>
            <View style={{ flexDirection: "row" }}>
                <Pressable style={styles.domainImgView} onPress={() => { showBottomSheet(); setImgisForSector(false) }}>
                    {
                        domainImgUri.uri ? <Image source={{ uri: domainImgUri.uri }} width={100} height={100} style={{ borderRadius: 4 }} /> :
                            <Mci name="image-outline" size={26} color="#66b" />
                    }
                </Pressable>
                <View>
                    <TextInput
                        placeholder="Domain Name"
                        value={domainName}
                        textColor="#000b"
                        mode="outlined"
                        maxLength={100}
                        multiline={false}
                        outlineStyle={{ borderWidth: 0, borderBottomWidth: 1, marginBottom: 18, marginStart: 0 }}
                        style={{ width: "71%", backgroundColor: "#fff", marginTop: 8, marginStart: 22 }}
                        onChangeText={setDomainName}
                    />
                    <View style={{ flexDirection: "row", columnGap: 50 }}>
                        <RadioButton.Item
                            label="public"
                            value="public"
                            status={checked === "public" ? "checked" : "unchecked"}
                            color='#339'
                            rippleColor="#fff"
                            labelStyle={{ color: "#333" }}
                            position='leading'
                            onPress={() => setChecked("public")}
                        />
                        <RadioButton.Item
                            label="private"
                            value="private"
                            status={checked === "private" ? "checked" : "unchecked"}
                            color='#339'
                            rippleColor="#fff"
                            labelStyle={{ color: "#333" }}
                            position='leading'
                            onPress={() => setChecked("private")}
                        />
                    </View>
                </View>
            </View>


            <ScrollView
                ref={scrollRef}
                onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
                keyboardShouldPersistTaps="always"
                style={{ marginHorizontal: 26, borderTopLeftRadius: 8, borderTopRightRadius: 8 }}
                contentContainerStyle={{ paddingBottom: 60 }}
            >
                <>
                    <Text style={{ paddingStart: 25, color: "#444", marginTop: 38 }}>Add  sector</Text>
                    <View style={{ flexDirection: "row" }}>
                        <Pressable style={styles.sectorImgView} onPress={() => { showBottomSheet(); setImgisForSector(true) }}>
                            {
                                sectorImgUri.uri ? <Image source={{ uri: sectorImgUri.uri }} width={100} height={100} style={{ borderRadius: 4, borderRadius: 50 }} /> :
                                    <Mci name="image-outline" size={26} color="#66b" />
                            }
                        </Pressable>
                        <TextInput
                            // label={`sectorName`}
                            value={sectorName}
                            textColor="#000b"
                            placeholder="sector name"
                            placeholderTextColor="#ccc"
                            mode="outlined"
                            maxLength={50}
                            multiline={false}
                            dense={true}
                            returnKeyType='next'
                            outlineStyle={{ borderWidth: 0, borderBottomWidth: 1, marginBottom: 32, marginStart: 0 }}
                            style={{ width: "60%", backgroundColor: "#fff", marginTop: 8, marginStart: 22 }}
                            onChangeText={setSectorName}
                        />
                        {
                            sectorImgUri ?
                                <TouchableOpacity style={{ flexDirection: "row", alignItems: "center" }} onPress={() => setDomainImgUri("")}>
                                </TouchableOpacity> :
                                <View style={{ flexDirection: "row" }}>
                                    {/* <Ion name="image-outline" size={16} color="#66b" marginStart={2} /> */}
                                </View>
                        }
                    </View></>
                {checked === "private" &&
                    <>
                        <View style={{ flexDirection: "row", marginTop: 24 }}>
                            <Text onPress={() => navigation.navigate("addContacts")} style={{ backgroundColor: "#66b", borderRadius: 4, padding: 2, paddingHorizontal: 5, color: "#fff", marginBottom: 16, marginStart: 22 }}>add members</Text>
                        </View>
                        {[...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected, ...selected].map((i) => (
                            <View key={i.recordID + Math.random()} style={[{ marginBottom: 9, gap: 8 }, styles.delegatesContainer]}>
                                <Avatar.Image size={36} source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${cacheContact.find(j => j.number == i)?._id}` }} />
                                <Text>{i.displayName}</Text>
                                {/* <Text>{JSON.stringify(i)}</Text> */}
                                <Mci
                                    name="minus-circle"
                                    color='#f009'
                                    size={26}
                                    marginBottom={2}
                                    marginStart="auto"
                                    onPress={() => setSelected(selected.filter(dc => dc.recordID !== i.recordID))}
                                />
                            </View>
                        ))}
                    </>
                }
            </ScrollView>
            <Text style={{ margin: 120 }} onPress={createDomain}>done</Text>
            <BottomSheet
                ref={bottomSheetRef}
                index={-1}
                enablePanDownToClose={true}
                snapPoints={['55%']}
                handleIndicatorStyle={{ backgroundColor: "#66b" }}
                handleStyle={styles.handleStyle}
                enableOverDrag={false}
                backdropComponent={renderBackdrop}
                opacity={0.9}
                onChange={handleSheetChanges}
                backgroundStyle={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
            >
                <BottomSheetView style={styles.bottomSheetView}>
                    <BottomSheetForImg bottomSheetRef={bottomSheetRef} imgisForSector={imgisForSector} />
                </BottomSheetView>
            </BottomSheet>
        </View>
    )
}

const styles = StyleSheet.create({
    bottomSheetView: {
        flex: 1,
        paddingTop: 16,
        backgroundColor: "#fff4"
    },
    delegatesContainer: {
        width: "90%",
        paddingStart: 18,
        flexDirection: "row",
        alignItems: "center",
        // backgroundColor: "red"
    },
    handleStyle: {
        backgroundColor: "#fff4",
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20
    },
    domainImgView: {
        width: 100,
        height: 100,
        borderRadius: 8,
        borderWidth: 2,
        marginStart: 26,
        marginTop: 8,
        borderColor: "#ccc",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
    sectorImgView: {
        width: 90,
        height: 90,
        borderRadius: 50,
        borderWidth: 2,
        marginStart: 14,
        marginTop: 8,
        borderColor: "#ccc",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
})
