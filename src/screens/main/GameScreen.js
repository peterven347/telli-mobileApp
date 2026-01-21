import React, { } from "react"
import { Text, View } from "react-native"
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import GamesList from "./game/GamesList"
import GameWebView from "./game/GameWebView"

const Stack = createNativeStackNavigator()

export default function GameScreen() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="gamesList" component={GamesList} options={{}} />
            <Stack.Screen name="gameWebView" component={GameWebView} options={{ animation: "fade" }} />
        </Stack.Navigator>
    )
}