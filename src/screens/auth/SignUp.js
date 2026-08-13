import { use, useState } from "react"
import { ActivityIndicator, Keyboard, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { TextInput } from "react-native-paper"
import { url } from "../../apis/socket"
import * as Keychain from "react-native-keychain"
import { generateKeyPairSync } from 'react-native-quick-crypto';

export default function SignUp({ navigation }) {
    const [message, setMessage] = useState(" ")
    const [resMail, setResMail] = useState("")

    const [userName, setUserName] = useState("Peter")
    const [email, setEmail] = useState("petervenwest1@gmail.com")
    const [password, setPassword] = useState("123456")
    const [phoneNum, setPhoneNum] = useState("9069168889")
    const [country, setCountry] = useState({
        "name": "Nigeria",
        "code": "NG",
        "dial_code": "+234",
        "flag": "🇳🇬"
    })
    const [countryCode, setCountryCode] = useState("+234")
    const [disabled, setDisabled] = useState(false)
    const passwordRegex = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    const signup = async () => {
        Keyboard.dismiss()
        setMessage("")
        setResMail("")
        setDisabled(true)

        const { publicKey, privateKey } = generateKeyPairSync('rsa', {
            modulusLength: 2048,
            publicKeyEncoding: { type: 'spki', format: 'pem' },
            privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
        });

        try {
            const val = await fetch(`${url}/user/sign-up`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: email.trim(),
                    user_name: userName.trim(),
                    phone_number: country.dial_code + phoneNum.trim(),
                    country_code: country.code,
                    publicKey: publicKey,
                    password: password,
                })
            })
            const res = await val.json()
            console.log(res)
            if (res.success) {
                setResMail(email.trim())
                await Keychain.setGenericPassword(
                    publicKey, privateKey,
                    { service: 'com.telli.keys', accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED }
                )
            } else {
                setMessage(res.message)
            }
        } catch (err) {
            setMessage(err.message)
        } finally {
            setDisabled(false)
        }
    }

    return (
        <View style={{ flex: 1, paddingTop: 50 }}>
            <TextInput
                mode="outlined"
                inputMode="text"
                label="First name"
                textContentType="givenName"
                value={userName}
                onChangeText={setUserName}
                textColor="#222"
                left={() => <Text>tyujikl</Text>}
                style={styles.textInput}
            />
            {/* <TextInput
                mode="outlined"
                inputMode="text"
                label="Last name"
                textContentType="familyName"
                value={lastName}
                onChangeText={setLasttName}
                textColor="#222"
                style={styles.textInput}
            /> */}
            <TextInput
                mode="outlined"
                inputMode="email"
                label="Email"
                textContentType="emailAddress"
                value={email}
                onChangeText={setEmail}
                textColor="#222"
                style={styles.textInput}
            />
            <TextInput
                mode="outlined"
                inputMode="tel"
                label="Phone number"
                textContentType="telephoneNumber"
                value={phoneNum}
                onChangeText={(text) => {
                    const value = text.replace(/\D/g, "");
                    setPhoneNum(value.replace(/^0+/, ""));
                }}
                textColor="#222"
                style={styles.textInput}
            />
            <TextInput
                mode="outlined"
                keyboardType="ascii-capable"
                label="Password"
                textContentType="newPassword"
                secureTextEntry={true}
                spellCheck={false}
                caretHidden={true}
                autoCompleteType={false}
                autoCorrect={false}
                value={password}
                onChangeText={setPassword}
                textColor="#222"
                style={styles.textInput}
            />
            <View style={styles.login}>
                <Text>Already have an account?  </Text>
                <TouchableOpacity onPress={() => navigation.navigate("login")}>
                    <Text style={styles.loginText}>Sign In  </Text>
                </TouchableOpacity>
            </View>
            <TouchableOpacity disabled={disabled} activeOpacity={0.8} style={styles.signupBtn} onPress={signup}>
                <Text style={styles.text}>Sign up</Text>
            </TouchableOpacity>
            {message ?
                <Text>
                    {message}{" "}
                </Text> :
                resMail ?
                    <Text style={{ textAlign: "center" }} onPress={async () => await Linking.openURL('https://gmail.app.goo.gl')}>
                        open
                        <Text style={{ color: "#66b" }}>
                            {" "}{resMail}
                        </Text>
                    </Text>
                    :
                    <ActivityIndicator color="#66b" />
            }
        </View>
    )
}

const styles = StyleSheet.create({
    login: {
        width: '90%',
        height: 45,
        marginTop: 16,
        flexDirection: "row",
        // backgroundColor: "blue",
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "center"
    },
    loginText: {
        fontSize: 16,
        color: "#66b",
    },
    signupBtn: {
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
        backgroundColor: "#66b",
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