import React, { useState, useMemo } from "react"
import { FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import Fa5 from "react-native-vector-icons/FontAwesome5"
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { useCloudName, useDelegateContact, useToken } from "../../../../store/useStore"
import countries from "../../../../utils/dial_codes_and_flags.json"
import Overlay from "../../../../components/Overlay"
import { refreshAccessToken, url } from "../../../../apis/socket"
import showSnackBar from "../../../../utils/snackBar"

import { Divider } from "react-native-paper"
import { useObject } from "@realm/react"
import { BSON } from "realm"

export default function EditsectorModal({ navigation, route }) {
    const { sectorId } = route.params
    const { accessToken } = useToken()
    const { cloudName } = useCloudName()
    const { contactList } = useDelegateContact()
    const [delegate, setDelegate] = useState("")
    const [remDialogVisible, setRemDialogVisible] = useState(false)
    const [exitDialogVisible, setExitDialogVisible] = useState(false)
    const [loading, setLoading] = useState(false)

    const sector = useObject("Sector", new BSON.ObjectId(sectorId))

    const cleanPhoneNumber = (input) => {
        const number = input.trim();
        for (let i of countries) {
            if (number.startsWith(i.dial_code)) {
                return number.replace(i, '').replace(/\D/g, '')
            }
        }
        if (number.startsWith("0")) {
            return number.slice(1).replace(/\D/g, '');
        }
        return number.replace(/\D/g, '');
    };

    const findContactByPhoneNumber = useMemo(() => {
        const cache = {}
        return async (number) => {
            const key = number.trim();
            if (cache[key]) return cache[key];

            const match = contactList.find(contact =>
                contact.phoneNumbers?.some(i =>
                    cleanPhoneNumber(i) == (cleanPhoneNumber(number))
                )
            )
            // const result = number
            const result = match ? match.displayName : number
            // cache[key] = result
            return result
        }
    }, [contactList])

    const exitSector = async () => {
        setExitDialogVisible(false)
        setLoading(true)
        try {
            const httpCall = await fetch(`${url}/user/sector/${_id}`, {
                method: "PATCH",
                headers: {
                    Authorization: "Bearer " + accessToken.password,
                }
            })
            const res = await httpCall.json()
            if (res.exp) {
                console.log("exp token")
                let accessToken_ = await refreshAccessToken(url, accessToken)
                if (accessToken_) {
                    exitSector()
                } else {
                    console.log("repeat")
                }
            } else if (res.success === true) {
                console.log("done")
            }
        } catch (err) {
            console.log(err)
            showSnackBar("an error occured") // not working on modals
        } finally {
            setLoading(false)
        }
    }

    const removeDelegete = async () => {
        setRemDialogVisible(false)
        setLoading(true)
        try {
            const httpCall = await fetch(`${url}/remove-delegate/${_id}/${title}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + accessToken.password,
                },
                body: JSON.stringify({ delegate: 12345644949 })
            })
            const res = await httpCall.json()
            if (res.exp) {
                console.log("exp token")
                let accessToken_ = await refreshAccessToken()
                if (accessToken_) {
                    removeDelegete()
                } else {
                    console.log("repeat")
                }
            } else if (res.success === true) {
                console.log("done")
            }
        } catch (err) {
            console.log(err)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Modal
            onRequestClose={() => { navigation.goBack() }}
        >
            {loading && <Overlay />}
            <Pressable style={styles.container} onPress={() => { setRemDialogVisible(false); setExitDialogVisible(false) }}>
                <Pressable style={{ ...styles.modalView, display: remDialogVisible ? "flex" : "none" }} onPress={() => { }}>
                    <Text style={{ fontWeight: "bold" }}>Remove {delegate}? </Text>
                    <View style={styles.dialog}>
                        <Text style={{ ...styles.dialogBtn, backgroundColor: "#f44" }} onPress={removeDelegete}>Yes</Text>
                        <Text style={styles.dialogBtn} onPress={() => setRemDialogVisible(false)}>No </Text>
                    </View>
                </Pressable>
                <Pressable style={{ ...styles.modalView, display: exitDialogVisible ? "flex" : "none" }} onPress={() => { }}>
                    <Text style={{ fontWeight: "bold" }}>Exit {sector.title}? </Text>
                    <View style={styles.dialog}>
                        <Text style={{ ...styles.dialogBtn, color: "#fff", color: "#fff", backgroundColor: "#f44" }} onPress={exitSector}>Yes</Text>
                        <Text style={styles.dialogBtn} onPress={() => setExitDialogVisible(false)}>No </Text>
                    </View>
                </Pressable>


                <View style={styles.sectorImgArea}>
                    <Fa5 name="long-arrow-alt-left" color="#000" size={20} onPress={() => { navigation.goBack() }} style={{alignSelf: "flex"}}/>
                    <Image source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${sectorId}` }} style={styles.sectorImg} />
                    <Text style={{ fontWeight: "bold", fontSize: 16, color: "#444" }}>{sector.title}</Text>
                    <Text style={{ fontSize: 12, color: "#444" }}>{(sector.members).length} member{(sector.members).length > 1 ? "s" : ""}</Text>
                </View>


                <Pressable style={{ flexDirection: "row", height: 20, gap: 6, marginVertical: 10 }} onPress={() => { navigation.navigate("addContacts", { comp: false, sectorName: sector.title }) }}>
                    <Fa5 name="plus" color="#339" marginTop={3} />
                    <Text style={{ fontWeight: "bold", fontSize: 14, color: "#338" }}>add delegate</Text>
                </Pressable>
                <FlatList
                    data={sector.members}
                    keyExtractor={(item) => item._id}
                    renderItem={({ item }) => (
                        <TouchableOpacity activeOpacity={0.7} style={styles.delegate} onLongPress={() => { setDelegate(item); setRemDialogVisible(true) }}>
                            <Image source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${item._id}` }} style={styles.member} />
                            <Text style={{ fontSize: 16, fontWeight: "bold" }}>{item.user_name}</Text>
                        </TouchableOpacity>
                    )}
                />
                <Pressable style={{ flexDirection: "row", height: 20, gap: 6, marginTop: 40 }} onPress={() => setExitDialogVisible(true)}>
                    <Fa5 name="long-arrow-alt-left" color="#f00" marginTop={4} />
                    <Text style={{ fontWeight: "bold", fontSize: 14, color: "" }}>exit {sector.title}</Text>
                </Pressable>
            </Pressable>
        </Modal>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fff",
        paddingStart: 6,
        paddingTop: 6
    },
    delegate: {
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
        marginBottom: 12,
    },
    dialog: {
        width: "100%",
        paddingStart: "56%",
        columnGap: 24,
        flexDirection: "row",
        backgroundColor: "#fff",
    },
    dialogBtn: {
        padding: 6,
        paddingHorizontal: 12,
        borderRadius: 2,
        elevation: 2,
        backgroundColor: "#fff"
    },
    modalView: {
        width: "70%",
        padding: 16,
        borderRadius: 8,
        rowGap: 46,
        elevation: 6,
        alignSelf: "center",
        backgroundColor: "#fff",
        position: "absolute",
        top: "40%",
        zIndex: 2
    },
    member: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#ccc"
    },
    sectorImg: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: "#ccc"
    },
    sectorImgArea: {
        marginTop: 50,
        width: "100%",
        paddingHorizontal: 10,
        alignItems: "center",
        justifyContent: "center",
    }
})