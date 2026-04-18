import React, { memo, useState } from "react"
import { Dimensions, Image, Pressable, SectionList, StyleSheet, Text, View } from "react-native"
import { Badge } from "react-native-paper"
import { useQuery } from '@realm/react';
import { sectionDate } from "../../../../../utils/sectionDate"
import { url } from "../../../../apis/socket";
import { useChatBoxSectorId, useDomain } from "../../../../store/useStore";
import ExitDomainModal from "../ExitDomainModal";
import EditDomainModal from "../EditDomainModal"
import Dropdown from "../../../../components/DropDown"
import Menu from "../../../../components/Menu"

const { width, height } = Dimensions.get("screen")
// const timeCompare = (dateString) => {
//     if (!dateString || dateString.length < 8) return null;
//     const timestampHex = dateString.substring(0, 8)
//     const timestamp = parseInt(timestampHex, 16)
//     const milliTime = timestamp * 1000
//     const date = new Date(timestamp * 1000)
//     return milliTime
// }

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

const RenderItem = ({ navigation, currDomainId, _id, title, img, unread, item, setChatBoxSectorId, setChatBoxVisible, setFocusTextInput }) => {
    const handlePress = () => {
        if (currDomainId === "ccccccc" && title !== "AI") {
            navigation.navigate("post", { screen: "profile", params: { _id: _id, title: title, routeName: "main" } })
        } else if (currDomainId === "ccccccc" && title === "AI") {
        } else {
            navigation.navigate("sectorDetail", {})
        }
    }
    return (
        <Pressable style={styles.renderItem} onPress={() => {
            setChatBoxSectorId(_id);
            setChatBoxVisible(true);
            navigation.getParent()?.setOptions({
                tabBarStyle: { display: 'none' },
            });
        }}>
            <View style={{ flexDirection: "row", alignItems: "center", width: width - 75, paddingEnd: 3 }}>
                <View style={styles.sectionHeader}>
                    <Pressable onPress={handlePress} >
                        <Image source={{ uri: `${url}/chat/domain_img/${img || "domainImg.jpg"}`, headers: { Authorization: "Bearer " + "accessToken" } }} style={styles.sectorLogo} />
                    </Pressable>
                    <Text numberOfLines={1} style={{ fontWeight: "600", backgroundColor: title === "AI" ? "#66b" : "transparent", marginStart: 4, borderRadius: 2 }}>{title}</Text>
                </View>
                <Pressable hitSlop={6} style={{ marginLeft: "auto", marginRight: 6 }} onPress={() => { setFocusTextInput(true); setChatBoxSectorId(_id); setChatBoxVisible(true) }}>
                    {unread >= 1 && <Badge size={16} style={{ color: "#fff", backgroundColor: "#66b", }} >{unread}</Badge>}
                </Pressable>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: width - 75, paddingEnd: 2 }} hitSlop={2}>
                <Text numberOfLines={1} style={styles.note}>
                    {item.note ? item.note
                        : item.type?.startsWith("image") ? '📷'
                            : item.type?.startsWith("audio") ? '⏺️'
                                : item.type?.startsWith("video") ? '🎞️'
                                    : null // : '📄'
                    }
                </Text>
                {
                    sectionDate(item._id) ?
                        <Text style={{ fontSize: 10 }}>{sectionDate(item._id)}</Text>
                        :
                        <View style={{ flexDirection: "row", columnGap: 1, top: 5 }}>
                            <Text style={{ fontSize: 10, color: "#000a" }}>
                                --
                            </Text>
                            <Text style={{ position: "relative", top: -4.2 }}>{":"}</Text>
                            <Text style={{ fontSize: 10, color: "#000a" }}>
                                --
                            </Text>
                        </View>
                }
            </View>
        </Pressable >
    );
};

export default function SideComponent({ navigation, dropVisible, setDropVisible, chatBoxVisible, setChatBoxVisible, setFocusTextInput }) {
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
                data: results.length > 0 ? [results[0]] : [],
            };
        }) ?? [];

    return (
        <View style={{ width: "100%", marginStart: 74, flex: 1 }}>
            <View>
                {editDomainModalVisible && <EditDomainModal _id={currDomainId} editDomainModalVisible={editDomainModalVisible} setEditDomainModalVisible={setEditDomainModalVisible} />}
                {exitDomainModalVisible && <ExitDomainModal _id={currDomainId} domain={currDomain?.domain} exitDomainModalVisible={exitDomainModalVisible} setExitDomainModalVisible={setExitDomainModalVisible} />}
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

            <Pressable style={{ flex: 1 }} onPress={() => {
                dropVisible && setDropVisible(false);
                menuVisible && setMenuVisible(false)
            }}>
                <SectionList
                    showsVerticalScrollIndicator={false}
                    sections={sections}
                    keyExtractor={(item) => item._id || item.id}
                    renderItem={({ section: { _id, title, img, unread }, item }) => (
                        <RenderItem
                            navigation={navigation}
                            _id={_id}
                            title={title}
                            img={img}
                            unread={unread}
                            item={item}
                            currDomainId={currDomainId}
                            setChatBoxSectorId={setChatBoxSectorId}
                            setChatBoxVisible={setChatBoxVisible}
                            setFocusTextInput={setFocusTextInput}
                        />
                    )}

                    ListEmptyComponent={
                        <View style={{ flex: 1, marginEnd: 75, marginTop: "18%" }}>
                            <Text style={{ textAlign: "center", fontWeight: 600, letterSpacing: 2 }}>
                                <Text style={{ color: "#66b" }}>hi</Text>
                                <Text style={{ color: "#6eafb2" }}>riis</Text>
                            </Text>
                        </View>
                    }
                    style={styles.sectionList}
                />
            </Pressable>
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
    fullscreenContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "row"
    },
    fullscreenIcons: {
        position: "absolute",
        top: 30,
        start: 22,
        zIndex: 1,
        columnGap: 20,
        flexDirection: "row",
    },
    img: {
        width: "48%",
        height: 110,
        borderRadius: 4,
        marginRight: 2,
        marginBottom: 2,
        backgroundColor: "#ddd",
        flexGrow: 1,
    },
    note: {
        width: "76%",
        fontSize: 14,
        marginRight: 5,
        fontWeight: '500',
        lineHeight: 20,
        color: '#0f1419',
        letterSpacing: 0.2,
    },
    renderItem: {
        marginBottom: 6,
        marginEnd: 30,
        borderBottomWidth: 0.5,
        paddingBottom: 6,
        rowGap: 2,
        borderBottomColor: "#ddd",
    },
    sectionList: {
        width: "100%",
        paddingStart: 4,
        backgroundColor: "#fff",
        paddingEnd: 6,
        paddingTop: 56,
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
    },
    snackBar: {
        width: 150,
        alignSelf: "center",
        position: "absolute",
        bottom: 24
    },
    welcomeImg: {
        width: 120,
        height: 120,
        marginTop: height / 2.9,
        alignSelf: "center",
        opacity: 0.2
    },
})