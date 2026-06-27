import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Dimensions, Image, FlatList, Modal, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View, Alert, Keyboard } from 'react-native';
import Animated, { useAnimatedKeyboard, Easing, LinearTransition, SlideInRight, SlideOutRight, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { } from "react-native-keyboard-controller"
import RNFS from "react-native-fs"
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import Oct from "react-native-vector-icons/Octicons"
import Share from 'react-native-share';
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { useRealm, useQuery, } from "@realm/react";
import { useChatBoxSectorId, useDomain, useUser } from '../../../store/useStore';
import { chatDate } from '../../../../utils/dateFormats';
import { appendMessage } from '../../../apis/chat.api';
import { url } from '../../../apis/socket';
import ExpandableInput from './ExpandableInput';
import CameraView from './stackScreens/CameraView';
import Audio from "./mediaTypes/Audio"
import Doc from "./mediaTypes/Doc"
import Picture from "./mediaTypes/Picture"
import Video from "./mediaTypes/Video"
import ChatBoxImagesModal from "./ChatBoxImagesModal"
const { width, height } = Dimensions.get('window');

const shareFile = async (fileUri) => {
	try {
		const path = Platform.OS === 'android' ? decodeURIComponent(fileUri.replace('file://', '')) : fileUri;
		const exists = await RNFS.exists(path);
		if (!exists) {
			console.log('File does not exist');
			return;
		}
		const filename = path.split('/').pop();
		const cachePath = `${RNFS.CachesDirectoryPath}/${filename}`;
		await RNFS.copyFile(path, cachePath);
		await Share.open({
			url: `file://${cachePath}`,
		});
	} catch (error) {
		console.log('Error sharing file:', error);
	}
};

const forwardMessages = (ids) => {

}

function DateInfo({ info }) {
	return (
		<View style={{ marginVertical: 10, alignItems: "center" }}>
			<View style={{ backgroundColor: '#eee3', paddingHorizontal: 12, borderRadius: 12 }}>
				<Text style={{ color: '#777', fontSize: 12, fontWeight: '600' }}>{chatDate(info.dateInfo)}</Text>
			</View>
		</View>
	)
};

function Note({ isMine, item, handlePress, handleLongPress }) {
	const [noOfLines, setNoOfLines] = useState({})
	return (
		<Pressable
			numberOfLines={noOfLines[item._id] ? undefined : item.pictures?.length === 0 ? 20 : 6}
			onPress={() => { handlePress(item) && setNoOfLines(prev => ({ ...prev, [item._id]: !prev[item._id] })) }}
			onLongPress={() => { handleLongPress(item) }}
			style={
				[styles.bubble,
				{ backgroundColor: isMine ? '#DCF8C6' : '#E5E5EA', borderTopLeftRadius: isMine ? 8 : 0, borderTopRightRadius: isMine ? 0 : 8 }]}
		>
			<Text style={styles.messageText}>{item.note}</Text>
			<Text style={[styles.timestamp, { color: item._id ? "#111" : "#999" }]}>
				{new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
			</Text>
		</Pressable>
	)
};

function FileThumbnail({ item, icon, bgColor, deleteFile }) {
	return (
		<View style={[styles.thumbContainer, { backgroundColor: bgColor }]}>
			<Mci name={icon} size={40} color="#fff" />
			<Text style={styles.fileName} numberOfLines={1}>
				{item.name}
			</Text>
			<RemoveButton deleteFile={deleteFile} />
		</View>
	);
};

function RemoveButton({ deleteFile }) {
	return (
		<Mci name="window-close" size={24} color="#444" style={styles.rmFile}
			onPress={deleteFile}
		/>
	)
};

function RenderThumbNail({ item, deleteFile }) {
	if (item.type.startsWith("image/") || item.path)
		return (
			<View style={styles.thumbContainer}>
				<Image source={{ uri: item.localUri || `file://${item.path}` }} style={{ width: "100%", height: "100%", borderRadius: 8 }} />
				<RemoveButton deleteFile={deleteFile} />
			</View>
		)
	if (item.type.startsWith("audio/")) {
		return <FileThumbnail item={item} icon="music" bgColor="#6C63FF" deleteFile={deleteFile} />;
	} else if (item.type === "application/pdf") {
		return <FileThumbnail item={item} icon="file-pdf-box" bgColor="#d32f2f" deleteFile={deleteFile} />;
	} else if (item.type === "application/vnd.ms-excel" || item.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
		return <FileThumbnail item={item} icon="file-excel-box" bgColor="#1D6F42" deleteFile={deleteFile} />;
	} else if (item.type === "application/msword" || item.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
		return <FileThumbnail item={item} icon="file-word-box" bgColor="#2B579A" deleteFile={deleteFile} />;
	} else if (item.type === "application/vnd.ms-powerpoint" || item.type === "application/vnd.openxmlformats-officedocument.presentationml.presentation") {
		return <FileThumbnail item={item} icon="file-powerpoint-box" bgColor="#FF4B4B" deleteFile={deleteFile} />;
	} else {
		return <FileThumbnail item={item} icon="file" bgColor="#aaa" deleteFile={deleteFile} />;
	}
};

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


const RenderItem = memo(({ item, selectedMessages, hideMessageTools, handlePress, handleLongPress, currAudioId, setCurrAudioId, currAudio, setCurrAudio, allSliders, setAllSliders }) => {
	const { user } = useUser.getState();
	const isMine = item.creator_id === user._id;
	let content;
	const itemRef = useRef(null);
	const swipeableRef = useRef(null);

	const getItemY = () => {
		return 0
	};
	// const getItemY = () =>
	// 	new Promise((resolve) => {
	// 		itemRef.current?.measureInWindow((x, y) => resolve(y));
	// 	});

	if (item.note) {
		content = <Note isMine={isMine} item={item} handlePress={handlePress} handleLongPress={handleLongPress} />;
	}
	if (item.type) {
		switch (true) {
			case item.type?.startsWith('image/'):
				content = <Picture item={item} handlePress={handlePress} handleLongPress={handleLongPress} />;
				break;
			case item.type?.startsWith('audio/'):
				content = <Audio
					isMine={isMine}
					item={item}
					currAudioId={currAudioId}
					setCurrAudioId={(id) => setCurrAudioId(id)}
					currAudio={currAudio}
					setCurrAudio={(i) => setCurrAudio(i)}
					allSliders={allSliders}
					setAllSliders={setAllSliders}
					handlePress={handlePress}
					handleLongPress={handleLongPress}
				/>;
				break;
			case item.type?.startsWith('video/'):
				content = <Video item={item} handlePress={handlePress} handleLongPress={handleLongPress} />;
				break;
			case item.type === 'application/pdf':
				content = <Doc isMine={isMine} item={item} icon="file-pdf-box" bgColor="#d32f2f" handlePress={handlePress} handleLongPress={handleLongPress} />;
				break;
			case item.type === 'application/msword':
			case item.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
				content = <Doc isMine={isMine} item={item} icon="file-word-box" bgColor="#2B579A" handlePress={handlePress} handleLongPress={handleLongPress} />;
				break;
			case item.type === 'application/vnd.ms-excel':
			case item.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
				content = <Doc isMine={isMine} item={item} icon="file-excel-box" bgColor="#1D6F42" handlePress={handlePress} handleLongPress={handleLongPress} />;
				break;
			case item.type === 'application/vnd.ms-powerpoint':
			case item.type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
				content = <Doc isMine={isMine} item={item} icon="file-powerpoint-box" bgColor="#FF4B4B" handlePress={handlePress} handleLongPress={handleLongPress} />;
				break;
			case item.type === 'text/plain':
				content = <Doc isMine={isMine} item={item} icon="file-document-box" bgColor="#ccc" handlePress={handlePress} handleLongPress={handleLongPress} />;
				break;
			default:
				content = <Doc isMine={isMine} item={item} bgColor="#ccc" handlePress={handlePress} handleLongPress={handleLongPress} />;
		}
	}

	return (
		item.dateInfo ?
			<DateInfo info={item} /> :
			item.deleted ?
				<View style={{ alignItems: isMine ? 'flex-end' : 'flex-start' }}>
					<Text>deleted</Text>
				</View>
				:
				<ReanimatedSwipeable
					ref={swipeableRef}
					friction={2}
					renderLeftActions={LeftAction}
					onSwipeableOpen={() => swipeableRef?.current?.reset()}
				>
					<Pressable style={
						[styles.messageContainer,
						{
							backgroundColor: selectedMessages.some(i => i._id === item._id) ? "#b4c6a766" : null,
							alignItems: isMine ? 'flex-end' : 'flex-start',
						}]}
						onPress={() => {
							handlePress(item);
							if ((item._id) === currAudioId) {
								setCurrAudioId("")
								currAudio?.pausePlayer()
							};
						}}
						onLongPress={async () => {
							handleLongPress({ nativeEvent: { pageY: getItemY() } }, item);
							if ((item._id) === currAudioId) {
								setCurrAudioId("")
								currAudio?.pausePlayer()
							};
						}}
						onStartShouldSetResponder={() => { hideMessageTools() }}
						ref={itemRef}
					>
						{content}
						{selectedMessages.includes(item._id) && (
							<View
								pointerEvents="auto"
								style={{
									...StyleSheet.absoluteFillObject,
									backgroundColor: 'rgba(255,255,255,0.2)',
								}}
							/>
						)}
					</Pressable>
				</ReanimatedSwipeable>

	);
});

export default function ChatBox({ navigation, visible, focusTextInput, onClose, startCall, currAudio, setCurrAudio, currAudioId, setCurrAudioId, allSliders, setAllSliders }) {
	const realm = useRealm()
	const { chatBoxSectorId } = useChatBoxSectorId()
	const dataDB = useQuery('Data').filtered('sector_id == $0', chatBoxSectorId).sorted("createdAt", true)
	const sectorDB = useQuery("Sector")
	const translateX = useSharedValue(width)
	const { currDomainId } = useDomain()
	const [files, setFiles] = useState([])
	const chatBoxImages = dataDB.filtered('type == "image/jpeg"').sorted("createdAt", false)
	const [textInput, setTextInput] = useState('');
	const [selectedMessages, setSelectedMessages] = useState([]);
	const [messagesFlatlistHeight, setMessagesFlatlistHeight] = useState(0)
	const [y, setY] = useState(0);
	const [cameraOn, setCameraOn] = useState(false)
	const sector = sectorDB.find(j => j._id === chatBoxSectorId)
	const messagesFlatlistRef = useRef(null)
	const prevLengthRef = useRef(sector?.data?.length || 0);
	const filesFlatListRef = useRef(null)
	const keyboard = useAnimatedKeyboard({
		isStatusBarTranslucentAndroid: true,
	})
	const container = useAnimatedStyle(() => ({
		transform: [{ translateY: messagesFlatlistHeight > height - keyboard.height.value ? -keyboard.height.value : 0 }]
	}));
	const textBox = useAnimatedStyle(() => ({
		transform: [{ translateY: -keyboard.height.value }] //, { translateX: translateX.value }
	}));

	const imageIndexMap = useMemo(() => {
		const map = new Map();
		chatBoxImages.forEach((img, index) => {
			map.set(img.id.toString(), index);
		});
		return map;
	}, [chatBoxImages]);

	const handleSendMessage = async (publicKey) => {
		try {
			if (!textInput.trim() && files.length === 0) {
				return
			}
			if (textInput) {
				appendMessage(textInput.trim(), chatBoxSectorId, currDomainId, sector.time, realm, publicKey)
			} else {
				for (let i of files) {
					appendMessage(i, chatBoxSectorId, currDomainId, sector.time, realm, publicKey)
				}
			}
			setTextInput("");
			setFiles([]);
		} catch (err) {
			console.log(err)
		}
	};

	const handleNavigate = () => {
		if (currDomainId === "ccccccc") {
			if (sector.title !== "AI") {
				navigation.navigate("post", { screen: "profile", params: { _id: sector._id, title: sector.title, routeName: "main" } })
			}
		} else {
			navigation.navigate("sectorDetail", {})
		}
	};

	const [pressedItemId, setPressedItemId] = useState("");
	const handlePress = (item) => {
		setPressedItemId(item.id.toString());
		if (selectedMessages.length === 0) {
			return true
		} else {
			if (selectedMessages.some(i => i._id === item._id)) {
				setSelectedMessages(prev => prev.filter(i => i._id !== item._id));
			} else {
				setSelectedMessages(prev => [...prev, item]);
			}
			return false
		}
	};

	const handleLongPress = (event = {}, item) => {
		// const { nativeEvent } = event;
		// const { pageY } = nativeEvent;
		// setY(pageY)
		setSelectedMessages(prev => [...prev, item]);
	};

	const delMessage = (ids) => {
		const _ids = ids.map(i => i._id)
		_ids.forEach(i => {
			const data = realm.objectForPrimaryKey("Data", i)
			if (data) {
				realm.write(() => {
					data.deleted = true
					data.note = null
					data.type = null
					data.uri = null
				})
			}
		});
		setSelectedMessages([])
	};

	useEffect(() => {
		return () =>
			navigation.getParent()?.setOptions({
				tabBarStyle: {
					borderTopWidth: 0, zIndex: 1, position: "absolute"
				},
			});
	}, []);

	useEffect(() => {
		translateX.value = withTiming(
			visible ? 0 : width - 75,
			{
				duration: 450,
				easing: Easing.out(Easing.exp),
			}
		);
	}, [visible]);

	useEffect(() => {
		const sector = realm.objectForPrimaryKey("Sector", chatBoxSectorId)
		if (sector) {
			realm.write(() => {
				sector.unread = 0
			})
		}
	}, []);

	useEffect(() => {
		const currentLength = sector?.data?.length || 0;
		if (currentLength > prevLengthRef.current) {
			messagesFlatlistRef.current?.scrollToOffset({
				offset: 0,
				animated: !true,
			});
		}
		prevLengthRef.current = currentLength;
	}, [sector?.data?.length]);

	useEffect(() => {
		if (Platform.OS === 'android') {
			const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
				if (selectedMessages.length >= 1) {
					setSelectedMessages([])
				} else {
					onClose?.();
				}
				return true;
			});
			return () => { backHandler.remove() };
		}
	}, []);

	return (
		<Animated.View style={styles.container} entering={SlideInRight} exiting={SlideOutRight}>
			<View style={styles.sectionHeader} >
				<Mci name="arrow-left-thin" size={26} onPress={() => {
					if (selectedMessages.length >= 1) {
						setSelectedMessages([])
					} else {
						onClose();
					}
				}} />
				<Image source={{ uri: `${url}/chat/sector_img/${sector.img}`, headers: { Authorization: "Bearer " + "accessToken" } }} style={styles.sectorLogo} />
				<Text numberOfLines={1} style={[styles.title, {}]} onPress={handleNavigate}>
					{sector.title}
				</Text>
				<Mci name="phone-outline" size={24} onPress={() => startCall({ audio: true })} style={{ marginStart: "auto", marginEnd: 18 }} />
				<Mci name="video-outline" size={24} onPress={() => startCall({ audio: true, video: true })} />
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
			<View style={[styles.container]}>
				<Modal visible={cameraOn} onRequestClose={() => setCameraOn(false)}>
					<CameraView setFiles={setFiles} close={() => { setCameraOn(false) }} />
				</Modal>
				<ChatBoxImagesModal chatBoxImages={chatBoxImages} imageIndex={imageIndexMap.get(pressedItemId)} />
				<Animated.View style={[container]}>
					<FlatList
						inverted
						ref={messagesFlatlistRef}
						data={dataDB}
						keyExtractor={(item) => item._id || item.id}
						onLayout={(e) => {
							const { height } = e.nativeEvent.layout
							setMessagesFlatlistHeight(height)
						}}
						initialNumToRender={30}
						// maxToRenderPerBatch={30}
						// windowSize={10}
						renderItem={({ item }) => <RenderItem
							item={item}
							selectedMessages={selectedMessages}
							hideMessageTools={() => { setSelectedMessages([]) }}
							handlePress={(e) => {
								return handlePress(item);
								if (item._id) {
									return handlePress(item);
								}
								return true
							}}
							handleLongPress={(e) => {
								if (item._id) {
									handleLongPress(e, item);
								}
							}}
							currAudio={currAudio}
							setCurrAudio={setCurrAudio}
							currAudioId={currAudioId}
							setCurrAudioId={setCurrAudioId}
							allSliders={allSliders}
							setAllSliders={setAllSliders}
						/>}
						style={[{ marginBottom: 46, marginTop: 40, paddingTop: 2, }]}
						contentContainerStyle={{
							flexGrow: 1,
							justifyContent: 'flex-end'
						}}
						ListHeaderComponent={
							<FlatList
								horizontal
								ref={filesFlatListRef}
								keyboardShouldPersistTaps="always"
								showsHorizontalScrollIndicator={false}
								data={files}
								keyExtractor={item => item.sourceUri || item.path}
								contentContainerStyle={{ columnGap: 4, alignItems: "center", paddingStart: 4 }}
								renderItem={({ item }) =>
									<RenderThumbNail
										item={item}
										deleteFile={() => setFiles(prev => prev.filter(i => (i.sourceUri || i.path) !== (item.sourceUri || item.path)))}
									/>}
							/>
						}
						ListEmptyComponent={<Text style={{ marginTop: 16, textAlign: "center", color: "#bbb" }}>Type to send your first message</Text>}
					/>
				</Animated.View>
				<Animated.View style={[styles.textBox, textBox]}>
					<ExpandableInput
						ref={filesFlatListRef}
						textInput={textInput}
						focusTextInput={focusTextInput}
						setTextInput={setTextInput}
						setFiles={setFiles}
						setCameraOn={() => setCameraOn(true)}
					/>
					<TouchableOpacity onPress={() => handleSendMessage(sector.publicKey)} style={styles.sendButton}>
						<Mci name={textInput || files.length > 0 ? "send" : "microphone-outline"} size={28} color="#af7" />
					</TouchableOpacity>
				</Animated.View>
			</View>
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
	container: {
		flex: 1,
		position: 'absolute',
		top: 0,
		bottom: 0,
		width: width - 75,
		alignSelf: "flex-end",
		paddingTop: 8,
		backgroundColor: '#fff',
		zIndex: 2
	},
	fileName: {
		fontSize: 11,
		color: "#fff",
		marginTop: 2,
		paddingHorizontal: 4,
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
	rmFile: {
		position: "absolute",
		right: 2,
		top: 2
	},
	sectionHeader: {
		width: width - 75,
		height: 54,
		paddingEnd: 10,
		backgroundColor: "#fff",
		flexDirection: "row",
		alignItems: "center",
		position: "absolute",
		right: "auto",
		zIndex: 3
	},
	sectorLogo: {
		width: 34,
		height: 34,
		marginStart: 6,
		borderRadius: 17,
		backgroundColor: "#ccc"
	},
	sendButton: {
		width: 40,
		height: 40,
		borderRadius: "50%",
		backgroundColor: "#f2f2f2",
		justifyContent: "center",
		alignItems: "center",
	},
	textBox: {
		width: "100%",
		backgroundColor: "#fff",
		flexDirection: 'row',
		alignItems: "flex-end",
		justifyContent: "space-between",
		paddingEnd: 2,
		position: "absolute",
		bottom: 1,
		zIndex: 3
	},
	thumbContainer: {
		width: 160,
		height: 100,
		marginTop: 8,
		borderRadius: 8,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: "#f2f2f2",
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
