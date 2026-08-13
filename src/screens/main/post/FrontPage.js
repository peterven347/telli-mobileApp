import React, { } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import Mi from "react-native-vector-icons/MaterialIcons"
import { usePostData } from '../../../store/useStore';
import { useInfinitePosts } from '../../../apis/post.api';
import ImageModal from "./ImageModal"
import FlatListandBottomSheet from "./FlatListandBottomSheet"
import SlideRevealInput from "./SlideRevealInput"

export default function FrontPage({ navigation, route }) {
	const { modalVisible } = usePostData()
	const postsQuery = useInfinitePosts({
		enabled: true,
	});
	
	return (
		<>
			<View style={styles.top}>
				<View style={styles.tv}>
					<Mi name="live-tv" size={32} color="#66b" onPress={() => navigation.navigate("channels")} />
				</View>
				<View style={styles.endIcons}>
					<SlideRevealInput />
					<TouchableOpacity onPress={() => { navigation.navigate("textBoard") }} style={styles.sendButton}>
						<Mci name="plus" size={32} color="#fff" />
					</TouchableOpacity>
				</View>
			</View>
			<FlatListandBottomSheet navigation={navigation} route={route} query={postsQuery} />
			{modalVisible && <ImageModal />}
		</>
	);
}

const styles = StyleSheet.create({
	endIcons: {
		flexDirection: "row",
		alignItems: "center",
	},
	sendButton: {
		marginLeft: 8,
		borderRadius: 24,
		paddingHorizontal: 26,
		paddingVertical: 1,
		backgroundColor: '#66b',
		justifyContent: 'center',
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
	}
});
