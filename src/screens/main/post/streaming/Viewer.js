import React, { useEffect, useLayoutEffect, useState } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native"
import Ion from "react-native-vector-icons/Ionicons"
import Video from "react-native-video";
import LiveComments from "./LiveComments"
import { socketEmit, url } from "../../../../apis/socket";
import { Portal } from "react-native-paper";

const { width } = Dimensions.get('window');
const rtmpUrl = url.split(":")[1]

export default function Viewer({ route, navigation }) {
	const channel = route.params

	const stopWatching = () => {
		socketEmit("leaveLiveStream", { streamId: channel._id })
		navigation.goBack()
	}

	useLayoutEffect(() => {
		navigation.getParent()?.setOptions({
			tabBarStyle: { display: 'none' },
		});

		return () =>
			navigation.getParent()?.setOptions({
				tabBarStyle: {
					borderTopWidth: 0, zIndex: 1, position: "absolute"
				},
			});
	}, []);

	return (
		<Portal>
			<View style={{ flex: 1 }}>
				<Video
					source={{ uri: `http:${rtmpUrl}:8888/${channel._id}/index.m3u8` }}
					showNotificationControls={false}
					preventsDisplaySleepDuringVideoPlayback={true}
					controls={!true}
					resizeMode="cover"
					style={{ flex: 1 }}
					controlsStyles={{
						hidePosition: false,
						hidePlayPause: false,
						hideForward: false,
						hideRewind: false,
						hideNext: false,
						hidePrevious: false,
						hideFullscreen: false,
						hideSeekBar: false,
						hideDuration: false,
						hideNavigationBarOnFullScreenMode: true,
						hideNotificationBarOnFullScreenMode: true,
						hideSettingButton: true,
						seekIncrementMS: 10000,
						liveLabel: "AA"
					}}
					poster={{
						source: { uri: channel.img },
						resizeMode: "contain",
					}}
				/>
				<View style={styles.header}>
					<Ion name="close" color="#fff" size={30} style={{}} onPress={() => { stopWatching() }} />
				</View>
				<LiveComments routeName={route.name} channelId={channel._id} />
			</View>
		</Portal>
	);
}

const styles = StyleSheet.create({
	container: {
		height: "46%",
		zIndex: 100,
		position: "absolute",
		bottom: 0,
		width: "70%",
		backgroundColor: 'transparent',
	},
	header: {
		position: "absolute",
		top: 30,
		backgroundColor: "transparent",
		alignSelf: "flex-end",
		marginEnd: 16
		// borderRadius: 8,
		// zIndex: 1,
	},
	textBox: {
		width: width - 20,
		marginHorizontal: 8,
		// position: "absolute",
		// bottom: 0,
		marginBottom: 6,
		marginTop: 4,
		paddingTop: 6,
		flexDirection: "row",
		alignItems: "flex-end",
		justifyContent: "space-between",
	},
	textInput: {
		width: "86%",
		borderRadius: 20,
		paddingHorizontal: 8,
		maxHeight: 100,
		color: "#222",
		backgroundColor: "#f0f0f0",
	},
});




