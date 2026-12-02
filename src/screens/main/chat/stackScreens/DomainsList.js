import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Badge } from "react-native-paper"
import { scheduleOnRN } from "react-native-worklets";
import { Dimensions, FlatList, I18nManager, Image, RefreshControl, Text, ScrollView, StyleSheet, View, Pressable, TouchableOpacity, SectionList } from "react-native"
import { Avatar, Searchbar, Tooltip } from "react-native-paper";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { useQuery, useRealm } from '@realm/react';
import { KeyboardController } from 'react-native-keyboard-controller';
import { useChatBoxSectorId, useCloudName, useDomain, useSearchedNote, useToken, useUser } from "../../../../store/useStore";
import { url } from "../../../../apis/socket";
import { sectionDate } from "../../../../utils/dateFormats";
import Mci from "react-native-vector-icons/MaterialCommunityIcons";
import Oct from "react-native-vector-icons/Octicons"
import showSnackBar from "../../../../utils/snackBar";

const { width, height } = Dimensions.get("screen");
const initialWidth = 75
const snapPoints = [initialWidth, width - 60];

function RenderSectors({ item, index, clicked, cloudName }) {
    const handlePress = () => {
        useDomain.getState().setCurrDomainId(item.domain_id)
        useChatBoxSectorId.getState().setChatBoxSectorId(item._id)
        clicked()
    }
    return (
        <Pressable
            style={index === 0 ? styles.fisrtSector : {}}
            onPress={handlePress}
        >
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4, paddingBottom: 14 }}>
                <Image
                    style={[styles.avatarImg, { borderRadius: 23 }]}
                    source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${item._id}` }}
                />
                <Text>{item.title}</Text>
            </View>
        </Pressable>
    )
}

const RenderData = memo(function RenderData({ item, index, userId, clicked }) {
    const sector = useRealm().objectForPrimaryKey('Sector', item.sector_id);
    const handlePress = () => {
        useDomain.getState().setCurrDomainId(item.domain_id)
        useChatBoxSectorId.getState().setChatBoxSectorId(item.sector_id)
        useSearchedNote.getState().setSelectedNoteId(item.id.toString())
        clicked()
    }

    return (
        <Pressable
            style={{ backgroundColor: "#66b2", marginBottom: 5, paddingStart: 4, paddingEnd: 10, borderRadius: 4, width: width - 75 }} //remove width on layout issues
            onPress={handlePress}
        >
            <Text numberOfLines={1} style={{ color: "#fff", fontWeight: "bold" }}>{sector?.title}</Text>
            <Text style={{ fontSize: 12, color: "#fff" }}>{item.note}</Text>
            <Text style={{ fontSize: 10, alignSelf: item.creator_id.equals(userId) ? "flex-end" : "auto" }}>{sectionDate(item._id || item.id.toString())}</Text>
        </Pressable>
    );
});

// const addSectorDomain = async (sector) => {
//     const realm = useRealm()
//     const httpCall = await fetch(`${url}/chat/domain/${sector._id}`, {
//         headers: {
//             Authorization: "Bearer " + accessToken,
//         },
//     })
//     const res = await httpCall.json()
//     if (res.success === true) {
//         if (res.domain) {
//             setSearchRes(prev => prev.filter(i => i._id !== sector._id))
//             realm.write(() => {
//                 realm.create("Sector", sector)
//                 realm.create("Domain", res.domain)
//             })
//             showSnackBar(`You joined ${sector.title}`)
//         } else {
//             showSnackBar("can't join this sector")
//             setSearchRes(prev => prev.filter(i => i._id !== sector._id))
//         }
//     }
// }

const joinPublicSector = async (sector) => {
    const realm = useRealm()
    const httpCall = await fetch(`${url}/user/${sector._id}`, {
        method: "PATCH",
        headers: {
            Authorization: "Bearer " + accessToken,
        }
    })
    const res = await httpCall.json()
    if (res.success === true) {
        const foundDomain = realm.objectForPrimaryKey("Domain", sector.domain_id)
        if (foundDomain) {
            setSearchRes(prev => prev.filter(i => i._id !== sector._id))
            console.log(res)
            realm.write(() => {
                realm.create("Sector", sector)
            })
            showSnackBar(`You joined ${sector.title} of ${foundDomain.name}`)
        }
        else {
            const httpCall = await fetch(`${url}/chat/domain/${sector._id}`, {
                headers: {
                    Authorization: "Bearer " + accessToken,
                },
            })
            const res = await httpCall.json()
            if (res.success === true) {
                if (res.domain) {
                    setSearchRes(prev => prev.filter(i => i._id !== sector._id))
                    realm.write(() => {
                        realm.create("Sector", sector)
                        realm.create("Domain", res.domain)
                    })
                    showSnackBar(`You joined ${sector.title} of ${foundDomain.name}`)
                }
                else {
                    showSnackBar("can't join this sector")
                    setSearchRes(prev => prev.filter(i => i._id !== sector._id))
                }
            }
        }
    }
}

function ListHeaderComponent({ domains, currDomainId, searchRes, query, clicked, cloudName }) {
    const accessToken = useToken((token) => token.accessToken)
    return (
        <ScrollView
            keyboardShouldPersistTaps="always"
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.domainView]}>
            {
                [...(domains ?? [])]
                    .filter((item) => {
                        if (!query) return true;
                        return item.name.toLowerCase().includes(query);
                    }).sort((a, b) => {
                        if (query) {
                            const aVal = a.name.toLowerCase();
                            const bVal = b.name.toLowerCase();
                            const aIndex = aVal.indexOf(query);
                            const bIndex = bVal.indexOf(query);
                            if (aIndex === -1 && bIndex === -1) return 0;
                            if (aIndex === -1) return 1;
                            if (bIndex === -1) return -1;
                            return aIndex - bIndex;
                        }
                        const isPinnedA = a.pinned === true;
                        const isPinnedB = b.pinned === true;
                        if (isPinnedA && !isPinnedB) return -1;
                        if (!isPinnedA && isPinnedB) return 1;
                        return new Date(b.time || b.updatedAt) - new Date(a.time || a.updatedAt);
                    })?.map((i, index) => {
                        return (
                            <Animated.View key={i._id || i.id} style={[{ alignItems: "center", maxWidth: 46 }]}>
                                {i.pinned && <Mci name="pin" color="#fffe" size={16} style={{ zIndex: 1, position: "absolute", top: -4, left: 39 }} />}
                                {i.unread > 0 && <Badge size={16} style={{ zIndex: 1, position: "absolute", top: -4, left: 0 }} >{i.unread}</Badge>}
                                <Tooltip title={i.name}>
                                    <Image
                                        style={styles.avatarImg}
                                        source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${i._id}` }}
                                        // source={{uri: `https://via.assets.so/game.jpg?w=1280&h=${Math.floor(Math.random() * 100)}`}}
                                        onPress={() => {
                                            useDomain.getState().setCurrDomainId(i._id)
                                            useChatBoxSectorId.getState().setChatBoxSectorId("")
                                            clicked()
                                        }}
                                    />
                                </Tooltip>
                                <Text numberOfLines={0} ellipsizeMode="tail" style={{ fontSize: 10, fontWeight: 600, textAlign: "center", color: "#fff" }}>{i.name?.replaceAll(" ", "\n")}</Text>
                                <Oct name="dot-fill" size={7} color={i?._id.toHexString() === currDomainId ? "#fff" : "#449"} />
                            </Animated.View>
                        );
                    })
            }

            <View style={[styles.searchRes, { display: searchRes.length === 0 ? "none" : "flex" }]}>
                {searchRes.map((i) => (
                    <TouchableOpacity key={Math.random()} style={{ alignItems: "center", maxWidth: 40 }} onPress={() => { joinPublicSector(i) }}>
                        <Avatar.Image
                            source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${i._id}` }}
                            size={40}
                        />
                        <Text numberOfLines={3} ellipsizeMode="tail" style={{ fontSize: 10, fontWeight: 600, textAlign: "center", color: "#fff" }}>{i.title?.replaceAll(" ", "\n")}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </ScrollView>
    )
}

function useDebouncedValue(value, delay = 10000) {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => clearTimeout(timer);
    }, [value, delay]);

    return debouncedValue;
}

export default function DomainsList({ navigation, setChatBoxVisible }) {
    const [searchQuery, setSearchQuery] = useState("");
    const query = searchQuery?.trim().toLowerCase()
    const realm = useRealm()
    const domainDB = useQuery("Domain");
    const sectorDB = useQuery("Sector");
    const dataDB = useQuery('Data').filtered('note CONTAINS[c] $0', useDebouncedValue(query, 10000));
    const domains = [...domainDB]
    const sectors = sectorDB.map((s) => ({
        _id: s._id,
        domain_id: s.domain_id,
        title: s.title
    }));
    const notes = useMemo(() => [...dataDB], [dataDB]);

    const { cloudName } = useCloudName()
    const user = useUser.getState().user;
    const { currDomainId, setCurrDomainId } = useDomain()
    const { chatBoxSectorId, setChatBoxSectorId } = useChatBoxSectorId()
    const { accessToken } = useToken()
    const [searchRes, setSearchRes] = useState([])
    const [numberOfLines, setNumberOfLines] = useState(1)
    const componentWidth = useSharedValue(initialWidth);
    const scale = useSharedValue(1);
    const textBar = useRef(null)

    const getClosestSnapPoint = (currentWidth) => {
        "worklet";
        let closest = snapPoints[0];
        let diff = Math.abs(currentWidth - snapPoints[0]);
        snapPoints.forEach((point) => {
            const newDiff = Math.abs(currentWidth - point);
            if (newDiff < diff) {
                closest = point;
                diff = newDiff;
            }
        });
        return closest;
    }

    const dismissKeyboard = async () => {
        await KeyboardController.dismiss()
    }

    const panGesture = usePanGesture({
        onUpdate: ((event) => {
            const translationX = I18nManager.isRTL ? -event.translationX : event.translationX;
            componentWidth.value = Math.max(translationX + initialWidth, initialWidth);
            // scale.value = withSpring(componentWidth.value <= initialWidth ? 1 : componentWidth.value < width / 2 ? 1 : Math.min(1.2, scale.value + 0.04));
            scheduleOnRN(setNumberOfLines, componentWidth.value <= initialWidth ? 1 : componentWidth.value <= initialWidth * 2 ? numberOfLines + 1 : null);  //check
        }),
        onDeactivate: (() => {
            const closestSnapPoint = getClosestSnapPoint(componentWidth.value);
            componentWidth.value = withSpring(closestSnapPoint, { damping: 20, stiffness: 100, overshootClamping: true });
            scheduleOnRN(setNumberOfLines, componentWidth.value <= initialWidth ? 1 : null);
            scheduleOnRN(dismissKeyboard);
        }),

    })

    const resizableStyle = useAnimatedStyle(() => {
        return {
            width: componentWidth.value,
            // gap: 14
        };
    });

    const [debounceTimer, setDebounceTimer] = useState(null);
    const webSearch = async () => {
        const httpCall = await fetch(`${url}/chat/sectors?q=${searchQuery}`, {
            headers: {
                Authorization: "Bearer " + accessToken,
            }
        })
        const res = await httpCall.json()
        if (res.success === true && res.data.length >= 1) {
            setSearchRes(prev => {
                const existingIds = new Set(prev.map(item => item?._id));
                const newItems = res.data.filter(item => !existingIds.has(item._id));
                return [...newItems, ...prev];
            })
        }
    }

    useEffect(() => {
        if (!searchQuery || searchQuery.trim().length < 2) {
            setSearchRes([])
            return
        }
        if (debounceTimer) clearTimeout(debounceTimer)
        const timer = setTimeout(() => {
            webSearch(searchQuery);
        }, 2750)
        setDebounceTimer(timer)
        return () => clearTimeout(timer)
    }, [searchQuery])

    const clicked = useCallback(() => {
        setChatBoxVisible(true);
        if (componentWidth.value !== initialWidth) {
            componentWidth.value = initialWidth;
        }
        KeyboardController.dismiss()
        navigation.getParent()?.setOptions({
            tabBarStyle: { display: 'none' },
        });
    }, [initialWidth]);

    const DATA = [
        {
            title: "sectors",
            data: [...(sectors ?? [])]
                .filter((item) => {
                    if (!query) return false;
                    return item.title.toLowerCase().includes(query);
                })
                .sort((a, b) => {
                    if (query) {
                        const aVal = a.title?.toLowerCase() ?? '';
                        const bVal = b.title?.toLowerCase() ?? '';
                        const aIndex = aVal.indexOf(query);
                        const bIndex = bVal.indexOf(query);
                        if (aIndex === -1 && bIndex === -1) return 0;
                        if (aIndex === -1) return 1;
                        if (bIndex === -1) return -1;
                        return aIndex - bIndex;
                    }
                    return new Date(b.time || 0) - new Date(a.time || 0);
                }),
            renderItem: ({ item, index }) => <RenderSectors item={item} index={index} clicked={clicked} cloudName={cloudName} />
        },
        {
            title: "notes",
            data: [...(notes ?? [])]
                .filter((item) => {
                    if (!query) return false;
                    return item.note.toLowerCase().includes(query);
                }).sort((a, b) => {
                    const aSectorMatch = a.sector_id === chatBoxSectorId ? 0 : 1;
                    const bSectorMatch = b.sector_id === chatBoxSectorId ? 0 : 1;
                    if (aSectorMatch !== bSectorMatch) return aSectorMatch - bSectorMatch;

                    const aDomainMatch = a.domain_id === currDomainId ? 0 : 1;
                    const bDomainMatch = b.domain_id === currDomainId ? 0 : 1;
                    if (aDomainMatch !== bDomainMatch) return aDomainMatch - bDomainMatch;

                    if (query) {
                        const aVal = a.note.toLowerCase();
                        const bVal = b.note.toLowerCase();
                        const aIndex = aVal.indexOf(query);
                        const bIndex = bVal.indexOf(query);

                        if (aIndex === -1 && bIndex !== -1) return 1;
                        if (aIndex !== -1 && bIndex === -1) return -1;
                        if (aIndex !== bIndex) return aIndex - bIndex;
                    }

                    return new Date(b.createdAt) - new Date(a.createdAt);
                }),
            renderItem: ({ item, index }) => <RenderData item={item} index={index} userId={user._id} clicked={clicked} />
        }
    ];

    return (
        <Animated.View style={[styles.resizableView, resizableStyle]}>
            <Searchbar
                ref={textBar}
                placeholder="Search"
                onChangeText={(e) => { setSearchQuery(e) }}
                value={searchQuery}
                onIconPress={() => {
                    componentWidth.value == initialWidth && (componentWidth.value = withSpring(width - 60, { damping: 110, overshootClamping: true }));
                    setNumberOfLines(4);
                    !searchQuery && textBar.current.focus()
                }}
                // clearIcon={numberOfLines === 1 ? null : () => null}
                inputStyle={styles.searchBarInputStyle}
                style={styles.searchBarStyle}
            />

            <View style={{ marginBottom: 8, alignSelf: "center" }}>
                <Mci name="plus" color="#fff" size={36} onPress={() => navigation.navigate("addDomain")} />
            </View>

            <SectionList
                sections={DATA}
                keyExtractor={(item, index) => item._id || item.id}
                contentContainerStyle={{ marginStart: 5 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="always"
                ListHeaderComponent={() => <ListHeaderComponent domains={domains} currDomainId={currDomainId} searchRes={searchRes} query={query} clicked={clicked} cloudName={cloudName} />}
            />

            <GestureDetector gesture={panGesture}>
                <View style={[styles.dragHandle]}>
                    <Mci name="drag-vertical-variant" size={30} color="#fff" />
                </View>
            </GestureDetector>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    avatarImg: {
        width: 46,
        height: 46,
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: "#eee"
    },
    domainView: {
        flexWrap: "wrap",
        flexDirection: "row",
        columnGap: 46,
        rowGap: 8,
        marginTop: 4,
        marginBottom: 20
    },
    dragHandle: {
        position: "absolute",
        height: height - 40,
        right: -15,
        justifyContent: "center",
    },
    fisrtSector: {
        paddingTop: 20,
        borderTopWidth: 1,
        borderColor: "#ccc"
    },
    resizableView: {
        height: "100%",
        backgroundColor: "#449",
        padding: 10,
        paddingStart: 10,
        paddingBottom: 56,
        position: "absolute",
        zIndex: 3,
    },
    searchBarInputStyle: {
        height: 60,
        paddingBottom: 34,
        alignItems: "center",
        justifyContent: "center",
        flexWrap: "wrap",
        color: "#444",
        flexDirection: "row-reversed"
    },
    searchBarStyle: {
        width: "90%",
        height: 35,
        marginBottom: 16,
        alignSelf: "center",
        backgroundColor: "#fff",
    },
    searchRes: {
        backgroundColor: "#0008",
        padding: 4,
        flexWrap: "wrap",
        columnGap: 10,
        rowGap: 8,
        flexDirection: "row",
        borderRadius: 8,
        borderTopColor: "#66b"
    },
})