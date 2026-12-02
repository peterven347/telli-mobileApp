import React, { memo, useCallback, useState } from "react"
import { Dimensions, Image, Pressable, SectionList, StyleSheet, Text, View } from "react-native"
import { Badge } from "react-native-paper"
import { useQuery, useRealm } from '@realm/react';
import { BSON } from "realm";
import { sectionDate } from "../../../../utils/dateFormats"
import { useChatBoxSectorId, useCloudName, useDomain } from "../../../../store/useStore";
import ExitDomainModal from "../ExitDomainModal";
import EditDomainModal from "../EditDomainModal"
import Dropdown from "../../../../components/DropDown"
import Menu from "../../../../components/Menu"

const { width } = Dimensions.get("screen")

const CurrDomainHeader = memo(({ i, navigation, dropVisible, setDropVisible, menuVisible, setMenuVisible, setEditDomainModalVisible, setExitDomainModalVisible, dropDownOption, setDropDownOption }) => {
    const { currDomainId } = useDomain()
    const sectors = useQuery('Sector').filtered('domain_id == $0', new BSON.ObjectId(currDomainId));
    const currDomain = useQuery("Domain").filtered("_id == $0", new BSON.ObjectId(currDomainId))[0];

    return (
        <View key={i._id} style={styles.currDomainHeader}>
            <View style={{ flexDirection: "row" }}>
                <Text numberOfLines={1} style={styles.domainName}>{currDomain.name}</Text>
                <View style={styles.dropAndMenu}>
                    <Dropdown
                        dropVisible={dropVisible} setDropVisible={setDropVisible} dropDownOption={dropDownOption} setDropDownOption={setDropDownOption}
                    />
                    <Menu navigation={navigation} currDomain={currDomain}
                        menuVisible={menuVisible} setMenuVisible={setMenuVisible}
                        setEditDomainModalVisible={setEditDomainModalVisible} setExitDomainModalVisible={setExitDomainModalVisible}
                    />
                </View>
            </View>
            <Text>{(sectors.length)} sector{sectors.length > 1 && "s"} {"  "}</Text>
        </View>
    )
})

const DM_ID = "cccccccccccccccccccccccc"

const RenderItem = ({ navigation, currDomainId, _id, title, unread, item, setChatBoxSectorId, setChatBoxVisible, cloudName }) => {
    const handlePress = useCallback(() => {
        setChatBoxSectorId(_id);
        setChatBoxVisible(true);
        navigation.getParent()?.setOptions({ tabBarStyle: { display: 'none' } });
    }, [_id, setChatBoxSectorId, setChatBoxVisible, navigation]);

    const handleNavigate = useCallback(() => {
        if (currDomainId === DM_ID && title !== "bot") {
            navigation.navigate("feed", { screen: "profile", params: { _id, title, routeName: "main" } });
        } else {
            navigation.navigate("sectorDetail", { sectorId: _id });
        }
    }, [currDomainId, title, _id, navigation]);

    return (
        <Pressable style={styles.renderItem} onPress={handlePress}>
            <View style={styles.sectionHeader}>
                <Pressable onPress={handleNavigate} style={styles.headerImg}>
                    <Image source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${_id}` }} style={styles.sectorLogo} />
                    {/* <Image source={{ uri: `https://via.assets.so/game.jpg?w=1280&h=${Math.floor(Math.random() * 100)}` }} style={styles.sectorLogo} /> */}
                    <Text numberOfLines={1} style={[styles.title, { backgroundColor: title === "bot" ? "#66b" : "transparent" }]}>{title}</Text>
                </Pressable>
                {unread > 0 && <Badge size={16} style={styles.badge} >{unread}</Badge>}
            </View>

            <View style={styles.lastItem}>
                <Text numberOfLines={1} style={styles.note}>
                    {item.note ? item.note
                        : item.type?.startsWith("image") ? '📷'
                            : item.type?.startsWith("audio") ? '🎧'
                                : item.type?.startsWith("video") ? '🎞️'
                                    : item.type?.startsWith("application") ? '📄'
                                        : item.type?.startsWith("location") ? '📍'
                                            : null
                    }
                </Text>
                {
                    item._id
                        ? <Text style={styles.timeText}>{sectionDate(item._id)}</Text>
                        : item.id
                            ? <View style={{ flexDirection: "row", columnGap: 1, top: 5 }}>
                                <Text style={styles.timeText}>--</Text>
                                <Text style={{ position: "relative", top: -4.2 }}>:</Text>
                                <Text style={styles.timeText}>--</Text>
                            </View>
                            : null
                }
            </View>
        </Pressable >
    );
};

