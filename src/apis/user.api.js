import { url } from "./socket"
import { useQuery } from "@tanstack/react-query"
import { useToken } from "../store/useStore"

export const USER_URL = `${url}/user`

const searchUsers = async (text) => {
    const { accessToken } = useToken.getState()
    const httpCall = await fetch(`${USER_URL}/search?text=${text}`, {
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    const res = await httpCall.json()
    console.log(res)
    return res
}
export const useSearchUsers = ({ text }) => {
    const trimmed = text?.trim() ?? "";
    return useQuery({
        enabled: trimmed > 2,
        queryKey: ["users", trimmed],
        queryFn: () => searchUsers(trimmed),
        staleTime: 30_000,
    });
};

const getUser = async (username, userId) => {
    const { accessToken } = useToken.getState()
    const params = new URLSearchParams();
    if (username) params.set("username", username);
    if (userId) params.set("userId", userId);
    const httpCall = await fetch(`${USER_URL}/users?${params.toString()}`, {
        headers: {
            Authorization: "Bearer " + accessToken
        }
    })
    if (!httpCall.ok) {
        throw new Error(`Failed to fetch user (${httpCall.status})`)
    }
    const res = await httpCall.json()
    console.log(res)
    return res
}
export const useGetUser = (userId, username) => {
    return useQuery({
        // enabled: Boolean(userId || username),
        queryKey: ["users", { username, userId }],
        queryFn: () => getUser(username, userId),
    });
};