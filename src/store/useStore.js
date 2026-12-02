import * as Keychain from 'react-native-keychain';
import AsyncStorage from '@react-native-async-storage/async-storage';
import InCallManager from 'react-native-incall-manager';
import { create } from "zustand";
import { createJSONStorage, persist } from 'zustand/middleware';
import { socketEmit } from '../apis/socket';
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
		}
	)
);

export const useDomain = create(
	persist(
		(set) => ({
			currDomainId: "cccccccccccccccccccccccc",
			setCurrDomainId: (id) =>
				set((state) => {
					const nextId = id.toString();
					return state.currDomainId === nextId
						? state
						: { currDomainId: nextId };
				}),
		}),
		{
			name: "currDomainId",
			storage: createJSONStorage(() => AsyncStorage),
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
	domainImgUri: {},
	setDomainImgUri: (state) => set({ domainImgUri: state }),
	sectorImgUri: {},
	setSectorImgUri: (state) => set({ sectorImgUri: state })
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

export const useSettings = create(
	persist((set) => ({
		profileImgUri: null,
		setProfileImgUri: (state) => set({ profileImgUri: state }),

		chatTabActive: true,
		toggleChatTabActive: () =>
			set((state) => ({
				chatTabActive: !state.chatTabActive,
			})),
		feedTabActive: true,
		toggleFeedTabActive: () =>
			set((state) => ({
				feedTabActive: !state.feedTabActive,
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
		const { roomId } = get()
		console.log(roomId)
		socketEmit("ignore-call", "room1");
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

export const useCloudName = create((set) => ({
	cloudName: "rnm1i3wv",
	setCloudName: (state) => set({ cloudName: state }),
}));

export const useSelectMessages = create((set) => ({
	selectedMessages: new Map(),

	toggleSelectedMessage: (item) =>
		set((state) => {
			const next = new Map(state.selectedMessages);
			if (next.has(item._id)) {
				next.delete(item._id);
			} else {
				next.set(item._id, item);
			}
			return {
				selectedMessages: next,
			};
		}),

	clearSelectedMessages: () =>
		set({
			selectedMessages: new Map(),
		}),
}));
