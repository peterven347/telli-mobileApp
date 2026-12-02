import React, { useEffect } from 'react';
import { Alert, Animated, Pressable, Share, StyleSheet, useAnimatedValue, View } from 'react-native';
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import showSnackBar from '../utils/snackBar';
import { useQuery, useRealm } from '@realm/react';
import { BSON } from 'realm';

const onShare = async (data) => {
    try {
        const result = await Share.share({
            message: data,
        });
        if (result.action === Share.sharedAction) {
            if (result.activityType) {
                // shared with activity type of result.activityType
            } else {
                // shared
            }
        } else if (result.action === Share.dismissedAction) {
            // dismissed
        }
    } catch (error) {
        Alert.alert(error.message);
    }
}

export default function Menu({ navigation, currDomain, menuVisible, setMenuVisible, setEditDomainModalVisible, setExitDomainModalVisible }) {
    const realm = useRealm()

    const dropdownAnim = useAnimatedValue(0)
    const dropdownHeight = dropdownAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 260],
    })
    const hideMenu = () => {
        setTimeout(() => {
            setMenuVisible(false)
        }, 300)
    }
    const pinnedCount = useQuery("Domain").filtered("pinned == $0", true)
    const target = realm.objectForPrimaryKey("Domain", currDomain._id);
    const pinDomain = async (_id) => {
        if (pinnedCount >= 5 && target && !target.pinned) {
            showSnackBar("You can only pin up to 5 domains")
            return
        }
        realm.write(() => {
            const item = realm.objectForPrimaryKey("Domain", _id);
            if (item) {
                item.pinned = !item.pinned;
            }
        });

        hideMenu()
    }

    useEffect(() => {
        if (menuVisible) {
            Animated.timing(dropdownAnim, {
                toValue: 1,
                duration: 220,
                useNativeDriver: false
            }).start()
        } else {
            Animated.timing(dropdownAnim, {
                toValue: 0,
                duration: 220,
                useNativeDriver: false
            }).start();
        }
    }, [menuVisible])

    return (
        <Pressable hitSlop={3} onPress={() => setMenuVisible(true)}>
            <Mci name="dots-vertical" size={24} color="#444" onPress={() => setMenuVisible(prev => !prev)} />
            {menuVisible &&
                <Animated.View style={[styles.dropdown, { height: dropdownHeight }]}>
                    <Mci name="plus" color="#eee" size={26} onPress={() => {
                        hideMenu();
                        currDomain._id.equals(new BSON.ObjectId("cccccccccccccccccccccccc")) ?
                            navigation.navigate("addContacts", { _id: "cccccccccccccccccccccccc" })
                            :
                            navigation.navigate("addSector", { _id: currDomain._id.toString(), status: currDomain.status });
                    }} />
                    <Mci name={currDomain?.pinned ? "pin-off" : "pin"} color="#eee" size={24} onPress={() => { pinDomain(currDomain._id) }} />
                    <Mci name="share-variant-outline" size={24} color="#eee" onPress={() => {
                        hideMenu();
                        onShare(currDomain.name)
                    }} />
                    <Mci name="square-edit-outline" color="#eee" size={24} onPress={() => { setEditDomainModalVisible(true); hideMenu() }} />
                    <Mci name="logout" color="#eee" size={24} onPress={() => { setExitDomainModalVisible(true); hideMenu() }} />
                    <View style={{ marginTop: "auto" }} >
                        <Mci name="close" color="#f00" size={24} onPress={() => { setMenuVisible(false) }} />
                    </View>
                </Animated.View>
            }
        </Pressable>
    );
};

const styles = StyleSheet.create({
    dropdown: {
        position: 'absolute',
        top: "10%",
        end: -6,
        backgroundColor: '#444d',
        borderRadius: 2,
        width: 40,
        rowGap: 16,
        alignItems: "center",
        paddingVertical: 4
        // zIndex: 99999
        // overflow: "hidden"
    },
});
