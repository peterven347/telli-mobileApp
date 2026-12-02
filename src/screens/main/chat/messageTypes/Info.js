import React, { useMemo } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native"
import { chatDate } from "../../../../utils/dateFormats";

const { width } = Dimensions.get('screen');


export function DateInfo({ info }) {
	const formattedDate = useMemo(() => chatDate(info.createdAt), [info.createdAt]);
	return (
		<View style={styles.wrapper}>
			<View style={styles.view}>
				<Text style={styles.text}>{formattedDate}</Text>
			</View>
		</View>
	)
};

export function Info({ info }) {
	return (
		<View style={styles.wrapper}>
			<View style={styles.view}>
				<Text style={styles.text}>You are no longer a member in this sector</Text>
			</View>
		</View>
	)
};

const styles = StyleSheet.create({
	text: {
		color: '#777',
		fontSize: 12,
		fontWeight: '600'
	},
	view: {
		backgroundColor: '#eee3',
		paddingHorizontal: 12,
		borderRadius: 12
	},
	wrapper: {
		width: width - 75,
		alignItems: "center",
		marginVertical: 4
	}
})