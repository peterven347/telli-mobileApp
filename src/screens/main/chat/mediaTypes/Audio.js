import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Sound, { createSound } from 'react-native-nitro-sound';
import Slider from '@react-native-community/slider';
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { useAudio } from '../../../../store/useStore';
export default function Audio({ isMine, item, handlePress, handleLongPress }) {
    const setIsSeeking = useAudio((s) => s.setIsSeeking)
    const currAudioId = useAudio((s) => s.currAudioId)
    const setCurrAudioId = useAudio((s) => s.setCurrAudioId)
    const sliderMaxValue = useAudio((s) => s.sliders[item.id]?.maxSliderVal ?? 0)
    const sliders = useAudio((s) => s.sliders)
    const setSliders = useAudio((s) => s.setSliders)
    const loadedAudioId = useAudio((s) => s.loadedAudioId)

    const storedSliderVal = useAudio((s) => s.sliders[item.id]?.sliderVal ?? 0)
    const [dragVal, setDragVal] = useState(null)
    const sliderValue = dragVal ?? storedSliderVal
    const onStartPlay = async () => {
        try {
            const audioId = item.id.toString()
            const { soundRef: sound, currAudioId: prevPlayingId, loadedAudioId } = useAudio.getState()

            if (prevPlayingId && prevPlayingId !== audioId) {
                await sound?.pausePlayer()
            }

            setCurrAudioId(audioId)

            if (loadedAudioId === audioId) {
                await sound.resumePlayer()
            } else {
                await sound.startPlayer(item.uri)
                if (storedSliderVal > 0) {
                    await sound.seekToPlayer(storedSliderVal)
                }
                useAudio.getState().setLoadedAudioId(audioId)
            }
        } catch (err) {
            console.error('Failed to start playback:', err)
        }
    }

    const onPausePlay = async () => {
        try {
            const { soundRef: sound } = useAudio.getState()
            await sound?.pausePlayer()
            setCurrAudioId("")
        } catch (error) {
            console.error('Failed to stop playback:', error)
        }
    }

    const onPauseSelected = async (id) => {
        try {
            if (id === currAudioId) {
                const { soundRef: sound } = useAudio.getState()
                await sound?.pausePlayer()
                setCurrAudioId("")
            }
        } catch (error) {
            console.error('Failed to stop playback:', error)
        }
    }

    const onValueChange = (val) => {
        setDragVal(val)
    }

    const onSlidingStart = () => {
        setIsSeeking(true)
        setDragVal(storedSliderVal)
    }

    const onSlidingComplete = async (val) => {
        try {
            const { soundRef: sound } = useAudio.getState()
            await sound.seekToPlayer(val)
            setSliders(currAudioId, val)
        } catch (err) {
            console.error(err)
        } finally {
            setIsSeeking(false)
            setDragVal(null)
        }
    }

    const formatTime = (millis) => {
        if (!millis) return null;
        const totalSeconds = Math.floor(millis / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        return hours > 0
            ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
            : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    };

    return (
        <Pressable style={
            [styles.bubble,
            { backgroundColor: isMine ? '#DCF8C6' : '#E5E5EA', borderTopLeftRadius: isMine ? 8 : 0, borderTopRightRadius: isMine ? 0 : 8 }]}
            onPress={() => { !handlePress(item.id.toString()) && onPauseSelected(item.id.toString()) }}
            onLongPress={(e) => { handleLongPress(e, item); onPauseSelected(item.id.toString()) }}
        >
            {/* <Text>prev  {loadedAudioId}</Text>
            <Text>currAudioId {currAudioId}</Text>
            <Text>item id {item.id.toString()}</Text> */}
            {/* <Text>{item.id.toString()}</Text>
            <Text>{JSON.stringify(sliders)}</Text> */}
            <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={styles.ppIconView}>
                    {
                        (item.id.toString() == currAudioId) ?
                            <Mci name="pause" size={32} color="#66b" onPress={onPausePlay} />
                            : <Mci name="play" size={40} color="#66b" onPress={onStartPlay} />
                    }
                </View>
                <Slider
                    style={styles.slider}
                    minimumValue={0}
                    maximumValue={sliderMaxValue}
                    value={sliderValue}
                    onValueChange={onValueChange}
                    onSlidingStart={onSlidingStart}
                    onSlidingComplete={onSlidingComplete}
                    minimumTrackTintColor="#66b"
                    maximumTrackTintColor="#ccc"
                    thumbTintColor="#66b"
                />
            </View>
            <View style={styles.footer}>
                <View style={{ width: "50%", flexDirection: 'row', alignItems: "center", columnGap: 3 }}>
                    <Text style={{ fontWeight: 500, fontSize: 9 }}>{formatTime(sliderValue) ?? "0:00"}</Text>
                    <Text style={{ fontWeight: 500, fontSize: 9 }}>{"/"}</Text>
                    <Text style={{ fontWeight: 500, fontSize: 9 }}>{formatTime(sliderMaxValue) ?? "0:00"}</Text>
                </View>
                <Text style={[styles.time, { color: item._id ? '#111' : '#999' }]}>
                    {new Date(item.createdAt || item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    bubble: {
        // flex: 1,
        borderRadius: 8,
        borderBottomEndRadius: 0,
        paddingTop: 10
    },
    footer: {
        backgroundColor: "",
        flexDirection: "row",
        justifyContent: "space-between",
        marginStart: 11,
        marginEnd: 11,
        position: "relative",
        bottom: 2
    },
    ppIconView: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: "center"
    },
    slider: {
        width: 242,
        height: 28,
        borderRadius: 14,
        marginEnd: 8,
        backgroundColor: '#fff4',
    },
    time: {
        position: 'absolute',
        bottom: 0,
        right: -4,
        fontSize: 10,
        // backgroundColor: "#fff3",
        // paddingHorizontal: 3,
        borderRadius: 3,
    }
});