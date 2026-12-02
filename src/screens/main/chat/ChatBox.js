import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Dimensions, Image, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInRight, SlideOutRight, useAnimatedStyle } from "react-native-reanimated";
import { useAnimatedKeyboard } from 'react-native-keyboard-controller'
import { useRealm, useQuery } from "@realm/react";
import { BSON } from 'realm';
import { useFocusEffect } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import InCallManager from 'react-native-incall-manager';
import RNFS from "react-native-fs"
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import Mi from "react-native-vector-icons/MaterialIcons"
import Oct from "react-native-vector-icons/Octicons"
import Share from 'react-native-share';
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";

import ExpandableInput from './ExpandableInput';
import CameraView from '../../../components/CameraView';
import Audio from "./messageTypes/Audio";
import Doc from "./messageTypes/Doc";
import Location from "./messageTypes/Location";
import Note from "./messageTypes/Note";
import Picture from "./messageTypes/Picture"
import { Info, DateInfo } from "./messageTypes/Info"
import { useAudio, useCallStore, useChatBoxSectorId, useCloudName, useDomain, useSearchedNote, useSelectMessages, useUser } from '../../../store/useStore';
import { socketEmit } from '../../../apis/socket';
import { appendMessage } from '../../../apis/chat.api';

const { width, height: DEVICE_HEIGHT } = Dimensions.get('screen');

const shareFile = async (fileUri) => {
	let cachePath;
	try {
		const path = Platform.OS === 'android'
			? decodeURIComponent(fileUri.replace('file://', ''))
			: fileUri;

		const exists = await RNFS.exists(path);
		if (!exists) {
			console.log('File does not exist');
			return;
		}

		const filename = path.split('/').pop();
		cachePath = `${RNFS.CachesDirectoryPath}/${filename}`;
		await RNFS.copyFile(path, cachePath);

		await Share.open({ url: `file://${cachePath}` });
	} catch (err) {
		console.error('Share failed:', err);
	} finally {
		if (cachePath && await RNFS.exists(cachePath)) {
			await RNFS.unlink(cachePath).catch(() => { });
		}
	}
};

const forwardMessages = (ids) => {

}

function LeftAction(prog, drag) {
	const styleAnimation = useAnimatedStyle(() => {
		return {
			transform: [{ translateX: drag.value - 50 }],
		};
	});

	return (
		<Animated.View style={[styleAnimation, { alignItems: "center", justifyContent: "center" }]}>
			<Oct name="reply" color="" size={16} />
		</Animated.View>
	);
}

function getContent(item, media, mediaIndex,) {
	const type = item.type;
	switch (true) {
		case type === "date-info":
			return <DateInfo info={item} />;
		case type?.startsWith('image/'):
		case type?.startsWith('video/'):
			return <Picture item={item} media={media} mediaIndex={mediaIndex} />;
		case type === "note":
			return <Note item={item} />;
		case type?.startsWith('audio/'):
			return <Audio item={item} />;
		case type === 'application/pdf':
			return <Doc item={item} icon="file-pdf-box" bgColor="#d32f2f" />;
		case type === 'application/msword':
		case type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
			return <Doc item={item} icon="file-word-box" bgColor="#2B579A" />;
		case type === 'application/vnd.ms-excel':
		case type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
			return <Doc item={item} icon="file-excel-box" bgColor="#1D6F42" />;
		case type === 'application/vnd.ms-powerpoint':
		case type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
			return <Doc item={item} icon="file-powerpoint-box" bgColor="#FF4B4B" />;
		case type === 'text/plain':
			return <Doc item={item} icon="file-document-box" bgColor="#ccc" />;
		case type === 'location':
			return <Location item={item} icon="file-document-box" bgColor="#ccc" />;
		case type === 'removed':
		case type === 'self-removed':
			return <Info info={item} />;
		default:
			return null;
	}
}

const RenderItem = memo(({ item, media, mediaIndex }) => {
	const itemRef = useRef(null);
	const swipeableRef = useRef(null);

	const content = useMemo(
		() => getContent(
			item,
			media,
			mediaIndex
		),
		[media, mediaIndex,] // item,
	);

	const getItemY = () => 0;
	// const getItemY = () =>
	//  new Promise((resolve) => {
	//      itemRef.current?.measureInWindow((x, y) => resolve(y));
	//  });

	return (
		<ReanimatedSwipeable
			enabled={!!item._id && !item.type.includes("info")}
			ref={swipeableRef}
			friction={2}
			renderLeftActions={LeftAction}
			onSwipeableOpen={() => swipeableRef?.current?.reset()}
			containerStyle={styles.messageContainer}
		>
			{content}
		</ReanimatedSwipeable>
	);
});

