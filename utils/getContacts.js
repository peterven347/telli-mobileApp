import React from 'react';
import Contacts from 'react-native-contacts';
import { createHash } from 'react-native-quick-crypto';
import { useDelegateContact } from '../src/store/useStore';

const refreshContacts = async () => {
    //
}

const getContacts = async () => {
    const { setContactList, contactHash, setContactHash } = useDelegateContact.getState()
    let temp_list = []
    await Contacts.getAll().then(contacts => {
        contacts.forEach(i => {
            let temp = {}
            for (let number of i.phoneNumbers) {
                if (temp.recordID == i.recordID) {
                    temp["phoneNumbers"] = [...new Set([...temp["phoneNumbers"], number.number])]
                } else {
                    temp["recordID"] = (`${i.recordID}` + `${number.id}`)
                    temp["displayName"] = i.displayName
                    temp["phoneNumbers"] = [number.number]
                }
            }
            Object.keys(temp).length > 0 && temp_list.push(temp)
        })
        const _hash = createHash("sha256").update(JSON.stringify(temp_list)).digest('hex')
        if (contactHash !== _hash) {
            refreshContacts()
        }
        setContactList(temp_list)
        setContactHash(_hash)
    })
    // return temp_list
}

export default getContacts;