export default function DomainSectors({ navigation, dropVisible, setDropVisible, setChatBoxVisible }) {
    const realm = useRealm()
    const sectorsDB = useQuery("Sector")
    const { currDomainId } = useDomain()
    const { cloudName } = useCloudName()
    const { setChatBoxSectorId } = useChatBoxSectorId()
    const [menuVisible, setMenuVisible] = useState(false)
    const [editDomainModalVisible, setEditDomainModalVisible] = useState(false)
    const [exitDomainModalVisible, setExitDomainModalVisible] = useState(false)
    const [dropDownOption, setDropDownOption] = useState("all")
    const currDomain = useQuery("Domain").filtered("_id == $0", new BSON.ObjectId(currDomainId))[0]

    const getSections = () => {
        switch (dropDownOption) {
            case "unread":
                return sectorsDB
                    .filtered("domain_id == $0 AND unread > 0", new BSON.ObjectId(currDomainId))
                    .sorted("time", true);

            case "sort A-Z":
                return sectorsDB
                    .filtered("domain_id == $0", new BSON.ObjectId(currDomainId))
                    .sorted("title", false);

            default:
                return sectorsDB
                    .filtered("domain_id == $0", new BSON.ObjectId(currDomainId))
                    .sorted("time", true);
        }
    };

    const sections = getSections()
        .map(sector => {
            const result = sector?.lastMessageId ? realm.objectForPrimaryKey("Data", sector.lastMessageId) : null;
            return {
                ...sector,
                title: sector.title,
                data: result ? [{ _id: result._id, id: result.id, note: result.note, type: result.type }] : [{}],
            };
        }) ?? [];

    return (
        <View style={styles.domainSectors}>
            {editDomainModalVisible && <EditDomainModal _id={new BSON.ObjectId(currDomainId)} editDomainModalVisible={editDomainModalVisible} setEditDomainModalVisible={setEditDomainModalVisible} />}
            {exitDomainModalVisible && <ExitDomainModal domainName={currDomain?.name} exitDomainModalVisible={exitDomainModalVisible} setExitDomainModalVisible={setExitDomainModalVisible} />}

            {currDomain && (
                <CurrDomainHeader
                    key={currDomain._id}
                    i={currDomain}
                    navigation={navigation}
                    dropVisible={dropVisible}
                    setDropVisible={setDropVisible}
                    menuVisible={menuVisible}
                    setMenuVisible={setMenuVisible}
                    setEditDomainModalVisible={setEditDomainModalVisible}
                    setExitDomainModalVisible={setExitDomainModalVisible}
                    dropDownOption={dropDownOption}
                    setDropDownOption={setDropDownOption}
                />
            )}

            <SectionList
                showsVerticalScrollIndicator={false}
                sections={sections}
                keyExtractor={(item) => item._id || item.id}
                renderItem={({ section: { _id, title, unread }, item }) => (
                    <RenderItem
                        navigation={navigation}
                        _id={_id}
                        title={title}
                        unread={unread}
                        item={item}
                        currDomainId={currDomainId}
                        setChatBoxSectorId={setChatBoxSectorId}
                        setChatBoxVisible={setChatBoxVisible}
                        cloudName={cloudName}
                    />
                )}
                contentContainerStyle={styles.sectionList}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    badge: {
        color: "#fff",
        backgroundColor: "#66b",
        margin: "auto",
        marginRight: 0,
        marginTop: 3
    },
    currDomainHeader: {
        paddingStart: 3,
        paddingTop: 8,
        width: width - 75,
        height: 50,
        borderBottomWidth: 0.5,
        borderBottomColor: "#66f",
        backgroundColor: "#fff",
        position: "absolute",
        top: 0,
        zIndex: 1
    },
    domainName: {
        width: "74%",
        fontWeight: "bold",
        fontSize: 16
    },
    domainSectors: {
        flex: 1,
        width: "100%",
        marginStart: 74,
        backgroundColor: "#fff",
    },
    dropAndMenu: {
        columnGap: 16,
        flexDirection: "row",
        marginLeft: "auto"
    },
    lastItem: {
        width: width - 75,
        paddingStart: 2,
        paddingEnd: 4,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        alignItems: "baseline"
    },
    note: {
        width: "76%",
        fontSize: 14,
        paddingStart: 3,
        marginRight: 5,
        fontWeight: '500',
        lineHeight: 20,
        color: '#000b',
        letterSpacing: 0.2,
    },
    renderItem: {
        marginBottom: 7,
        borderBottomWidth: 0.5,
        rowGap: 4,
        borderBottomColor: "#ddd",
    },
    sectionList: {
        width: "100%",
        backgroundColor: "#fff",
        paddingEnd: 6,
        paddingTop: 56,
        paddingBottom: 86,
    },
    headerImg: {
        maxWidth: "70%",
        flexDirection: "row",
        paddingStart: 3,
        alignItems: "center",
    },
    sectionHeader: {
        width: width - 75,
        paddingEnd: 3,
        flexDirection: "row",
        alignItems: "center"
    },
    sectorLogo: {
        width: 30,
        height: 30,
        borderRadius: 17,
        backgroundColor: "#ccc"
    },
    title: {
        marginStart: 4,
        borderRadius: 2,
        fontWeight: "600"
    },
    timeText: {
        fontSize: 10,
        color: "#0000"
    }
})