import * as Keychain from 'react-native-keychain';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from "zustand";
import { createJSONStorage, persist } from 'zustand/middleware';
import { socketEmit } from '../apis/socket';
import InCallManager from 'react-native-incall-manager';
import { navigationRef } from "../../navigationRef"

const keychainStorage = {
	getItem: async (name) => {
		if (name === "accessToken") {
			const credentials = await Keychain.getGenericPassword({ service: "accessToken" });
			return credentials ? credentials.password : null;
		} else if (name === "refreshtoken") {
			const credentials = await Keychain.getGenericPassword({ service: "refreshtoken" });
			return credentials ? credentials.password : null;
		}
		return null;
	},
	setItem: async (name, value) => {
		if (name === "accessToken") {
			await Keychain.setGenericPassword("accessToken", value, { service: "accessToken" });
		} else if (name === "refreshtoken") {
			await Keychain.setGenericPassword("refreshtoken", value, { service: "refreshtoken" });
		}
	},
	removeItem: async (name) => {
		// if (name === "accessToken") {
		// 	await Keychain.resetGenericPassword();
		// } else if (name === "refreshtoken") {
		// 	await Keychain.resetGenericPassword();
		// }
		await Keychain.resetGenericPassword();
	},
};

export const useServerTime = create(
	persist(
		(set) => ({
			serverTime: "",
			setServerTime: (time) => set({ serverTime: time }),
		}),
		{
			name: "serverTime",
			storage: createJSONStorage(() => AsyncStorage),
			// partialize: (state) => ({ accessToken: state.accessToken }),
		}
	)
);

export const useDomain = create(
	persist((set) => ({
		currDomainId: "ccccccc",
		setCurrDomainId: (id) => set((state) => (state.currDomainId === id ? state : { currDomainId: id })),
	}),
		{
			name: "currDomainId",
			storage: createJSONStorage(() => AsyncStorage)
		}
	)
);

export const useLastMessageId = create(
	persist(
		(set) => ({
			lastSectorMessageId: "",
			setLastSectorMessageId: (state) => set({ lastSectorMessageId: state })
		}),
		{
			name: "lastMessageId",
			storage: createJSONStorage(() => keychainStorage)
		}
	)
);

export const useChatBoxSectorId = create((set) => ({
	chatBoxSectorId: "",
	setChatBoxSectorId: (id) => set((state) => (state.chatBoxSectorId === id ? state : { chatBoxSectorId: id })),
}));

export const useSearchedNote = create((set) => ({
	selectedNoteId: "",
	selectedNoteTrigger: 0,
	setSelectedNoteId: (id) =>
		set((state) => ({
			selectedNoteId: id,
			selectedNoteTrigger: state.selectedNoteTrigger + 1
		})),
}));

export const useDomainImg = create((set) => ({
	imageUri: {},
	setImageUri: (state) => set({ imageUri: state })
}));

export const useToken = create(
	persist((set) => ({
		accessToken: "",
		setAccessToken: (token) => set({ accessToken: token }),

		privateKey: null,
		loadKey: async () => {
			const credentials = await Keychain.getGenericPassword({
				service: "com.telli.keys",
			});
			if (credentials) {
				set({ privateKey: credentials.password });
			}
		},
	}),
		{
			name: "accessToken",
			storage: createJSONStorage(() => keychainStorage),
			partialize: (state) => ({ accessToken: state.accessToken }),
		}
	)
);

export const useAudio = create((set) => ({
	soundRef: null,
	setSound: (instance) => set({ soundRef: instance }),
	isSeeking: false,
	setIsSeeking: (val) => set({ isSeeking: val }),
	currAudioId: "",
	setCurrAudioId: (state) => set({ currAudioId: state }),
	currAudio: null,
	setCurrAudio: (state) => set({ currAudio: state }),
	loadedAudioId: "",
	setLoadedAudioId: (id) => set({ loadedAudioId: id }),
	sliders: {},
	setSliders: (audioId, sliderVal) =>
		set((state) => ({
			sliders: {
				...state.sliders,
				[audioId]: {
					...state.sliders[audioId],
					sliderVal,
				},
			},
		})),
	setSliderMax: (audioId, maxSliderVal) =>
		set((state) => ({
			sliders: {
				...state.sliders,
				[audioId]: {
					...state.sliders[audioId],
					maxSliderVal,
				},
			},
		}))
}));

export const useUser = create(
	persist((set) => ({
		user: {},
		setUser: (updater) => set((state) => ({
			user: typeof updater === 'function' ? updater(state.user) : updater
		}))
	}),
		{
			name: "user",
			storage: createJSONStorage(() => AsyncStorage)
		}
	)
);

export const useModal = create((set) => ({
	modal: false,
	setModal: (state) => set({ modal: state }),
}));

export const useSnackBar = create((set) => ({
	snackBar: { visible: false, text: "" },
	setSnackBar: (state) => set({ snackBar: state })
}));

export const useDelegateContact = create((set) => ({
	contactHash: "",
	contactList: [],
	selected: [],
	// cacheContact: [],
	setContactHash: (state) => set({ contactHash: state }),
	setContactList: (updater) =>
		set((state) => ({
			contactList: typeof updater === 'function' ? updater(state.contactList) : updater,
		})),
	setSelected: (updater) =>
		set((state) => ({
			selected: typeof updater === 'function' ? updater(state.selected) : updater,
		})),
	// setCacheContact: (state) => set({cacheContact: state})
}));

