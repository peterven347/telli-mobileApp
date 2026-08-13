import * as Keychain from "react-native-keychain"
import { io } from "socket.io-client"
import { useToken } from "../store/useStore"

export const url = "http://10.247.132.133:3000"
export let socket;
export const initSocket = async () => {
    if (!useToken.persist.hasHydrated) {
        await new Promise((resolve) => useToken.persist.onFinishHydration(resolve));
    }
    const token = useToken.getState().accessToken;
    if (!token) return null;
    socket = io(url, {
        auth: { token },
        autoConnect: false,
    });
    return socket;
};

export const connectSocket = () => {
    socket.connect()
};

export const socketEmit = (e, data) => {
    socket.emit(e, data)
};


export const disconnectSocket = () => {
    socket.disconnect()
};

const refreshSocketToken = (token) => {
    socket.auth.token = token
    socket.connect()
};

export const refreshAccessToken = async () => {
    disconnectSocket()
    const { accessToken } = useToken.getState();
    const refreshToken = await Keychain.getGenericPassword({ service: "refreshToken" });
    const httpCall = await fetch(`${url}/user/refresh-access-token`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + accessToken
        },
        body: JSON.stringify({
            refreshToken: refreshToken.password,
        })
    })
    const res = await httpCall.json()
    if (res.success === true) {
        refreshSocketToken(res.accessToken)
        await useToken.getState().setAccessToken(res.accessToken);
        return (res.accessToken)
    } else {
        console.log(res)
        if (res.message === "TokenExpiredError") {
            await useToken.getState().setAccessToken("");
        }
        return null
    }
};