import { useServerTime } from "../src/store/useStore";

const { serverTime } = useServerTime.getState()
export const isSameDay = (timestamp) => {
    const date1 = new Date(timestamp);
    const date2 = Math.max(new Date(Date.now()), serverTime);
    return (
        date1.toLocaleDateString() === new Date(date2).toLocaleDateString()
    );
}