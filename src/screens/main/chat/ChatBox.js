import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Dimensions, Image, FlatList, Modal, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View, Alert } from 'react-native';
import Animated, { SlideInRight, SlideOutRight, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useAnimatedKeyboard } from 'react-native-keyboard-controller'
import { useRealm, useQuery } from "@realm/react";
import { BSON } from 'realm';
import { useFocusEffect } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import RNFS from "react-native-fs"
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import Mi from "react-native-vector-icons/MaterialIcons"
import Oct from "react-native-vector-icons/Octicons"
import Share from 'react-native-share';
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import ExpandableInput from './ExpandableInput';
import CameraView from './stackScreens/CameraView';
import ChatBoxImagesModal from "./stackScreens/ChatBoxImagesModal"
import Audio from "./mediaTypes/Audio";
import Doc from "./mediaTypes/Doc";
import Picture from "./mediaTypes/Picture"
import { useAudio, useChatBoxSectorId, useChatImages, useDomain, useSearchedNote, useUser } from '../../../store/useStore';
import { chatDate } from '../../../utils/dateFormats';
import { url } from '../../../apis/socket';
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

function DateInfo({ info }) {
	const formattedDate = useMemo(() => chatDate(info.createdAt), [info.createdAt]);
	return (
		<View style={{ width: width - 75, alignItems: "center" }}>
			<View style={{ backgroundColor: '#eee3', paddingHorizontal: 12, borderRadius: 12 }}>
				<Text style={{ color: '#777', fontSize: 12, fontWeight: '600' }}>{formattedDate}</Text>
			</View>
		</View>
	)
};

function Info({ info }) {
	return (
		<View style={{ width: width - 75, alignItems: "center" }}>
			<View style={{ backgroundColor: '#eee3', paddingHorizontal: 12, borderRadius: 12 }}>
				<Text style={{ color: '#777', fontSize: 12, fontWeight: '600' }}>You are no longer a member in this sector</Text>
			</View>
		</View>
	)
};

const Note = memo(function Note({ isMine, item, handlePress, handleLongPress }) {
	const [expanded, setExpanded] = useState(false);
	const bubbleStyle = useMemo(() => [
		styles.bubble,
		{
			backgroundColor: isMine ? '#DCF8C6' : '#E5E5EA',
			borderTopLeftRadius: isMine ? 8 : 0,
			borderTopRightRadius: isMine ? 0 : 8
		}
	], [isMine]);
	const timestampStyle = useMemo(() => [
		styles.timestamp,
		{ color: item._id ? "#111" : "#999" }
	], [item._id]);
	const formattedTime = useMemo(
		() => new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
		[item.createdAt]
	);

	return (
		<Pressable
			numberOfLines={expanded ? undefined : (item.pictures?.length === 0 ? 20 : 6)}
			onPress={() => {
				if (handlePress(item)) {
					setExpanded(prev => !prev);
				}
			}}
			onLongPress={() => { handleLongPress(item); }}
			style={bubbleStyle}
		>
			<Text style={styles.messageText}>{item.note}</Text>
			<Text style={timestampStyle}>
				{formattedTime}
			</Text>
		</Pressable>
	);
});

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

function getContent(item, isMine, handlePress, handleLongPress, navigation, media, mediaIndex) {
	const type = item.type;

	switch (true) {
		case type === "date-info":
			return <DateInfo info={item} />;
		case type?.startsWith('image/'):
		case type?.startsWith('video/'):
			return <Picture item={item} handlePress={handlePress} handleLongPress={handleLongPress} navigation={navigation} media={media} mediaIndex={mediaIndex} />;
		case type === "note":
			return <Note isMine={isMine} item={item} handlePress={handlePress} handleLongPress={handleLongPress} />;
		case type?.startsWith('audio/'):
			return <Audio isMine={isMine} item={item} handlePress={handlePress} handleLongPress={handleLongPress} />;
		case type === 'application/pdf':
			return <Doc isMine={isMine} item={item} icon="file-pdf-box" bgColor="#d32f2f" handlePress={handlePress} handleLongPress={handleLongPress} />;
		case type === 'application/msword':
		case type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
			return <Doc isMine={isMine} item={item} icon="file-word-box" bgColor="#2B579A" handlePress={handlePress} handleLongPress={handleLongPress} />;
		case type === 'application/vnd.ms-excel':
		case type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
			return <Doc isMine={isMine} item={item} icon="file-excel-box" bgColor="#1D6F42" handlePress={handlePress} handleLongPress={handleLongPress} />;
		case type === 'application/vnd.ms-powerpoint':
		case type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
			return <Doc isMine={isMine} item={item} icon="file-powerpoint-box" bgColor="#FF4B4B" handlePress={handlePress} handleLongPress={handleLongPress} />;
		case type === 'text/plain':
			return <Doc isMine={isMine} item={item} icon="file-document-box" bgColor="#ccc" handlePress={handlePress} handleLongPress={handleLongPress} />;
		case type === 'removed':
		case type === 'self-removed':
			return <Info info={item} />;
		default:
			return null;
	}
}

