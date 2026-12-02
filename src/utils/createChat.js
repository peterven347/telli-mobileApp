import countries from "./dial_codes_and_flags.json";
import { useToken } from "../store/useStore"
import { schemas } from "../db/schema";
import Realm, { BSON } from 'realm';
import { url } from "../apis/socket";
import { refreshAccessToken } from "../apis/socket";
import { Alert } from "react-native";
import { findContactByPhoneNumber } from "./findContactByPhoneNumber";

function midnightTimestamp() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
}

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

// const findContactByPhoneNumber = async (number) => {
//     const { contactList } = useDelegateContact.getState(state => state.contactList)
//     const cache = {}
//     const key = number.trim();
//     if (cache[key]) return cache[key];
//     const match = contactList.find(contact =>
//         contact.phoneNumbers?.some(i =>
//             cleanPhoneNumber(i) == number
//         )
//     )
//     if (match) {
//         cache[key] = match.displayName
//         return match.displayName
//     }
//     return number
// }

const getPublicKey = async (id) => {
    try {
        let accessToken = useToken.getState().accessToken
        const httpCall = await fetch(`${url}/user/public-key/${id}`, {
            headers: {
                Authorization: "Bearer " + accessToken,
            }
        })
        const res = await httpCall.json()
        if (res.exp) {
            let accessToken_ = await refreshAccessToken()
            if (accessToken_) {
                getPublicKey()
            }
        } else if (res.publicKey) {
            return res.publicKey
        }
    } catch (err) {
        console.log(err)
    }
}

export const createChat = async (phoneNumber, data) => {
    if (!phoneNumber) {
        Alert.alert("cant create chat")
        return
    }
    const publicKey = data.domain_id === "ccccccc" ? await getPublicKey(data.sector_id) : null
    const number = await cleanPhoneNumber(phoneNumber)
    const title = await findContactByPhoneNumber(number)
    const realm = await Realm.open({ schema: schemas })
    try {
        realm.write(() => {
            realm.create("Sector",
                {
                    _id: new BSON.ObjectId(data.sector_id),
                    domain_id: new BSON.ObjectId(data.domain_id),
                    title: title,
                    status: "private",
                    publicKey: publicKey || null,
                    lastMessageId: new BSON.ObjectId(data.id)
                })
            realm.create("Data",
                {
                    ...data,
                    id: new BSON.ObjectId(data.id),
                    domain_id: new BSON.ObjectId(data.domain_id),
                    sector_id: new BSON.ObjectId(data.sector_id),
                    creator_id: new BSON.ObjectId(data.creator_id)
                })
            realm.create("Data",
                {
                    id: new BSON.ObjectId(),
                    type: "date-info",
                    domain_id: new BSON.ObjectId(data.domain_id),
                    sector_id: new BSON.ObjectId(data.sector_id),
                    creator_id: "user", createdAt: midnightTimestamp()
                })
        })
    } catch (err) {
        const match = err.message.match(/existing primary key value '([^']+)'/);
        const primaryKey = match ? match[1] : null;
        console.log("primaryKey", primaryKey);
    }
}