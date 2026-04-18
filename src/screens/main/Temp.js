// KeyGenerator.js
import React, { useState } from 'react';
import { View, Text, Button, ScrollView, StyleSheet } from 'react-native';
import { getApp } from '@react-native-firebase/app';
import { getMessaging, getToken } from '@react-native-firebase/messaging';
import { BSON } from 'realm';


export default function KeyGenerator() {
	const [fcm, setFcm] = useState("fcm")
	const messaging = getMessaging(getApp())
	const getDB = async () => {
		const fcmToken = new BSON.ObjectId().toHexString()
		setFcm(fcmToken)
	}

	return (
		<ScrollView contentContainerStyle={styles.container}>
			<Button title="Generate token" onPress={getDB} />
			<Text>{fcm}</Text>
		</ScrollView>
	);
};

const styles = StyleSheet.create({
	container: {
		padding: 20,
	},
	title: {
		marginTop: 20,
		fontWeight: 'bold',
	},
	keyText: {
		marginTop: 10,
		fontSize: 12,
	},
});