const RenderItem = memo(({ item, isSelected, hideMessageTools, handlePress, handleLongPress, media, mediaIndex, navigation }) => {
	const { user } = useUser.getState();
	const isCurrentAudio = useAudio((i) => i.currAudioId === item._id);
	const isMine = item.creator_id === user._id;

	const itemRef = useRef(null);
	const swipeableRef = useRef(null);

	const content = useMemo(
		() => getContent(item, isMine, handlePress, handleLongPress, navigation, media, mediaIndex),
		[item, isMine, handlePress, handleLongPress, navigation, media, mediaIndex]
	);

	const containerStyle = useMemo(() => [
		styles.messageContainer,
		{
			backgroundColor: isSelected ? "#b4c6a766" : null,
			alignItems: isMine ? 'flex-end' : 'flex-start',
			display: item.type !== "deleted" ? "flex" : "none"
		}
	], [isSelected, isMine, item.type]);

	const stopAudioIfPlaying = () => {
		if (isCurrentAudio) {
			const { currAudio, setCurrAudioId } = useAudio.getState();
			setCurrAudioId("");
			currAudio?.pausePlayer();
		}
	};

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
			containerStyle={containerStyle}
			onPress={() => {
				handlePress(item);
				stopAudioIfPlaying();
			}}
			onLongPress={() => {
				handleLongPress({ nativeEvent: { pageY: getItemY() } }, item);
				stopAudioIfPlaying();
			}}
			// onStartShouldSetResponder={() => { hideMessageTools(); }}
			ref={itemRef}
		>
			{content}
		</ReanimatedSwipeable>
	);
});

