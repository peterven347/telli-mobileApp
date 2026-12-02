import * as Keychain from "react-native-keychain";
import { useMemo, useState } from "react"
import { getApp } from '@react-native-firebase/app';
import { getMessaging, getToken } from '@react-native-firebase/messaging';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { TextInput } from "react-native-paper"
import { BSON } from "realm";
import { initSocket, url } from "../../apis/socket";
import { useUser, useToken } from "../../store/useStore";

export default function Login({ navigation }) {
    const messaging = useMemo(
        () => getMessaging(getApp()), []
    );
    const { setUser } = useUser()
    const { setAccessToken } = useToken()
    const [message, setMessage] = useState(" ")
    const [email, setEmail] = useState("peterolanrewaju22@gmail.com")
    const [password, setPassword] = useState("123456")
    const [passwordVisible, setPasswordVisible] = useState(false)
    const [btnActive, setBtnActive] = useState(true)

    const login = async () => {
        setMessage("")
        // setBtnActive(false)
        try {
            const fcmToken = await getToken(messaging)
            console.log(fcmToken)
            if (!fcmToken) {
                Alert.alert("connect to internet")
                return
            }
            const val = await fetch(`${url}/user/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: email,
                    password: password,
                    fcmToken: fcmToken
                })
            })
            const res = await val.json() //check
            console.log(res)
            if (res.success === false) {
                setMessage(res.message)
                setBtnActive(true)
            } else if (res.success === true) {
                await setAccessToken(res.accessToken)
                async function connectSocket() {
                    const socket = await initSocket();
                    if (!socket.connected) {
                        socket.connect()
                    }
                }
                connectSocket()
                // setUser({ ...res.user, _id: new BSON.ObjectId(res.user._id) })
                await Keychain.setGenericPassword("refreshToken", res.refreshToken, { service: "refreshToken" });
            }
        } catch (err) {
            console.log(err)
            setMessage(err.message)
        } finally {
            setBtnActive(true)
        }
    }

    return (
        <View style={{ flex: 1, paddingTop: 50 }}>
            <TextInput
                editable={btnActive}
                mode="outlined"
                inputMode="email"
                label="e-mail"
                textContentType="emailAddress"
                value={email}
                onChangeText={setEmail}
                textColor={btnActive ? "#222" : "#aaa"}
                style={styles.textInput}
            />
            <TextInput
                editable={btnActive}
                mode="outlined"
                keyboardType="ascii-capable"
                label="password"
                textContentType="password"
                secureTextEntry={!passwordVisible}
                spellCheck={false}
                caretHidden={true}
                autoCompleteType={false}
                autoCorrect={false}
                value={password}
                onChangeText={setPassword}
                textColor={btnActive ? "#222" : "#aaa"}
                right={<TextInput.Icon icon={passwordVisible ? "eye-off" : "eye"} color={passwordVisible ? "#888" : "#444"} size={20} onPress={() => setPasswordVisible(!passwordVisible)} />}
                style={styles.textInput}
            />
            <TouchableOpacity style={styles.forgotPass}>
                <Text style={{ fontSize: 14, color: "#66b" }}>Forgot password</Text>
            </TouchableOpacity>
            <View style={styles.login}>
                <Text>Don't have an account?  </Text>
                <TouchableOpacity onPress={() => navigation.navigate("signUp")}>
                    <Text style={styles.loginText}>Sign Up </Text>
                </TouchableOpacity>
            </View>
            <TouchableOpacity activeOpacity={0.8} disabled={!btnActive} style={{ ...styles.loginBtn, backgroundColor: btnActive ? "#66b" : "#66ba" }} onPress={login}>
                <Text style={styles.text}>Login</Text>
            </TouchableOpacity>
            {message ?
                <Text style={styles.message}>
                    {message}
                </Text>
                :
                <ActivityIndicator color="#66b" />
            }
        </View>
    )
}

const styles = StyleSheet.create({
    forgotPass: {
        width: '90%',
        height: 45,
        marginTop: 12,
        paddingStart: 2,
        justifyContent: "center",
        alignSelf: "center"
    },
    login: {
        width: '90%',
        height: 45,
        marginTop: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "center"
    },
    loginBtn: {
        width: "90%",
        height: 50,
        marginTop: 60,
        marginBottom: 15,
        borderRadius: 10,
        columnGap: 12,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        alignSelf: "center",
    },
    loginText: {
        fontSize: 16,
        color: "#66b",
    },
    message: {
        color: "#d00",
        textAlign: "center"
    },
    text: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#fff",
    },
    textInput: {
        width: "90%",
        marginBottom: 12,
        backgroundColor: "#fffd",
        alignSelf: "center"
    },
}) 