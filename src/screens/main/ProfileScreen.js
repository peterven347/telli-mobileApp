import React, { useEffect, useRef, useState } from "react"
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, StyleSheet,ScrollView, Switch, Text, TouchableOpacity, View } from "react-native"
import { TextInput } from "react-native-paper"
import { useIsFocused } from "@react-navigation/native"
import { useSettings, useToken, useUser } from "../../store/useStore"
import Feather from "react-native-vector-icons/Feather"
import Ion from "react-native-vector-icons/Ionicons"
import Oct from "react-native-vector-icons/Octicons";

import Settings from "./profile/Settings"

function TabToggle({ name, active, toggleTabActive, disabled }) {
    return (
        <View style={styles.tabToggles}>
            <Text>{name}</Text>
            <Switch
                value={active}
                disabled={disabled}
                thumbColor={active ? "#fff" : "#f4f3f4"}
                trackColor={{
                    false: active ? "#767577" : "#E0E0E0",
                    true: active ? "#81b0ff" : "#BDBDBD",
                }}
                onValueChange={toggleTabActive}
            />
        </View>
    )
}
export default function ProfileScreen() {
    const { user, setUser } = useUser()
    const { setAccessToken } = useToken()
    const [userName, setUserName] = useState(user?.user_name)
    const [email, setEmail] = useState(user?.email + user?._id)
    const [phoneNum, setPhoneNum] = useState(user?.phone_number)
    const [password, setPassword] = useState("")
    const [newPassword, setNewPassword] = useState("")

    const isFocused = useIsFocused()
    const nameInputRef = useRef(null)
    const [editable, setEditable] = useState(false)
    const [valChanged, setValChanged] = useState(false)
    const [loading, setLoading] = useState(null)
    const [secureTextEntry, setSecureTextEntry] = useState(true)
    const [secureTextEntryA, setSecureTextEntryA] = useState(true)
    const { chatTabActive, toggleChatTabActive, postTabActive, togglePostTabActive, gameTabActive, toggleGameTabActive, tempTabActive, toggleTempTabActive } = useSettings()

    useEffect(() => {
        if (!isFocused && !loading) {
            setEditable(false)
            setValChanged(false)
            setLoading(null)

            setUserName(user?.name)
            setPhoneNum(user?.phoneNum)
        }
    }, [isFocused])

    // useEffect(() => {
    //     if (user?.first_name.toUpperCase() == userName?.toUpperCase() && user?.last_name.toUpperCase() == lastName.toUpperCase() && user?.phoneNum == phoneNum) {
    //         setValChanged(false)
    //     } else {
    //         setValChanged(true)
    //     }
    // }, [userName, lastName, phoneNum])

    const editDetail = async () => {
        setEditable(false)
        setValChanged(false)
        setLoading("1")
        const val = await fetch(`${url}/api/user/.....................................`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                // first_name: userName,
                // last_name: lastName,
                // email: email,
                // phone_number: phoneNum,
                // password: password,
            })
        })
        const res = await val.json()
        // console.log(res)
        setLoading(null)
        setEditable(true)
    }


    return (
        <KeyboardAvoidingView style={{ flex: 1, paddingTop: 16 }}>
            <View style={styles.topIconsView}>
                <Ion name="settings" size={20} color="#444" style={styles.topIcons} />
                <Feather name="edit" size={20} color="#444" style={styles.topIcons} onPress={() => { !loading && setEditable(true) }} />
            </View>
            <TextInput
                mode="outlined"
                inputMode="text"
                label="First name"
                textContentType="givenName"
                value={userName}
                editable={editable}
                textColor={editable ? "#222" : "#999"}
                onChangeText={setUserName}
                outlineStyle={{ borderWidth: 0.7 }}
                style={styles.textInput}
            />
            <TextInput
                mode="outlined"
                inputMode="tel"
                label="Phone number"
                textContentType="telephoneNumber"
                value={phoneNum}
                editable={editable}
                textColor={editable ? "#222" : "#999"}
                outlineStyle={{ borderWidth: 0.7 }}
                style={styles.textInput}
                onChangeText={setPhoneNum}
            />
            <TextInput
                mode="outlined"
                inputMode="email"
                label="Email"
                textContentType="emailAddress"
                value={email}
                editable={false}
                textColor={"#999"}
                outlineStyle={{ borderWidth: 0.7 }}
                style={styles.textInput}
            />

            <View style={styles.titleView}>
                <Text style={styles.title}>Change password</Text>
            </View>

            <TextInput
                mode="outlined"
                keyboardType="ascii-capable"
                label="current password"
                placeholder="********"
                textContentType="password"
                secureTextEntry={secureTextEntry}
                spellCheck={false}
                caretHidden={true}
                autoCompleteType={false}
                autoCorrect={false}
                value={password}
                onChangeText={setPassword}
                textColor="#999"
                outlineStyle={{ borderWidth: 0.7 }}
                style={styles.textInput}
                right={<TextInput.Icon icon={secureTextEntry ? "eye-off" : "eye"} size={20} onPress={() => setSecureTextEntry(e => !e)} />}
            />
            <TextInput
                mode="outlined"
                keyboardType="ascii-capable"
                label="new password"
                textContentType="newPassword"
                secureTextEntry={secureTextEntryA}
                spellCheck={false}
                caretHidden={true}
                autoCompleteType={false}
                autoCorrect={false}
                value={newPassword}
                onChangeText={setNewPassword}
                textColor="#222"
                outlineStyle={{ borderWidth: 0.7 }}
                style={styles.textInput}
                right={<TextInput.Icon icon={secureTextEntryA ? "eye-off" : "eye"} size={20} onPress={() => setSecureTextEntryA(e => !e)} />}
            />
            {/* <TouchableOpacity style={[styles.save, {marginTop: 10}]} onPress={() => 
                { if (loading== "1"){
                    setLoading("0")
                }
                else{
                    setLoading("1")
                }}}
            >
            <Text style={[styles.text, {color: "#66b", marginStart: 0 }]}>Change password</Text>
            </TouchableOpacity>  */}
            <TouchableOpacity
                activeOpacity={valChanged ? 0.5 : 0.8}
                style={[styles.save, { backgroundColor: valChanged ? "" : "" }]}
                onPress={() => { valChanged && editDetail(); valChanged && Keyboard.isVisible() && Keyboard.dismiss() }}
            >
                <Text style={[styles.text, { color: "#66b" }]}>Save changes</Text>
                {
                    loading === "1" ? <ActivityIndicator animating={true} size={16} />
                        : loading === "0" ? <Oct name="check" size={20} color="#66b3b3" />
                            : <Oct name="check" size={20} color="transparent" />
                }
            </TouchableOpacity>
            <Feather name="more-horizontal" size={30} color="#66b" style={styles.more} onPress={() => setAccessToken("")} />
            <ScrollView>
                <TabToggle name={"Chat"} active={chatTabActive} toggleTabActive={toggleChatTabActive} disabled={!postTabActive && !gameTabActive} />
                <TabToggle name={"Post"} active={postTabActive} toggleTabActive={togglePostTabActive} disabled={!chatTabActive && !gameTabActive} />
                <TabToggle name={"Game"} active={gameTabActive} toggleTabActive={toggleGameTabActive} disabled={!chatTabActive && !postTabActive} />
                <TabToggle name={"temp"} active={tempTabActive} toggleTabActive={toggleTempTabActive} disabled={false} />
            </ScrollView>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    more: {
        width: 64,
        height: 40,
        paddingTop: 5,
        textAlign: "center",
        alignSelf: "center"
    },
    save: {
        width: "90%",
        height: 50,
        marginVertical: 36,
        borderRadius: 10,
        columnGap: 12,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        alignSelf: "center",
    },
    text: {
        fontSize: 16,
        marginStart: 20,
        fontWeight: "bold",
        color: "#fff",
    },
    textInput: {
        width: "90%",
        // height: 40,
        marginBottom: 12,
        backgroundColor: "#fffd",
        alignSelf: "center"
    },
    title: {
        color: "#999",
        fontWeight: "500",
    },
    titleView: {
        width: "90%",
        marginTop: 36,
        marginStart: 4,
        alignSelf: "center"
    },
    topIcons: {
        width: 32,
        height: 32,
        paddingTop: 6,
        textAlign: "center",
        // backgroundColor: "red"
    },
    topIconsView: {
        width: "90%",
        paddingInline: 6,
        marginBottom: 14,
        flexDirection: "row",
        justifyContent: "space-between",
        alignSelf: "center"
    },
        tabToggles: {
        // backgroundColor: "red",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    }
})

