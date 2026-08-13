import { useDelegateContact } from "../store/useStore";


export const findContactByPhoneNumber = async (number) => {
    const contactList  = useDelegateContact.getState().contactList
    const cache = {}
    const key = number.trim();
    if (cache[key]) return cache[key];
    const match = contactList.find(contact =>
        contact.phoneNumbers?.some(i =>
            cleanPhoneNumber(i) == number
        )
    )
    if (match) {
        cache[key] = match.displayName
        return match.displayName
    }
    return number
}