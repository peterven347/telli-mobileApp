import React, { useState } from "react"
import { FlatList, ImageBackground, Pressable, StyleSheet, Text, TextInput, View, ActivityIndicator } from "react-native"
import Ion from 'react-native-vector-icons/Ionicons';
import { url } from "../../../../apis/socket";

const COLORS = {
    primary: "#6366f1",
    primaryDark: "#4f46e5",
    secondary: "#ec4899",
    background: "#f8fafc",
    cardBg: "#ffffff",
    text: "#1e293b",
    textSecondary: "#64748b",
    border: "#e2e8f0",
    overlay: "rgba(0, 0, 0, 0.35)"
}

const RenderItem = ({ game, navigation }) => {
    const [imageLoading, setImageLoading] = useState(false)
    
    return (
        <Pressable 
            onPress={() => navigation.navigate("gameWebView", { webUrl: game.webUrl })} 
            style={({ pressed }) => [
                styles.gameCard,
                pressed && styles.gameCardPressed
            ]}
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
                                <Text style={styles.badgeText}>New</Text>
                            </View>
                        </View>
                    </View>
                    
                    <Text style={styles.gameDescription} numberOfLines={2}>
                        Challenge yourself with exciting gameplay
                    </Text>
                    
                    <View style={styles.gameFooter}>
                        <View style={styles.ratingContainer}>
                            <Ion name="star" size={14} color={COLORS.secondary} />
                            <Text style={styles.rating}>4.8</Text>
                            <Text style={styles.ratingCount}>(2.1K)</Text>
                        </View>
                        <Pressable style={styles.playButton}>
                            <Ion name="play" size={16} color="#fff" />
                            <Text style={styles.playText}>Play</Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Pressable>
    )
}

const games = [
    {
        _id: "2",
        name: "Adventure Quest",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%3DOIP.xA6qvOsheZI_zgky11mbpQHaEK%3Fpid%3DApi&f=1&ipt=39363c7afa43cfd4df2b24ede75c9d8a68bd3db7dee804a17aac36f0559f0fd2&ipo=images",
        webUrl: "http://10.81.36.133:5173",
    },
    {
        _id: "1",
        name: "Puzzle Master",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%3DOIP.nWZLep5ipMpPVNX6wnRhYAHaEc%3Fpid%3DApi&f=1&ipt=c9ebf82714447160860b726ecf3b6b24e22eb64ed01963d618badd725e11a4e2&ipo=images",
        webUrl: "http://10.81.36.133:5173",
        type: ""
    },
    {
        _id: "3",
        name: "Cosmic Runner",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%3DOIP.hQ51zjxfKEw6Caa6Ty-v-AHaEr%3Fpid%3DApi&f=1&ipt=0bb9be834b74e498b01c9c6d175bf36f7b89db3079a41dadff528ae4ea597604&ipo=images",
        webUrl: "http://10.81.36.133:5173",
        type: ""
    },
    {
        _id: "4",
        name: "Strategy Empire",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%3DOIP.2OuEeOdzkkR47sABH5AaqAHaEK%3Fpid%3DApi&f=1&ipt=acb06c4dabbe687e3460491e39e1df3353217d1ea1782758457481a76300ea4d&ipo=images",
        webUrl: "http://10.81.36.133:5173",
        type: ""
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
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Games</Text>
                    <Text style={styles.headerSubtitle}>Discover & Play</Text>
                </View>
                <View style={styles.headerIcon}>
                    <Ion name="gamepad-outline" size={28} color={COLORS.primary} />
                </View>
            </View>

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
                <FlatList
                    data={filteredGames}
                    keyExtractor={(item) => item._id}
                    renderItem={({ item }) => <RenderItem game={item} navigation={navigation} />}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                />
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
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 24,
        backgroundColor: COLORS.cardBg,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 4,
    },
    headerSubtitle: {
        fontSize: 14,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    headerIcon: {
        width: 56,
        height: 56,
        borderRadius: 12,
        backgroundColor: COLORS.primary + "15",
        justifyContent: 'center',
        alignItems: 'center',
    },
    searchContainer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: COLORS.cardBg,
    },
    searchInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.background,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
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
    listContent: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 24,
    },
    gameCard: {
        marginBottom: 16,
        borderRadius: 16,
        overflow: 'hidden',
    },
    gameCardPressed: {
        opacity: 0.85,
    },
    gameCardContainer: {
        backgroundColor: COLORS.cardBg,
        borderRadius: 16,
        overflow: 'hidden',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    gameImage: {
        width: '100%',
        height: 180,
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
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    gameHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    gameName: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.text,
        flex: 1,
    },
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
        color: COLORS.textSecondary,
    },
    playButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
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