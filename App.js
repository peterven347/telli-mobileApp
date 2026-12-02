import React, { useEffect, useState } from "react"
import notifee from '@notifee/react-native';
import Ion from "react-native-vector-icons/Ionicons"
import Mci from 'react-native-vector-icons/MaterialCommunityIcons'
import * as Keychain from "react-native-keychain"
import { I18nManager, Linking, StyleSheet, View } from "react-native"
import { install } from "react-native-quick-crypto"
import { PaperProvider } from "react-native-paper"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { NavigationContainer } from '@react-navigation/native'
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context"
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { KeyboardProvider } from "react-native-keyboard-controller";
import { useToken, useSettings } from "./src/store/useStore"
import { initSocket, refreshAccessToken, socket } from "./src/apis/socket"
import { contactPermission } from "./src/utils/permissions";
import linking from "./src/utils/linking"
import SnackBarView from "./src/components/SnackBarView"

import Login from "./src/screens/auth/Login"
import SignUp from "./src/screens/auth/SignUp"

import ChatScreen from "./src/screens/main/ChatScreen"
import FeedScreen from "./src/screens/main/FeedScreen"
import GameScreen from "./src/screens/main/GameScreen"
import ProfileScreen from "./src/screens/main/ProfileScreen"
import Temp from "./src/screens/main/Temp"

import { navigationRef } from "./navigationRef";

I18nManager.allowRTL(true)
install();

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()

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
		case "feed":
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
	const { accessToken } = useToken()
	const { chatTabActive, feedTabActive, gameTabActive, tempTabActive } = useSettings()
	const [refreshToken, setRefreshToken] = useState(null)

	const init = async () => {
		if (!useSettings.persist.hasHydrated) {
			await new Promise((resolve) => useSettings.persist.onFinishHydration(resolve));
		}
		// SplashScreen.hide();
		const refreshToken = await Keychain.getGenericPassword({
			service: "refreshToken",
		});
		setRefreshToken(refreshToken);
		await notifee.requestPermission();
		await initSocket();

	};

	useEffect(() => {
		let socketInstance;

		const init = async () => {
			if (!useSettings.persist.hasHydrated()) {
				await new Promise((resolve) =>
					useSettings.persist.onFinishHydration(resolve)
				);
			}

			const refreshToken = await Keychain.getGenericPassword({
				service: "refreshToken",
			});

			setRefreshToken(refreshToken);

			await notifee.requestPermission();

			socketInstance = await initSocket();

			socketInstance?.on("connect_error", async (err) => {
				if (err.message === "invalid or expired token") {
					await refreshAccessToken();
				} else {
					console.log("socket error", err);
				}
			});
		};

		init();
		contactPermission();

		return () => {
			socketInstance?.off("connect_error");
		};
	}, []);
	

	useEffect(() => {
		const handleDeepLink = (event) => {
			console.log('Received URL:', event.url)
		}
		const handleLink = async (event) => {
			const initialUrl = await Linking.getInitialURL()
			// console.log(initialUrl)
		}
		const subscription = Linking.addEventListener('url', handleDeepLink)
		handleLink()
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
				}}
			>
				<NavigationContainer linking={linking} ref={navigationRef} style={{}}>
					{
						accessToken ?
							<Tab.Navigator
								// initialRouteName="a"
								screenOptions={({ route }) => ({
									headerShown: false,
									tabBarShowLabel: false,
									tabBarIconStyle: { marginTop: 6 },
									tabBarItemStyle: {},
									tabBarStyle: route.name === "profile" ? { display: "none" } : { borderTopWidth: 0, position: "absolute" },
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
								{chatTabActive && <Tab.Screen name="chat" component={ChatScreen} />}
								{feedTabActive && <Tab.Screen name="feed" component={FeedScreen} />}
								{gameTabActive && <Tab.Screen name="game" component={GameScreen} />}
								{tempTabActive && <Tab.Screen name="a" component={Temp} />}
								<Tab.Screen name="profile" component={ProfileScreen} />
							</Tab.Navigator>
							:
							<Stack.Navigator
								initialRouteName={refreshToken ? "login" : "signUp"}
								screenOptions={{ headerShown: false }}
							>
								<Stack.Screen name="login" component={Login} options={{ animation: "slide_from_right" }} />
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
				<KeyboardProvider>
					<AppContent />
				</KeyboardProvider>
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