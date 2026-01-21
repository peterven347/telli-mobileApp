import React, { useCallback, useEffect, useState } from "react";
import { Dimensions, FlatList, Image, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Video from "react-native-video";
import Oct from "react-native-vector-icons/Octicons";
import Mi from "react-native-vector-icons/MaterialIcons";
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import Animated, { useAnimatedKeyboard, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

const { width } = Dimensions.get('window');

function RenderItem({ data, handleTextLayout, toggleExpand }) {
	return (
		<View style={{ marginHorizontal: 6, marginVertical: 8, backgroundColor: "" }}>
			<View style={styles.renderItem}>
				<Image
					source={{ uri: "https://img-s-msn-com.akamaized.net/tenant/amp/entityid/BB1msFQx?w=0&h=0&q=60&m=6&f=jpg&u=t" }}
					style={styles.avatar}
				/>

				<Text onTextLayout={(e) => handleTextLayout(data._id, e)} numberOfLines={data.expanded ? 0 : 4} style={styles.textWrapper}>
					<Text style={styles.userName}>{data.userName}{" "}</Text>
					<Text style={styles.comment}>{data.comment}</Text>
				</Text>
			</View>
			{
				data?.noOfLines > 1 &&
				<Pressable hitSlop={12} style={styles.readMore} onPress={() => toggleExpand(data._id)}>
					<Mi name="keyboard-arrow-down" size={22} color="#222" />
				</Pressable>
			}
		</View>
	)
}

export default function Viewer({ route, navigation }) {
	const [textInput, setTextInput] = useState('');

	const comments = [
		{ _id: 1, userName: "John Doe", comment: "Great stream!", time: "11 : 02" },
		{ _id: 2, userName: "Jane Smith", comment: "Thanks for sharing Thanks for sharing Thanks", time: "11 : 05" },
		{ _id: 3, userName: "Alice Johnson ", comment: "Looking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more contentLooking forward to more content", time: "11 : 08" }
	];

	const [commentsData, setCommentsData] = useState(
		comments.map((c) => ({ ...c, expanded: false }))
	);

	const handleTextLayout = (id, e) => {
		const lines = e.nativeEvent.lines.length;
		setCommentsData((prev) => {
			const index = prev.findIndex((c) => c._id === id);
			if (index === -1) return prev;

			if (prev[index].noOfLines === lines) {
				return prev;
			}

			const updated = [...prev];
			updated[index] = {
				...updated[index],
				noOfLines: lines,
			};

			return updated;
		});
	};

	const toggleExpand = (id) => {
		setCommentsData((prev) =>
			prev.map((c) =>
				c._id === id ? { ...c, expanded: !c.expanded } : c
			)
		);
	};

	const translateX = useSharedValue(0)

	const keyboard = useAnimatedKeyboard({
		isStatusBarTranslucentAndroid: true,
	})
	const animatedStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: translateX.value }, { translateY: -keyboard.height.value }],
	}));

	useEffect(() => {
		navigation.getParent()?.setOptions({
			tabBarStyle: { display: 'none' },
		});

		return () =>
			navigation.getParent()?.setOptions({
				tabBarStyle: { borderTopWidth: 0 },
			});
	}, []);

	return (
		<View style={{ flex: 1 }}>
			<Video
				source={{ uri: route.streamUrl }}
				controls
				resizeMode="contain"
				style={{ height: "40%", zIndex: 2, }}
			/>
			<Animated.View style={[styles.container, animatedStyle]}>
				<FlatList
					// keyExtractor={item => item._id}
					data={[{ _id: 1, userName: "John Doe", comment: "Great stream!", time: "19 : 02" }, commentsData, commentsData, commentsData, commentsData, commentsData, commentsData, commentsData, commentsData, commentsData, commentsData, { _id: 1, userName: "John Doe", comment: "Great stream!", time: "21 : 02" }].flat()}
					renderItem={({ item }) => <RenderItem data={item} handleTextLayout={handleTextLayout} toggleExpand={toggleExpand} />}
				/>
				<View style={styles.textBox} >
					<TextInput placeholder="comment..." placeholderTextColor={"#bbb"} value={textInput} style={styles.textInput} onChangeText={(e) => setTextInput(e)} />
					<Mci name="send" size={28} color="#af7" />
				</View>
			</Animated.View>

		</View>
	);
}

const styles = StyleSheet.create({
	renderItem: {
		flexDirection: "row",
		alignItems: "flex-start",
		marginStart: 4,
		marginTop: 3,
	},
	avatar: {
		width: 36,
		height: 36,
		borderRadius: 50,
		marginRight: 6,
		position: "relative",
		bottom: 5
	},
	container: {
		flex: 1,
		width: "100&",
		backgroundColor: '#fff',
	},
	readMore: {
		width: 48,
		alignItems: "flex-end",
		borderRadius: 50,
		position: "absolute",
		right: -6,
		bottom: -4,
		marginEnd: 4,
		backgroundColor: "#fff5"
	},
	textBox: {
		flexDirection: "row",
		alignItems: "center",
		marginHorizontal: 8,
		marginBottom: 6,
		marginTop: 4,
		paddingTop: 6,
		justifyContent: "space-between",
	},
	textInput: {
		width: "86%",
		backgroundColor: "#f0f0f0",
		borderRadius: 20,
		paddingHorizontal: 8,
	},
	textWrapper: {
		flex: 1,
		fontSize: 13,
		color: "#333",
	},
	userName: {
		fontWeight: "bold",
		fontSize: 14,
		color: "#117",
	},
	comment: {
		fontSize: 13,
		color: "#333",
	},
});




