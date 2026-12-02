import React, { } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createNativeStackNavigator } from '@react-navigation/native-stack'

import Channels from "./post/streaming/Channels"
import Comments from "./post/Comments"
import FrontPage from "./post/MainFeed"
import Profile from "./post/Profile"
import Streamer from "./post/streaming/Streamer"
import TextBoard from "./post/TextBoard"
import Viewer from "./post/streaming/Viewer"
import ImagesCarousel from "./post/ImagesCarousel"

const Stack = createNativeStackNavigator()
const queryClient = new QueryClient()

export default function FeedScreen() {
    return (
        <QueryClientProvider client={queryClient}>
            <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="frontPage">
                <Stack.Screen name="frontPage" component={FrontPage} options={{}} />
                <Stack.Screen name="comments" component={Comments} options={{ animation: "slide_from_right", presentation: "transparentModal" }} />
                <Stack.Screen name="profile" component={Profile} options={{ animation: "fade" }} />
                <Stack.Screen name="textBoard" component={TextBoard} options={{ animation: "slide_from_bottom" }} />
                <Stack.Screen name="imagesCarousel" component={ImagesCarousel} options={{ animation: "none" }} />

                <Stack.Screen name="channels" component={Channels} options={{ animation: "slide_from_left" }} />
                <Stack.Screen name="streamer" component={Streamer} options={{ animation: "fade" }} />
                <Stack.Screen name="viewer" component={Viewer} options={{ animation: "fade" }} />
            </Stack.Navigator>
        </QueryClientProvider>
    )
}