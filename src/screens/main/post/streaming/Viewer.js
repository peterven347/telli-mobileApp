import React, { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native"
import Ion from "react-native-vector-icons/Ionicons"
import { VideoView, useEvent, useVideoPlayer } from 'react-native-video';
import LiveComments from "./LiveComments"
import { socketEmit, url } from "../../../../apis/socket";
import { Portal } from "react-native-paper";
import { useAudio } from "../../../../store/useStore";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window')
const rtmpUrl = url.split(":")[1]

const VideoItem = memo(function VideoItem({ media }) {
	const videoViewRef = useRef(null)
	const soundRef = useAudio((s) => s.soundRef)
	const setCurrAudioId = useAudio((s) => s.setCurrAudioId)

	const player = useVideoPlayer(
		// { uri: `https://www.w3schools.com/html/mov_bbb.mp4` },
		{ uri: `http:${rtmpUrl}:8888/${media._id}/index.m3u8` },
		(_player) => {
			_player.play();
			if (_player.isPlaying) {
				onPausePlay()
			}
		}
	);

	const onPausePlay = async () => {
		try {
			await soundRef?.pausePlayer()
			setCurrAudioId('')
		} catch (err) {
			console.log('Failed to stop playback:', err)
		}
	}

	const handlePictureInPicture = async () => {
		try {
			if (!videoViewRef.current) {
				return;
			}
			await videoViewRef.current.enterPictureInPicture();
		} catch (error) {
		}
	};

	return (
		<VideoView
			// style={styles.slide}
			style={styles.media}
			ref={videoViewRef}
			player={player}
			pictureInPicture={true}
			autoEnterPictureInPicture={true}
			resizeMode="contain"
		/>
	)
})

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
					borderTopWidth: 0, position: "absolute"
				},
			});
	}, []);

	return (
		// <Portal>
		<View style={{ flex: 1 }}>
			{/* <Video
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
				/> */}

			<VideoItem media={channel} />
			<View style={styles.header}>
				<Ion name="close" color="#fff" size={30} style={{}} onPress={() => { stopWatching() }} />
			</View>
			<LiveComments routeName={route.name} channelId={channel._id} />
		</View>
		// </Portal>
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
		width: SCREEN_WIDTH - 20,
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
	slide: {
		width: SCREEN_WIDTH,
		justifyContent: 'center',
		alignItems: 'center',
	},
	media: {
		width: SCREEN_WIDTH,
		height: '100%',
	},
});