export default function ChatBox({ navigation, onClose, startCall }) {
	const { chatBoxSectorId } = useChatBoxSectorId()
	const keyboard = useAnimatedKeyboard()
	const realm = useRealm()
	const dataDB = useQuery('Data').filtered('sector_id == $0', chatBoxSectorId).sorted("createdAt", true)
	const sectorDB = useQuery("Sector")
	const chatBoxImages = dataDB.filtered('type BEGINSWITH "image/" OR type BEGINSWITH "video/"').sorted("createdAt", false)
	const sector = sectorDB.find(j => j._id === chatBoxSectorId)
	const messagesFlatlistRef = useRef(null)
	const selectedNoteId = useSearchedNote((s) => s.selectedNoteId);
	const selectedNoteTrigger = useSearchedNote((s) => s.selectedNoteTrigger);
	const { currDomainId } = useDomain()
	const [files, setFiles] = useState([])
	const [textInput, setTextInput] = useState('');
	const [selectedMessages, setSelectedMessages] = useState([]);
	const [showScrollButton, setShowScrollButton] = useState(false);
	const [cameraOn, setCameraOn] = useState(false)
	const keyExtractor = useCallback((item) => item._id || item.id, []);
	const flatListHeight = useAnimatedStyle(() => ({
		height: showScrollButton ? DEVICE_HEIGHT - 98 : DEVICE_HEIGHT - 98 - keyboard.height.value
	}));

	const textBox = useAnimatedStyle(() => ({
		transform: [{ translateY: showScrollButton ? -keyboard.height.value : 0 }]
	}));

	const selectedMessagesSet = useMemo(
		() => new Set(selectedMessages.map(i => i._id)),
		[selectedMessages]
	);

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
		setSelectedMessages([]);
	}, []);

	const handleScroll = (e) => {
		const offsetY = e.nativeEvent.contentOffset.y;
		setShowScrollButton(offsetY > 50 ? true : false);
	};

	const handleSendMessage = async () => {
		try {
			if (!textInput.trim() && files.length === 0) {
				return
			}
			setTextInput("");
			setFiles([]);
			if (textInput) {
				appendMessage(textInput, chatBoxSectorId, currDomainId, sector.time, realm, sector.publicKey)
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
		if (currDomainId === "ccccccc") {
			if (sector.title !== "bot") {
				navigation.navigate("post", { screen: "profile", params: { _id: sector._id, title: sector.title, routeName: "main" } })
			}
		} else {
			navigation.navigate("sectorDetail", {})
		}
	};

	const yy = ["deleted", "date-info", "removed", "self-removed"]
	const selectedMessagesRef = useRef(selectedMessages);
	selectedMessagesRef.current = selectedMessages;
	const handlePressItem = useCallback((item) => {
		if (yy.includes(item.type)) return;
		if (selectedMessagesRef.current.length === 0) {
			return true;
		}
		setSelectedMessages(prev => {
			const exists = prev.some(i => i._id === item._id);
			return exists ? prev.filter(i => i._id !== item._id) : [...prev, item];
		});
		return false;
	}, []);

	const handleLongPressItem = useCallback((event = {}, item) => {
		if (yy.includes(item.type)) return;
		setSelectedMessages(prev => [...prev, item]);
	}, []);

	const delMessage = async (ids) => {
		await Promise.all(
			ids.map(async (i) => {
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
		setSelectedMessages([]);
	};

	useLayoutEffect(() => {
		const sector = realm.objectForPrimaryKey("Sector", chatBoxSectorId);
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
			sector.unread = 0;
			sector.lastViewedMessageId = null;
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

	useEffect(() => {
		return () =>
			navigation.getParent()?.setOptions({
				tabBarStyle: {
					borderTopWidth: 0, position: "absolute"
				},
			});
	}, []);

	useFocusEffect(
		useCallback(() => {
			const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
				if (selectedMessages.length >= 1) {
					setSelectedMessages([])
				} else {
					onClose?.();
				}
				return true;
			});
			return () => { backHandler.remove() };
		}, [selectedMessages])
	);


	const contentContainerStyle = useMemo(() => ({ flexGrow: 1, justifyContent: 'flex-end', paddingTop: 44 }), []);
	const ListEmptyComponent = useMemo(() => (
		<Text style={{ margin: 4, textAlign: "center", color: "#bbb" }}>
			Type to send your first message
		</Text>
	), []);
	const onScrollToIndexFailed = useCallback((info) => {
		const wait = new Promise((resolve) => setTimeout(resolve, 300));
		wait.then(() => {
			messagesFlatlistRef.current?.scrollToIndex({ index: info.index, animated: true });
		});
	}, []);

	const renderItem = useCallback(({ item }) => (
		<RenderItem
			item={item}
			isSelected={selectedMessagesSet.has(item._id)}
			hideMessageTools={hideMessageTools}
			handlePress={handlePressItem}
			handleLongPress={handleLongPressItem}
			media={media}
			mediaIndex={mediaIndexMap.get(item.id.toString())}
			navigation={navigation}
		/>
	), [selectedMessagesSet, hideMessageTools, handlePressItem, handleLongPressItem, media, mediaIndexMap, navigation]);

	return (
		<Animated.View style={styles.chatBox} entering={SlideInRight} exiting={SlideOutRight}>
			<Modal visible={cameraOn} onRequestClose={() => setCameraOn(false)}>
				<CameraView setFiles={setFiles} close={() => { setCameraOn(false) }} />
			</Modal>

			<View style={styles.sectionHeader} >
				<Pressable
					hitSlop={50}
					onPress={() => {
						if (selectedMessages.length >= 1) {
							setSelectedMessages([])
						} else {
							onClose();
						}
					}}>
					<Mci name="arrow-left-thin" size={26} />
				</Pressable>
				<Image source={{ uri: `${url}/chat/sector_img/${sector._id}`, headers: { Authorization: "Bearer " + "accessToken" } }} style={styles.sectorLogo} />
				<Text numberOfLines={1} style={[styles.title, {}]} onPress={handleNavigate}>{sector.title}</Text>
				<Mci name="phone-outline" size={24} onPress={() => startCall({ audio: true })} style={{ marginStart: "auto", marginEnd: 18 }} />
				{true && <Mci name="video-outline" size={24} onPress={() => startCall({ audio: true, video: true })} />}

				{selectedMessages.length >= 1 &&
					<View style={[styles.popup]}>
						<Mci name="close" size={24} color="#fff" onPress={() => setSelectedMessages([])} />
						<Mci name="delete-outline" size={24} color="#fff" onPress={() => delMessage(selectedMessages)} />
						<Mci name="share" size={22} color="#fff" onPress={() => forwardMessages(selectedMessages)} />
						{selectedMessages.every(i => "note" in i) && <Mci name="content-copy" size={22} color="#fff" onPress={() => { }} />}
						{selectedMessages.length === 1 && !selectedMessages[0].note && <Mci name="share-variant" size={24} color="#fff" onPress={() => shareFile(selectedMessages[0].uri)} />}
						<View style={{ width: 28, marginStart: "auto", alignItems: "center" }}>
							<Text style={{ fontSize: 24, fontWeight: "500", color: "#fff" }}>{selectedMessages.length}</Text>
						</View>
					</View>
				}
			</View>

			<Animated.FlatList
				inverted
				ref={messagesFlatlistRef}
				data={dataDB}
				keyExtractor={keyExtractor}
				onScroll={handleScroll}
				initialNumToRender={30}
				maxToRenderPerBatch={10}
				windowSize={10}
				removeClippedSubviews={true}
				renderItem={renderItem}
				style={flatListHeight}
				contentContainerStyle={contentContainerStyle}
				ListEmptyComponent={ListEmptyComponent}
				onScrollToIndexFailed={onScrollToIndexFailed}
			/>
			<Animated.View style={[{ position: "absolute", bottom: 0 }, textBox]}>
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
	img: {
		height: 130,
		marginVertical: 1,
		paddingHorizontal: 2,
		flexGrow: 1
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
		marginVertical: 4,
		marginStart: 2,
		marginEnd: 4,
	},
	messageText: {
		fontSize: 14,
		fontWeight: 500,
	},
	popup: {
		padding: 4,
		height: 54,
		width: width - 75,
		zIndex: 1,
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
