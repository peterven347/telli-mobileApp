import React, { useState } from "react"
import { FlatList, ImageBackground, Pressable, ScrollView, StyleSheet, Text, TextInput, View, ActivityIndicator, Alert } from "react-native"
import Ion from 'react-native-vector-icons/Ionicons';
import { url } from "../../../../apis/socket";
import {COLORS} from "../../../utils/colors"

const formatCounts = (num) => {
    if (!num) return 0;
    return new Intl.NumberFormat('en', {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(num);
}

const RenderItem = ({ game, navigation, horizontal }) => {
    const [imageLoading, setImageLoading] = useState(false)

    return (
        <Pressable
            style={({ pressed }) => [
                styles.gameCard,
                horizontal && styles.gameCardHorizontal,
                pressed && styles.gameCardPressed
            ]}
            onPress={() => navigation.navigate("gameWebView", { webUrl: game.webUrl, bg: game.bgImg })}
        >
            <View style={styles.gameCardContainer}>
                <ImageBackground
                    resizeMode="cover"
                    style={styles.gameImage}
                    source={{ uri: game.bgImg }}
                    onLoadStart={() => setImageLoading(true)}
                    onLoadEnd={() => setImageLoading(false)}
                >
                    {imageLoading && (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="small" color="#fff" />
                        </View>
                    )}
                    <View style={styles.imageOverlay} />
                </ImageBackground>

                <View style={styles.gameInfo}>
                    <View style={styles.gameHeader}>
                        <Text style={styles.gameName}>{game.name}</Text>
                        <View style={styles.badgeContainer}>
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{game.tag}</Text>
                            </View>
                        </View>
                    </View>

                    <Text style={styles.gameDescription} numberOfLines={2}>
                        Challenge yourself with exciting gameplay
                    </Text>

                    <View style={styles.gameFooter}>
                        <Pressable style={styles.ratingContainer} hitSlop={10} onPress={() => Alert.alert("okay")}>
                            <Ion name="star" size={14} color={COLORS.secondary} />
                            <Text style={styles.rating}>{game.rating}</Text>
                            <Text style={styles.ratingCount}>({formatCounts(game.ratingCount)})</Text>
                        </Pressable>
                        <Pressable style={styles.playButton}
                            onPress={() => navigation.navigate("gameWebView", { webUrl: game.webUrl, bg: game.bgImg })}
                        >
                            <Ion name="play" size={16} color="#fff" />
                            <Text style={styles.playText}>Play</Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Pressable>
    )
}

const categoryLabels = {
    acton: 'Action',
    arcade: 'Arcade',
    adventure: 'Adventure',
}

const groupGamesByType = (gameList) => {
    return Object.values(
        gameList.reduce((acc, game) => {
            const typeKey = game.type || 'other'
            if (!acc[typeKey]) {
                acc[typeKey] = {
                    type: typeKey,
                    title: categoryLabels[typeKey] || typeKey.charAt(0).toUpperCase() + typeKey.slice(1),
                    data: [],
                }
            }
            acc[typeKey].data.push(game)
            return acc
        }, {})
    )
}

const games = [
    {
        _id: "23",
        name: "Chess",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse2.mm.bing.net%2Fth%2Fid%2FOIP.VxaEhV-r1-n4eQqcD45TuwHaE7%3Fpid%3DApi&f=1&ipt=22d75fb69c8eefcb1beaa464182716c64cc7efe0f925faff0b31f541fd8c943b&ipo=images",
        webUrl: "https://poki.com/en/g/drive-mad",
        type: "strategy",
        rating: 4.8,
        ratingCount: 2100,
        tag: "New"
    },
    {
        _id: "232",
        name: "Checkers",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse4.mm.bing.net%2Fth%2Fid%2FOIP.eMPWFJZBcjStu-hPv-z0mgHaEK%3Fpid%3DApi&f=1&ipt=821984d04271cd09a100335006c63026b404e5bf97c7ddb7636dbe17613e62e2&ipo=images",
        webUrl: "https://poki.com/en/g/smash-karts",
        type: "strategy",
        rating: 4.8
    },
    {
        _id: "2",
        name: "Adventure Quest",
        bgImg: "https://media.rawg.io/media/resize/640/-/games/d74/d744a3b0f6f0f0bc63f5ceb9b5e63230.jpeg",
        webUrl: "https://poki.com/en/g/level-devil",
        type: "action",
        rating: 4.8
    },
    {
        _id: "1",
        name: "Puzzle Master",
        bgImg: "https://media.rawg.io/media/resize/640/-/games/f24/f24d20c6fddb77fe83d39cbfd7d4687f.jpg",
        webUrl: "https://poki.com/en/g/stickman-hook",
        type: "arcade",
        rating: 4.8
    },
    {
        _id: "3",
        name: "Cosmic Runner",
        bgImg: "https://media.rawg.io/media/resize/640/-/games/041/041e04184322bc859d617b790d8bfab9.jpg",
        webUrl: "https://poki.com/en/g/moto-x3m",
        type: "arcade",
        rating: 4.8
    },
    {
        _id: "223",
        name: "Cosmic Runner",
        bgImg: "https://media.rawg.io/media/resize/640/-/games/f24/f24d20c6fddb77fe83d39cbfd7d4687f.jpg",
        webUrl: "https://play2048.co/",
        type: "arcade",
        rating: 4.8
    },
    {
        _id: "37",
        name: "Cosmic Runner2",
        bgImg: "https://media.rawg.io/media/resize/640/-/games/9b2/9b20adbf00491d56ad6793654067f2fd.jpg",
        webUrl: "https://www.crazygames.com/game/shell-shockers",
        type: "arcade"
    },
    {
        _id: "437",
        name: "Cosmic Runner2",
        bgImg: "https://media.rawg.io/media/resize/640/-/games/10d/10dd957940dbaedc77a08730995194c7.jpg",
        webUrl: "https://www.crazygames.com/game/bloxdhop-io",
        type: "arcade"
    },
    {
        _id: "4",
        name: "Strategy Empire",
        bgImg: "https://media.rawg.io/media/resize/640/-/games/319/319d18680fd0233e0ff724f234c97d17.jpg",
        webUrl: "http://10.81.36.133:5173",
        type: "adventure"
    },
    {
        _id: "64",
        name: "Strategy Empire",
        bgImg: "https://media.rawg.io/media/resize/640/-/games/25f/25f536a977488f12ef8a6d013e50fda1.jpg",
        webUrl: "http://10.81.36.133:5173",
        type: "adventure"
    }
]

export default function GamesList({ navigation }) {
    const [searchQuery, setSearchQuery] = useState("")
    const [filteredGames, setFilteredGames] = useState(games)

    const handleSearch = (text) => {
        setSearchQuery(text)
        if (text.trim() === "") {
            setFilteredGames(games)
        } else {
            const filtered = games.filter(game =>
                game.name.toLowerCase().includes(text.toLowerCase())
            )
            setFilteredGames(filtered)
        }
    }

    const clearSearch = () => {
        setSearchQuery("")
        setFilteredGames(games)
    }

    return (
        <View style={styles.container}>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <View style={styles.searchInputWrapper}>
                    <Ion name="search" size={20} color={COLORS.textSecondary} />
                    <TextInput
                        placeholder="Search games..."
                        style={styles.searchInput}
                        placeholderTextColor={COLORS.textSecondary}
                        value={searchQuery}
                        onChangeText={handleSearch}
                    />
                    {searchQuery ? (
                        <Pressable onPress={clearSearch}>
                            <Ion name="close-circle" size={20} color={COLORS.textSecondary} />
                        </Pressable>
                    ) : null}
                </View>
            </View>

            {/* Games List */}
            {filteredGames.length > 0 ? (
                <ScrollView
                    style={styles.listWrapper}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                >
                    {groupGamesByType(filteredGames).map((section) => (
                        <View key={section.type} style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>{section.title}</Text>
                                {/* <Text style={styles.sectionCount}>{section.data.length} games</Text> */}
                            </View>
                            <FlatList
                                data={section.data}
                                keyExtractor={(item) => item._id}
                                renderItem={({ item }) => <RenderItem game={item} navigation={navigation} horizontal />}
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.horizontalList}
                            />
                        </View>
                    ))}
                </ScrollView>
            ) : (
                <View style={styles.emptyState}>
                    <Ion name="search" size={48} color={COLORS.textSecondary} />
                    <Text style={styles.emptyStateTitle}>No Games Found</Text>
                    <Text style={styles.emptyStateText}>Try searching with different keywords</Text>
                </View>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    badgeContainer: {
        marginLeft: 10,
    },
    badge: {
        backgroundColor: COLORS.secondary + "20",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
    },
    badgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.secondary,
    },
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    searchContainer: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: COLORS.cardBg,
    },
    searchInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.background,
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        marginRight: 10,
        fontSize: 16,
        color: COLORS.text,
        fontWeight: '500',
    },
    listWrapper: {
        flex: 1,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 24,
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 19,
        fontWeight: '700',
        marginStart: 3,
        color: COLORS.text,
    },
    sectionCount: {
        fontSize: 13,
        color: COLORS.textSecondary,
    },
    horizontalList: {
        paddingLeft: 2,
    },
    gameCard: {
        marginBottom: 0,
        borderRadius: 16,
        overflow: 'hidden',
    },
    gameCardHorizontal: {
        width: 240,
        marginEnd: 14,
    },
    gameCardPressed: {
        opacity: 0.85,
    },
    gameCardContainer: {
        backgroundColor: COLORS.cardBg,
        borderRadius: 16,
        overflow: 'hidden',
        // elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    gameImage: {
        width: '100%',
        height: 120,
        justifyContent: 'flex-end',
    },
    loadingContainer: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: COLORS.overlay,
    },
    gameInfo: {
        paddingHorizontal: 8,
        paddingVertical: 8,
    },
    gameHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    gameName: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text,
        flex: 1,
    },
    gameDescription: {
        fontSize: 13,
        color: COLORS.textSecondary,
        lineHeight: 18,
        marginBottom: 12,
    },
    gameFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    ratingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    rating: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.text,
    },
    ratingCount: {
        fontSize: 12,
        marginTop: 2,
        color: COLORS.textSecondary,
    },
    playButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    playText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyStateTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.text,
        marginTop: 16,
        textAlign: 'center',
    },
    emptyStateText: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginTop: 8,
        textAlign: 'center',
    },
})