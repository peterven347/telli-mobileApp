import * as Keychain from "react-native-keychain"
import { io } from "socket.io-client"
import { useToken } from "../store/useStore"

// export const url = "http://10.170.125.133:3000"
export const url = "http://130.162.52.49:3000"  //org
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
   
export const socketEmit = (e, data) => {
    socket.emit(e, data)
};

const refreshSocketToken = (token) => {
    socket.auth.token = token
    socket.connect()
};

export const refreshAccessToken = async () => {
    socket.disconnect()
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
        if (res.message === "TokenExpiredError") {
            await useToken.getState().setAccessToken("");
        }
        return null
    }
};