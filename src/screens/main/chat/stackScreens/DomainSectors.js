import React, { memo, useEffect, useState } from "react"
import { Dimensions, Image, Pressable, SectionList, StyleSheet, Text, View } from "react-native"
import { Badge } from "react-native-paper"
import { useQuery } from '@realm/react';
import { sectionDate } from "../../../../utils/dateFormats"
import { url } from "../../../../apis/socket";
import { useChatBoxSectorId, useDomain } from "../../../../store/useStore";
import ExitDomainModal from "../ExitDomainModal";
import EditDomainModal from "../EditDomainModal"
import Dropdown from "../../../../components/DropDown"
import Menu from "../../../../components/Menu"

const { width, height } = Dimensions.get("screen")

const CurrDomainHeader = memo(({ i, navigation, dropVisible, setDropVisible, menuVisible, setMenuVisible, setEditDomainModalVisible, setExitDomainModalVisible, dropDownOption, setDropDownOption }) => {
    const domains = useQuery("Domain");
    const { currDomainId } = useDomain()
    const sectors = useQuery('Sector').filtered('domain_id == $0', currDomainId);
    const currDomain = domains.find(i => i._id === currDomainId)

    return (
        <View key={i._id} style={styles.currDomainHeader}>
            <View style={{ flexDirection: "row" }}>
                <Text numberOfLines={1} style={{ width: "74%", fontWeight: "bold", fontSize: 16 }}>{currDomain.name}</Text>
                <View style={{ flexDirection: "row", columnGap: 16, marginLeft: "auto" }}>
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

const RenderItem = ({ navigation, currDomainId, _id, title, unread, item, setChatBoxSectorId, setChatBoxVisible, setFocusTextInput }) => {
    const handlePress = () => {
        if (currDomainId === "ccccccc" && title !== "bot") {
            navigation.navigate("post", { screen: "profile", params: { _id: _id, title: title, routeName: "main" } })
        } else if (currDomainId === "ccccccc" && title === "AI") {
        } else {
            navigation.navigate("sectorDetail", { sectorId: _id })
        }
    }
    return (
        <Pressable style={styles.renderItem} onPress={() => {
            setChatBoxVisible(true);
            setChatBoxSectorId(_id);
            navigation.getParent()?.setOptions({
                tabBarStyle: { display: 'none' },
            });
        }}>
            <View style={{ flexDirection: "row", alignItems: "center", width: width - 75, paddingEnd: 3 }}>
                <View style={styles.sectionHeader}>
                    <Pressable onPress={handlePress} >
                        <Image source={{ uri: `${url}/chat/sector_img/${_id}`, headers: { Authorization: "Bearer " + "accessToken" } }} style={styles.sectorLogo} />
                    </Pressable>
                    <Text numberOfLines={1} style={{ fontWeight: "600", backgroundColor: title === "bot" ? "#66b" : "transparent", marginStart: 4, borderRadius: 2 }}>{title}</Text>
                </View>
                {unread >= 1 && <Badge size={16} style={{ color: "#fff", backgroundColor: "#66b", margin: "auto", marginRight: 0, marginTop: 8 }} >{unread}</Badge>}
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: width - 75, paddingStart: 2, paddingEnd: 4 }}>
                <Text numberOfLines={1} style={styles.note}>
                    {item.note ? item.note
                        : item.type?.startsWith("image") ? '📷'
                            : item.type?.startsWith("audio") ? '⏺️'
                                : item.type?.startsWith("video") ? '🎞️'
                                    : item.type?.startsWith("application") ? '📄'
                                        : null
                    }
                </Text>
                {
                    item._id
                        ? <Text style={{ fontSize: 10, color: "#0000" }}>{sectionDate(item._id)}</Text>
                        : item.id
                            ? <View style={{ flexDirection: "row", columnGap: 1, top: 5 }}>
                                <Text style={{ fontSize: 10, color: "#0000" }}>
                                    --
                                </Text>
                                <Text style={{ position: "relative", top: -4.2 }}>{":"}</Text>
                                <Text style={{ fontSize: 10, color: "#0000" }}>
                                    --
                                </Text>
                            </View>
                            : null
                }
            </View>
        </Pressable >
    );
};

export default function DomainSectors({ navigation, dropVisible, setDropVisible, chatBoxVisible, setChatBoxVisible, setFocusTextInput }) {
    const domains = useQuery("Domain");
    const sectorsDB = useQuery("Sector")
    const dataDB = useQuery("Data")
    const { currDomainId } = useDomain()
    const { setChatBoxSectorId } = useChatBoxSectorId()
    const [menuVisible, setMenuVisible] = useState(false)
    const [editDomainModalVisible, setEditDomainModalVisible] = useState(false)
    const [exitDomainModalVisible, setExitDomainModalVisible] = useState(false)
    const [dropDownOption, setDropDownOption] = useState("all")

    let currDomain = domains.find(i => i._id === currDomainId)
    const getSections = () => {
        switch (dropDownOption) {
            case "unread":
                return sectorsDB
                    .filtered("domain_id == $0 AND unread > 0", currDomainId)
                    .sorted("time", true);

            case "sort A-Z":
                return sectorsDB
                    .filtered("domain_id == $0", currDomainId)
                    .sorted("title", false);

            default:
                return sectorsDB
                    .filtered("domain_id == $0", currDomainId)
                    .sorted("time", true);
        }
    };

    const sections = getSections()
        .map(sector => {
            const results = dataDB
                .filtered("sector_id == $0", sector._id)
                // .filtered("sector_id == $0 AND dateInfo == $1", sector._id, null)
                .sorted("createdAt", true);
            return {
                ...sector,
                title: sector.title,
                data: results.length > 0 ? [{ _id: results[0]._id, id: results[0].id, note: results[0].note, type: results[0].type }] : [{}],
            };
        }) ?? [];

    return (
        <View style={styles.domainSectors}>
            <View>
                {editDomainModalVisible && <EditDomainModal _id={currDomainId} editDomainModalVisible={editDomainModalVisible} setEditDomainModalVisible={setEditDomainModalVisible} />}
                {exitDomainModalVisible && <ExitDomainModal domain={currDomain?.name} exitDomainModalVisible={exitDomainModalVisible} setExitDomainModalVisible={setExitDomainModalVisible} />}
            </View>

            {domains && currDomainId && (
                (() => {
                    const matchedDomain = domains.find(i => i._id === currDomainId)
                    return matchedDomain ?
                        <CurrDomainHeader
                            key={matchedDomain._id} i={matchedDomain} navigation={navigation}
                            dropVisible={dropVisible} setDropVisible={setDropVisible}
                            menuVisible={menuVisible} setMenuVisible={setMenuVisible}
                            setEditDomainModalVisible={setEditDomainModalVisible} setExitDomainModalVisible={setExitDomainModalVisible}
                            dropDownOption={dropDownOption} setDropDownOption={setDropDownOption}
                        /> : null;
                })()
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
                        setFocusTextInput={setFocusTextInput}
                    />
                )}
                contentContainerStyle={styles.sectionList}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    currDomainHeader: {
        paddingStart: 4,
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
    domainSectors: {
        flex: 1,
        width: "100%",
        marginStart: 74,
        backgroundColor: "#fff",
    },
    note: {
        width: "76%",
        fontSize: 14,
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
        paddingStart: 4,
        backgroundColor: "#fff",
        paddingEnd: 6,
        paddingTop: 56,
        paddingBottom: 86,
    },
    sectionHeader: {
        maxWidth: "70%",
        flexDirection: "row",
        // flexGrow: 1,
        // alignSelf: 'flex-start',
        columnGap: 1,
        alignItems: "center",
    },
    sectorLogo: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "#ccc"
    }
})