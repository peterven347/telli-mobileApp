export const url = "http://10.226.93.133:3000"
import { io } from "socket.io-client"
import { useToken } from "../store/useStore"

let socket;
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

// export const initSocket = async (accessToken) => {
//     socket = io(url);
//     return socket;
// };

export const connectSocket = () => {
    socket.connect()
};

export const socketEmit = (e, data) => {
    socket.emit(e, data)
};

export const refreshSocketToken = (token) => {
    socket.auth.token = token
    socket.connect()
};

export const disconnectSocket = () => {
    socket.disconnect()
};