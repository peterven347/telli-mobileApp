const linking = {
    prefixes: ['telli://', 'https://telli.com'],
    config: {
		screens: {
			chat: 'chat',
			feed: 'feed/:id',
			game: 'game/:Id',
		},
	},
};

export default linking;



// <intent-filter android:autoVerify="true">
//   <action android:name="android.intent.action.VIEW" />

//   <category android:name="android.intent.category.DEFAULT" />
//   <category android:name="android.intent.category.BROWSABLE" />

//   <data android:scheme="rsp" />
//   <data android:scheme="https" android:host="rsp.com" />
// </intent-filter>
