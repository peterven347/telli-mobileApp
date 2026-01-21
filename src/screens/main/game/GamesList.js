import React from "react"
import { FlatList, ImageBackground, Pressable, StyleSheet, Text, TextInput, View } from "react-native"
import Ion from 'react-native-vector-icons/Ionicons';
import { url } from "../../../../apis/socket";

const RenderItem = ({ game, navigation }) => {
    return (
        <Pressable onPress={() => navigation.navigate("gameWebView", { webUrl: game.webUrl })} style={styles.renderItem}>
            <ImageBackground resizeMode="cover" style={{ width: "100%", height: "100%", borderRadius: 12 }} source={{ uri: game.bgImg }}>
                {/* <Text>{game.name}</Text> */}
            </ImageBackground>
        </Pressable>
    )
}

const games = [
    {
        _id: "2",
        name: "game1",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.xA6qvOsheZI_zgky11mbpQHaEK%3Fpid%3DApi&f=1&ipt=39363c7afa43cfd4df2b24ede75c9d8a68bd3db7dee804a17aac36f0559f0fd2&ipo=images",
        webUrl: "http://10.81.36.133:5173",
    },
    {
        _id: "1",
        name: "game1",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.nWZLep5ipMpPVNX6wnRhYAHaEc%3Fpid%3DApi&f=1&ipt=c9ebf82714447160860b726ecf3b6b24e22eb64ed01963d618badd725e11a4e2&ipo=images",
        webUrl: "http://10.81.36.133:5173",
        type: ""
    },
    {
        _id: "3",
        name: "game1",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.hQ51zjxfKEw6Caa6Ty-v-AHaEr%3Fpid%3DApi&f=1&ipt=0bb9be834b74e498b01c9c6d175bf36f7b89db3079a41dadff528ae4ea597604&ipo=images",
        webUrl: "http://10.81.36.133:5173",
        type: ""
    },
    {
        _id: "4",
        name: "game1",
        bgImg: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Ftse1.mm.bing.net%2Fth%2Fid%2FOIP.2OuEeOdzkkR47sABH5AaqAHaEK%3Fpid%3DApi&f=1&ipt=acb06c4dabbe687e3460491e39e1df3353217d1ea1782758457481a76300ea4d&ipo=images",
        webUrl: "http://10.81.36.133:5173",
        type: ""
    }
]

export default function GamesList({ navigation }) {
    return (
        <View style={{ flex: 1, padding: 8, backgroundColor: "#f3f4f6" }}>
            <View style={styles.search}>
                <Ion name="search" size={20} color="#666" />
                <TextInput
                    placeholder="search"
                    style={{ backgroundColor: "#fff", width: "95%", height: 50, borderRadius: 50 }}
                    placeholderTextColor="#666"
                />
            </View>
            <FlatList
                data={games}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => <RenderItem game={item} navigation={navigation} />}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    renderItem: {
        width: "100%",
        height: 210,
        borderRadius: 12,
        marginTop: 12,
        overflow: "hidden"
    },
    search: {
        flexDirection: 'row',
        paddingStart: 8,
        backgroundColor: '#fff',
        borderRadius: 12,
        marginTop: 2,
        alignItems: 'center'
    },
})