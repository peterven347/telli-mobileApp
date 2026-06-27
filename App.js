/* eslint-disable react-native/no-inline-styles */
import React, { useEffect, useRef, useState } from "react"
import Ion from "react-native-vector-icons/Ionicons"
import Mci from 'react-native-vector-icons/MaterialCommunityIcons'
import SplashScreen from 'react-native-splash-screen'
import * as Keychain from "react-native-keychain"
import notifee from '@notifee/react-native';
import { install } from "react-native-quick-crypto"
import { AppState, I18nManager, Linking, PermissionsAndroid, Platform, StyleSheet, View } from "react-native"
import { getApp } from '@react-native-firebase/app'
import { getMessaging, onMessage, requestPermission } from '@react-native-firebase/messaging'
import { PaperProvider } from "react-native-paper"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { NavigationContainer } from '@react-navigation/native'
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context"
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useToken } from "./src/store/useStore"
import getContacts from "./utils/getContacts"
import linking from "./utils/linking"
import SnackBarView from "./src/components/SnackBarView"

import Login from "./src/screens/auth/Login"
import SignUp from "./src/screens/auth/SignUp"

import ChatScreen from "./src/screens/main/ChatScreen"
import GameScreen from "./src/screens/main/GameScreen"
import ProfileScreen from "./src/screens/main/ProfileScreen"
import Post from "./src/screens/main/PostScreen"
import Temp from "./src/screens/main/Temp"

I18nManager.allowRTL(true)
const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()
install();

const requestPermissions = async () => {
	await notifee.requestPermission()
	if (Platform.OS === 'android') {
		const notificationsGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
		const contactsGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CONTACTS)
		if (!notificationsGranted) {
			await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
		}
		if (contactsGranted) {
			getContacts()
		} else {
			const result = await PermissionsAndroid.request(
				PermissionsAndroid.PERMISSIONS.READ_CONTACTS
			);
			if (result === PermissionsAndroid.RESULTS.GRANTED) {
				getContacts();
			}
		}
	}
}

function TabIcons({ focused, route }) {
	let Icon
	let colorx
	let iconx
	let sizex
	colorx = focused ? "#117" : "#ccc"
	switch (route.name) {
		case "chat":
			Icon = Mci
			iconx = "chat"
			sizex = 32
			break
		case "post":
			Icon = Mci
			iconx = "text"
			sizex = 26
			break
		case "game":
			Icon = Mci
			iconx = "gamepad-circle"
			sizex = 26
			break
		case "profile":
			Icon = Ion
			iconx = "person"
			sizex = 26
			break
		default:
			Icon = Mci
			iconx = "pen"
			sizex = 26
			break
	}
	return (
		<Icon name={iconx} color={colorx} size={sizex} style={
			styles.tabBarIcon
			// transform: route.name === "game" ? [{ rotate: '45deg' }] : []
		} />
	)
}

function renderTabIcon(route, focused) {
	return <TabIcons route={route} focused={focused} />
}

function AppContent() {
	const insets = useSafeAreaInsets()
	const messaging = getMessaging(getApp())
	const appState = useRef(AppState.currentState);
	const { accessToken } = useToken()
	const [refreshToken, setRefreshToken] = useState(null)

	useEffect(() => {
		const hideSplashScreen = async () => {
			await requestPermission(messaging)
			const _refreshToken = await Keychain.getGenericPassword({ service: "refreshToken" })
			setRefreshToken(_refreshToken)
			SplashScreen.hide()
		}
		hideSplashScreen()
		requestPermissions()
	}, [])

	useEffect(() => {
		const subscription = AppState.addEventListener('change', async nextAppState => {
			if (appState.current.match(/active/) && nextAppState.match(/inactive|background/)) {
			}
			appState.current = nextAppState
		})
		return () => subscription.remove()
	}, [])

	useEffect(() => {
		const handleDeepLink = (event) => {
			console.log('Received URL:', event.url)
		}
		const subscription = Linking.addEventListener('url', handleDeepLink)
		return () => {
			subscription.remove()
		}
	}, [])

	return (
		<PaperProvider>
			<View
				style={{
					flex: 1,
					backgroundColor: "#3399",
					paddingTop: insets.top,
					paddingBottom: insets.bottom,
					paddingLeft: insets.left,
					paddingRight: insets.right,
				}}
			>
				<NavigationContainer linking={linking}>
					{
						accessToken ?
							<Tab.Navigator
								screenOptions={({ route }) => ({
									headerShown: false,
									tabBarShowLabel: false,
									tabBarIconStyle: { marginTop: 6 },
									tabBarItemStyle: {},
									tabBarStyle: { borderTopWidth: 0, zIndex: 1, position: "absolute" },
									tabBarIcon: ({ focused }) => renderTabIcon(route, focused),
									tabBarVisibilityAnimationConfig: {
										hide: {
											animation: 'timing',
											config: { duration: 1150 }
										},
										show: {
											animation: 'timing',
											config: { duration: 2050 }
										}
									},
									tabBarBackground: () => (
										<View
											style={styles.tabBarBackground}
										/>
									),
								})}
							>
								<Tab.Screen name="a" component={Temp} />
								<Tab.Screen name="chat" component={ChatScreen} />
								<Tab.Screen name="post" component={Post} />
								<Tab.Screen name="game" component={GameScreen} />
								<Tab.Screen name="profile" component={ProfileScreen} />
							</Tab.Navigator>
							:
							<Stack.Navigator
								initialRouteName={refreshToken ? "login" : "signUp"}
								screenOptions={{ headerShown: false, animation: "slide_from_right" }}
							>
								<Stack.Screen name="login" component={Login} />
								<Stack.Screen name="signUp" component={SignUp} />
							</Stack.Navigator>
					}
					<SnackBarView />
				</NavigationContainer>
			</View>
		</PaperProvider>
	)
}

export default function App() {
	return (
		<GestureHandlerRootView>
			<SafeAreaProvider>
				<AppContent />
			</SafeAreaProvider>
		</GestureHandlerRootView>
	);
}

const styles = StyleSheet.create({
	tabBarBackground: {
		backgroundColor: "#fdfdfd",
		height: '100%',
		width: '100%',
		borderWidth: 0
	},
	tabBarIcon: {
		width: 80,
		height: 30,
		borderRadius: 30,
		textAlign: "center",
	}
})