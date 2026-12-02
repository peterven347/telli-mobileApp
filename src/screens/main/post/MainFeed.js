import React, { useEffect, useState } from 'react';
import { FlatList, Image, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import Mi from "react-native-vector-icons/MaterialIcons"
import { socket } from '../../../apis/socket';
import { useInfiniteSearchPosts, useInfinitePosts } from '../../../apis/post.api';
import { useSearchUsers } from '../../../apis/user.api';
import { useCloudName } from '../../../store/useStore';
import FlatListandBottomSheet from "./FlatListandBottomSheet"
import SlideRevealInput from "./SlideRevealInput"


const renderItem = ({ item, navigation , cloudName}) => {
	return (
		<Pressable style={{ flexDirection: "row", marginBottom: 16 }} onPress={() => { navigation.navigate("profile", { userId: item._id, userName: item.user_name }) }}>
			<Image source={{ uri: `https://res.cloudinary.com/${cloudName}/image/upload/profile_photo/${item._id}` }} style={styles.profileImg} />
			<View>
				<Text>{item.user_name}•
					<Text>{item.followers_count} followers</Text>
				</Text>
				<Text numberOfLines={2}>{item.bio}</Text>
			</View>
		</Pressable>
	)
}

function UsersModal({ inputValue, debouncedSearch, setInputValue, setModalVisible, navigation }) {
	const dataa = [
		{
			_id: 1,
			user_name: 'Peter',
			bio: "we are...",
			followers_count: 8
		},
		{
			_id: 3,
			user_name: 'Peter',
			bio: "we are...",
			followers_count: 8
		},
	]
	const usersQuery = useSearchUsers({ text: debouncedSearch })
	const { data } = usersQuery
		const { cloudName } = useCloudName()
	

	return (
		<View style={{ flex: 1, backgroundColor: "#0007" }}>
			<View style={styles.usersModal}>
				<Text style={{ alignSelf: "flex-end", fontSize: 24, fontWeight: "bold" }} onPress={() => { setModalVisible(false) }}>X</Text>
				<TextInput
					style={styles.textInput}
					value={inputValue}
					onChangeText={(e) => setInputValue(e)}
				/>
				<FlatList
					data={data?.users}
					renderItem={(props) => renderItem({ ...props, navigation,cloudName })} />
			</View>
		</View>
	)
}

export default function MainFeed({ navigation, route }) {
	const [inputValue, setInputValue] = useState('');
	const [debouncedSearch, setDebouncedSearch] = useState('');
	const [modalVisible, setModalVisible] = useState(false);

	const postsQuery = !inputValue ? useInfinitePosts({ enabled: true }) : useInfiniteSearchPosts({ enabled: inputValue.length >= 3, text: debouncedSearch })

	const onChangeText = (e) => {
	}

	useEffect(() => {
		const timer = setTimeout(() => {
			setDebouncedSearch(inputValue.trim());
		}, 2000);

		return () => clearTimeout(timer);
	}, [inputValue]);

	useEffect(() => {
		if (!socket) return
		if (!socket.connected) {
			socket.connect()
		}
		socket.on("connect", async () => {
			await postsQuery.fetchNextPage()
		});
	}, [socket])

	return (
		<>
			<Modal transparent visible={modalVisible} onRequestClose={() => { setModalVisible(false) }} >
				<UsersModal inputValue={inputValue} debouncedSearch={debouncedSearch} setInputValue={setInputValue} setModalVisible={setModalVisible} navigation={navigation} />
			</Modal>

			<View style={styles.top}>
				<View style={styles.tv}>
					<Mi name="live-tv" size={32} color="#66b" onPress={() => navigation.navigate("channels")} />
				</View>
				<View style={styles.endIcons}>
					<SlideRevealInput inputValue={inputValue} setInputValue={setInputValue} onChangeText={onChangeText} />
					<TouchableOpacity onPress={() => { navigation.navigate("textBoard") }} style={styles.sendButton}>
						<Mci name="plus" size={32} color="#fff" />
					</TouchableOpacity>
				</View>
			</View>
			{inputValue &&
				<View style={{ paddingStart: 11.5, backgroundColor: "#fff" }}>
					<Text style={styles.at} onPress={() => { setModalVisible(true) }}>@</Text>
				</View>
			}
			<FlatListandBottomSheet navigation={navigation} route={route} query={postsQuery} />
		</>
	);
}

const styles = StyleSheet.create({
	at: {
		color: "#66b",
		fontSize: 34,
		fontWeight: "bold",
	},
	endIcons: {
		flexDirection: "row",
		alignItems: "center",
	},
	profileImg: {
		width: 46,
		height: 46,
		borderRadius: 25,
		backgroundColor: "#ccc",
		marginEnd: 6
	},
	sendButton: {
		marginLeft: 8,
		borderRadius: 24,
		paddingHorizontal: 26,
		paddingVertical: 1,
		backgroundColor: '#66b',
		justifyContent: 'center',
	},
	textInput: {
		borderBottomColor: "#ccc",
		borderBottomWidth: 1,
		fontSize: 14,
		color: '#000',
		paddingBottom: 1,
		marginBottom: 10
	},
	top: {
		flexDirection: 'row',
		padding: 4,
		marginBottom: 1,
		height: 60,
		alignItems: "center",
		backgroundColor: '#fff',
	},
	tv: {
		flex: 1,
		paddingStart: 4,
		columnGap: 44,
		flexDirection: "row",
		alignItems: "center",
	},
	usersModal: {
		margin: 52,
		marginTop: 73,
		padding: 6,
		backgroundColor: "#fff",
		flex: 1,
		borderRadius: 8,
		elevation: 6,
		boxShadow: "#66b",
		shadowColor: "#66b"
	}
});