// export const usePending = create(
// 	persist((set, get) => ({
// 		pending: [],
// 		setPending: (i) => set((state) => ({
// 			pending: [...state.pending, i]
// 		})),
// 		markSent: (id) => set((state) => ({
// 			pending: state.pending.filter(i => i.id !== id)
// 		})),

// 		pendingVotes: [],
// 		setPendingVotes: (i) => set((state) => ({
// 			pendingVotes: Array.isArray(i) ? i : [...state.pendingVotes, i]
// 		}))
// 	}),
// 		{
// 			name: "pending",
// 			storage: createJSONStorage(() => AsyncStorage)
// 		}
// 	)
// );

export const usePostData = create((set) => ({
	images: [],
	setImages: (state) => set({ images: state }),
	currentIndex: "",
	setCurrentIndex: (state) => set({ currentIndex: state }),
	modalVisible: false,
	setModalVisible: (state) => set({ modalVisible: state }),
	postId: "",
	setPostId: (state) => set({ postId: state }),
}));

// export const useChatImages = create((set) => ({
// 	// images: [],
// 	// setImages: (state) => set({ images: state }),
// 	// pressedImageId: "",
// 	// setPressedImageId: (state) => set({ pressedImageId: state }),
// 	// currentIndex: "",
// 	// setCurrentIndex: (state) => set({ currentIndex: state }),
// 	modalVisible: false,
// 	setModalVisible: (state) => set({ modalVisible: state }),
// 	// sectorId: "",
// 	// setSectorId: (state) => set({ sectorId: state }),
// }));

export const useSettings = create(
	persist((set) => ({
		chatTabActive: true,
		toggleChatTabActive: () =>
			set((state) => ({
				chatTabActive: !state.chatTabActive,
			})),
		postTabActive: true,
		togglePostTabActive: () =>
			set((state) => ({
				postTabActive: !state.postTabActive,
			})),
		gameTabActive: true,
		toggleGameTabActive: () =>
			set((state) => ({
				gameTabActive: !state.gameTabActive,
			})),
		tempTabActive: true,
		toggleTempTabActive: () =>
			set((state) => ({
				tempTabActive: !state.tempTabActive,
			})),
	}),
		{
			name: "settings",
			storage: createJSONStorage(() => AsyncStorage)
		}
	)
);

export const useCallStore = create((set, get) => ({
	localStream: null,
	remoteStream: null,
	didIOffer: false,
	roomId: "",
	callArgs: {},

	setLocalStream: (stream) => set({ localStream: stream }),
	setRemoteStream: (stream) => set({ remoteStream: stream }),
	setDidIOffer: (value) => set({ didIOffer: value }),
	setRoomId: (value) => set({ roomId: value }),
	setCallArgs: (value) => set({ callArgs: value }),


	pickCall: () => {
		const { roomId } = get()
		InCallManager.stopRingtone();
		InCallManager.stop();
		socketEmit("join-call", roomId);
	},

	ignoreCall: () => {
		InCallManager.stopRingtone();
		InCallManager.stop();

		socketEmit("ignore-call");
		navigationRef.goBack();
	},

	cancelCall: () => {
		InCallManager.stopRingback();

		socketEmit("cancel-call");
		navigationRef.goBack();
	},

	hangUp: (pc) => {
		const { localStream, remoteStream, roomId } = get();

		InCallManager.stop()
		socketEmit("end-call", roomId)
		set({ didIOffer: false })
		navigationRef.goBack()
		if (pc.current) {
			// pc.current.getSenders().forEach(sender => {
			//     sender.track?.stop();
			// });
			pc.current.close();
			pc.current = null;
		}
		if (localStream) {
			localStream.getTracks().forEach(track => track.stop());
			set({ localStream: null });
		}
		if (remoteStream) {
			remoteStream.getTracks().forEach(track => track.stop());
			set({ localStream: null });
		}
	},

	switchSpeaker: () => {
		InCallManager.setSpeakerphoneOn(!true);
	},

	switchCamera: () => {
		const { localStream } = get();
		if (!localStream) return;
		try {
			const constraints = { facingMode: isFrontCam ? 'environment' : 'user' };
			localStream.getVideoTracks()[0].applyConstraints(constraints);;
			isFrontCam = !isFrontCam;
		} catch (err) {
			// Handle Error
		};
	},

	toggleAudio: () => {
		const { localStream } = get();
		if (!localStream) return;
		localStream.getAudioTracks().forEach(track => {
			track.enabled = !track.enabled;
		});
	},

	toggleVideo: async () => {
		const { localStream } = get();
		if (!localStream) return;
		localStream.getVideoTracks().forEach(track => {
			track.enabled = !track.enabled;
		});
	},

	switchToVideo: async () => {
		const { localStream } = get();
		try {
			const stream = await mediaDevices.getUserMedia({ video: true });
			set({ localStream: stream });
			const newVideoTrack = stream.getVideoTracks()[0];
			localStream.addTrack(newVideoTrack);
			pc.current.addTrack(newVideoTrack, localStream);
			const offer = await pc.current.createOffer();
			await pc.current.setLocalDescription(offer);
			socketEmit('offer', { sdp: pc.current.localDescription, arg: { video: true } });
		} catch (err) {
			console.warn("Failed to get camera:", err);
		}
	}
}));