export default function ChatBox({ navigation, onClose }) {
	const startCall = (arg) => {
		InCallManager.startRingback()
		useCallStore.getState().setCallArgs(arg)
		socketEmit("create-call", { sectorId: chatBoxSectorId, arg })
		useCallStore.getState().setDidIOffer(true)
		navigation.navigate("peerCall", { name: sector.title, id: sector.id })
	};

	const { chatBoxSectorId } = useChatBoxSectorId()
	const { currDomainId } = useDomain()
	const { cloudName } = useCloudName()
	const userId = useUser.getState().user._id;
	const keyboard = useAnimatedKeyboard()
	const realm = useRealm()
	const dataDB = useQuery('Data').filtered('sector_id == $0', new BSON.ObjectId(chatBoxSectorId)).sorted("createdAt", true)
	const chatBoxImages = useQuery('Data').filtered('sector_id == $0 AND (type BEGINSWITH "image/" OR type BEGINSWITH "video/")', new BSON.ObjectId(chatBoxSectorId))
	const sector = useQuery('Sector').filtered('_id == $0', new BSON.ObjectId(chatBoxSectorId))[0];
	const messagesFlatlistRef = useRef(null)
	const currAudioId = useAudio((i) => i.currAudioId);
	const selectedNoteId = useSearchedNote((s) => s.selectedNoteId);
	const selectedNoteTrigger = useSearchedNote((s) => s.selectedNoteTrigger);
	const selectedMessages = useSelectMessages((state) => state.selectedMessages);
	const clearSelectedMessages = useSelectMessages((state) => state.clearSelectedMessages);
	const [files, setFiles] = useState([])
	const [location, setLocation] = useState({})
	const [textInput, setTextInput] = useState('');
	const [showScrollButton, setShowScrollButton] = useState(false);
	const [cameraOn, setCameraOn] = useState(false)
	const flatListHeight = useAnimatedStyle(() => ({
		height: showScrollButton ? DEVICE_HEIGHT - 96 : DEVICE_HEIGHT - 98 - keyboard.height.value
	}));

	const textBox = useAnimatedStyle(() => ({
		transform: [{ translateY: showScrollButton ? -keyboard.height.value : 0 }]
	}));

	const mediaIndexMap = useMemo(() => {
		const map = new Map();
		chatBoxImages.forEach((img, index) => {
			map.set(img.id.toString(), index);
		});
		return map;
	}, [chatBoxImages]);

	const media = useMemo(() => {
		return chatBoxImages.map((item) => ({
			uri: item.uri,
		}));
	}, [chatBoxImages]);

	const hideMessageTools = useCallback(() => {
		clearSelectedMessages();
	}, []);

	const messages = [...selectedMessages.values()];
	const allHaveNotes = messages.every(m => m.note);
	const isFile = messages.length === 1 && !!messages[0]?.uri;

	const handleScroll = (e) => {
		const offsetY = e.nativeEvent.contentOffset.y;
		setShowScrollButton(offsetY > 50 ? true : false);
	};

	const handleSendMessage = async () => {
		try {
			if (!textInput.trim() && files.length === 0 && Object.keys(location).length === 0) {
				return
			}
			setTextInput("");
			setFiles([]);
			setLocation({})
			if (textInput) {
				appendMessage(textInput, chatBoxSectorId, currDomainId, sector.time, realm, sector.publicKey)
			} else if (Object.keys(location).length > 0) {
				appendMessage(location, chatBoxSectorId, currDomainId, sector.time, realm, sector.publicKey)
			} else {
				for (let i of files) {
					appendMessage(i, chatBoxSectorId, currDomainId, sector.time, realm, sector.publicKey)
				}
			}
			if (showScrollButton) {
				messagesFlatlistRef.current?.scrollToOffset({
					offset: 0,
					animated: true,
				})
			}
		} catch (err) {
			console.log(err)
		}
	};

	const handleNavigate = () => {
		if (currDomainId === "cccccccccccccccccccccccc") {
			if (sector.title !== "bot") {
				navigation.navigate("feed", { screen: "profile", params: { _id: sector._id.toHexString(), title: sector.title, routeName: "main" } })
			}
		} else {
			navigation.navigate("sectorDetail", { sectorId: sector._id.toHexString() })
		}
	};

	const delMessage = async () => {
		await Promise.all(
			messages.map(async (i) => {
				const data = realm.objectForPrimaryKey(
					"Data",
					new BSON.ObjectId(i.id)
				);
				if (!data) return;

				const path = data.uri
				if (path && await RNFS.exists(path)) {
					await RNFS.unlink(path);
				}
				realm.write(() => {
					data.type = "deleted";
					data.note = null;
					data.uri = null;
					data.size = null;
				});
			})
		);
		clearSelectedMessages()
	};

	const onScrollToIndexFailed = useCallback((info) => {
		const wait = new Promise((resolve) => setTimeout(resolve, 300));
		wait.then(() => {
			messagesFlatlistRef.current?.scrollToIndex({ index: info.index, animated: true });
		});
	}, []);

	useLayoutEffect(() => {
		const sector = realm.objectForPrimaryKey("Sector", new BSON.ObjectId(chatBoxSectorId));
		const domain = realm.objectForPrimaryKey("Domain", new BSON.ObjectId(sector.domain_id));
		if (!sector) return;
		if (!selectedNoteId && sector.lastViewedMessageId) {
			const index = dataDB.findIndex((m) => m.id.toString() === sector.lastViewedMessageId);
			if (index !== -1) {
				requestAnimationFrame(() => {
					messagesFlatlistRef.current?.scrollToIndex({ index, animated: false });
				});
			}
		}
		realm.write(() => {
			domain.unread = Math.max(0, domain.unread - sector.unread);
			sector.lastViewedMessageId = null;
			sector.unread = 0;
		});
	}, []);

	useLayoutEffect(() => {
		if (!selectedNoteId) return;
		const index = dataDB.findIndex((item) => item.id.toString() === selectedNoteId);

		if (index === -1) {
			return;
		}
		requestAnimationFrame(() => {
			messagesFlatlistRef.current?.scrollToIndex({ index, viewPosition: 1, animated: false });
		});
	}, [selectedNoteTrigger]);

	useLayoutEffect(() => {
		return () =>
			navigation.getParent()?.setOptions({
				tabBarStyle: {
					borderTopWidth: 0, position: "absolute"
				},
			});
	}, []);

	const selectedMessagesRef = useRef(selectedMessages);

	useEffect(() => {
		selectedMessagesRef.current = selectedMessages;
	}, [selectedMessages]);

	useFocusEffect(
		useCallback(() => {
			const backHandler = BackHandler.addEventListener(
				'hardwareBackPress',
				() => {
					if (selectedMessagesRef.current.size > 0) {
						clearSelectedMessages();
					} else {
						onClose?.();
					}

					return true;
				}
			);

			return () => backHandler.remove();
		}, [clearSelectedMessages, onClose])
	);

	const ListEmptyComponent = useMemo(() => (
		<Text style={styles.listEmptyComponent}>
			Type to send your first message
		</Text>
	), []);

	const renderItem = useCallback(({ item }) => (
		<RenderItem
			item={item}
			isMine={item.creator_id.equals(userId)}
			isSelected={selectedMessages.has(item._id)}
			isCurrentAudio={currAudioId === item._id}
			hideMessageTools={hideMessageTools}
			media={media}
			mediaIndex={mediaIndexMap.get(item.id.toString())}
		/>
	), [selectedMessages]);

	return (
		<Animated.View style={styles.chatBox} entering={SlideInRight} exiting={SlideOutRight}>
			<Modal visible={cameraOn} onRequestClose={() => setCameraOn(false)}>
				<CameraView setFiles={setFiles} close={() => { setCameraOn(false) }} />
			</Modal>

			<View style={styles.sectionHeader} >
				<Pressable
					hitSlop={50}
					onPress={onClose}>
					<Mci name="arrow-left-thin" size={26} />
				</Pressable>
				<Image source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${sector._id}` }} style={styles.sectorLogo} />
				<Text numberOfLines={1} style={[styles.title, {}]} onPress={handleNavigate}>{sector.title}</Text>
				<Mci name="phone-outline" size={24} onPress={() => startCall({ audio: true })} style={styles.phone} />
				{true && <Mci name="video-outline" size={24} onPress={() => startCall({ audio: true, video: true })} />}

				{selectedMessages.size > 0 &&
					<View style={[styles.popup]}>
						<Mci name="close" size={24} color="#fff" onPress={() => clearSelectedMessages()} />
						<Mci name="delete-outline" size={24} color="#fff" onPress={delMessage} />
						<Mci name="share" size={22} color="#fff" onPress={() => forwardMessages(Array.from(selectedMessages.values()))} />
						{allHaveNotes && <Mci name="content-copy" size={22} color="#fff" onPress={() => { }} />}
						{isFile && <Mci name="share-variant" size={24} color="#fff" onPress={() => shareFile(messages[0].uri)} />}
						<View style={styles.sizeView}>
							<Text style={styles.sizeText}>{selectedMessages.size}</Text>
						</View>
					</View>
				}
			</View>
			<Animated.FlatList
				inverted
				ref={messagesFlatlistRef}
				data={dataDB}
				onScroll={handleScroll}
				renderItem={renderItem}
				keyExtractor={(item) => item._id?.toString() || item.id.toString()}
				style={flatListHeight}
				contentContainerStyle={styles.containerStyle}
				ListEmptyComponent={ListEmptyComponent}
				onScrollToIndexFailed={onScrollToIndexFailed}
				removeClippedSubviews={false}
				initialNumToRender={30}
				maxToRenderPerBatch={15}
				updateCellsBatchingPeriod={30}
				windowSize={15}
				scrollEventThrottle={16}
				maintainVisibleContentPosition={{
					minIndexForVisible: 0,
					autoscrollToTopThreshold: 10,
				}}
				keyboardShouldPersistTaps="always"
				onEndReachedThreshold={0.5}
			/>
			<Animated.View style={[styles.footer, textBox]}>
				{showScrollButton && <Pressable
					style={[styles.scroller, { bottom: files.length > 0 ? 154 : 98 }]}
					onPress={() => {
						messagesFlatlistRef.current?.scrollToOffset({
							offset: 0,
							animated: true,
						})
					}}
				>
					<Mi name="keyboard-arrow-down" color="#fff" size={32} />
				</Pressable>
				}
				{sector.isMember &&
					<>
						<ExpandableInput
							textInput={textInput}
							setTextInput={setTextInput}
							files={files}
							setFiles={setFiles}
							setLocation={setLocation}
							setCameraOn={() => setCameraOn(true)}
							handleSendMessage={handleSendMessage}
							navigation={navigation}
						/>
					</>
				}
			</Animated.View>
		</Animated.View>
	);
};

const styles = StyleSheet.create({
	bubble: {
		paddingHorizontal: 10,
		borderRadius: 8,
		borderBottomEndRadius: 0,
		maxWidth: '90%',
	},
	chatBox: {
		marginStart: 74,
		width: width - 75,
		backgroundColor: "#fff",
		position: "absolute",
		zIndex: 2,
	},
	containerStyle: {
		flexGrow: 1,
		justifyContent: 'flex-end',
		paddingTop: 44
	},
	footer: {
		position: "absolute",
		bottom: 0
	},
	img: {
		height: 130,
		marginVertical: 1,
		paddingHorizontal: 2,
		flexGrow: 1
	},
	listEmptyComponent: {
		margin: 4,
		textAlign: "center",
		color: "#bbb"
	},
	mediaIcon: {
		backgroundColor: "#fafafa",
		borderRadius: "50%",
		justifyContent: "center",
		alignItems: "center",
		height: 30,
		width: "9%",
		position: "absolute",
		bottom: 6,
		start: 6,
		zIndex: 1,
	},
	messageContainer: {
		marginBottom: 2,
		marginStart: 2,
		marginEnd: 2,
	},
	messageText: {
		fontSize: 14,
		fontWeight: 500,
	},
	phone: {
		marginStart: "auto",
		marginEnd: 18
	},
	popup: {
		padding: 4,
		height: 54,
		width: width - 75,
		// zIndex: 1,
		position: 'absolute',
		flexDirection: "row",
		alignItems: "center",
		columnGap: 24,
		backgroundColor: "rgba(41, 41, 56, 1)",
	},
	scroller: {
		position: "absolute",
		right: 2.5,
		zIndex: 1,
		borderRadius: "50%",
		backgroundColor: "#66bc"
	},
	sectionHeader: {
		height: 54,
		flexDirection: "row",
		alignItems: "center",
	},
	sectorLogo: {
		width: 34,
		height: 34,
		marginStart: 6,
		borderRadius: 17,
		backgroundColor: "#ccc"
	},
	sizeText: {
		fontSize: 24,
		fontWeight: "500",
		color: "#fff"
	},
	sizeView: {
		width: 28,
		marginStart: "auto",
		alignItems: "center"
	},
	timestamp: {
		fontSize: 10,
		textAlign: 'right',
	},
	title: {
		width: "54%",
		marginStart: 4,
		borderRadius: 2,
		fontWeight: "600",
	},
});
