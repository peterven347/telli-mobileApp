import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import Mci from "react-native-vector-icons/MaterialCommunityIcons"
import { useAudio, useSelectMessages, useUser } from '../../../../store/useStore';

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

export default function Audio({ item }) {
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


    const toggleSelectedMessage = useSelectMessages((state) => state.toggleSelectedMessage);
    const selectedMessages = useSelectMessages((state) => state.selectedMessages);
    const isSelected = selectedMessages.has(item._id);

    const userId = useUser.getState().user._id
    isMine = item.creator_id.equals(userId)

    const bubbleStyle = useMemo(() => [
        styles.bubble,
        {
            alignItems: isMine ? 'flex-end' : 'flex-start',
            backgroundColor: isSelected ? "#b4c6a766" : null

        }
    ], [isSelected]);

    //     onPress={() => { !handlePress(item.id.toString()) && onPauseSelected(item.id.toString()) }}
    // onLongPress={(e) => { handleLongPress(item, e); onPauseSelected(item.id.toString()) }}

    const handlePress = () => selectedMessages.size > 0 && toggleSelectedMessage(item);
    const handleLongPress = () => item._id && toggleSelectedMessage(item);

    return (
        <Pressable
            onPress={handlePress}
            onLongPress={handleLongPress}
            style={bubbleStyle}
        >
            <View style={{ backgroundColor: isMine ? '#DCF8C6' : '#E5E5EA' }}>
                <View style={[styles.view]}>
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
                    <View style={styles.timerView}>
                        <Text style={styles.timerText}>{formatTime(sliderValue) ?? "0:00"}</Text>
                        <Text style={styles.timerText}>{"/"}</Text>
                        <Text style={styles.timerText}>{formatTime(sliderMaxValue) ?? "0:00"}</Text>
                    </View>
                    <Text style={[styles.time, { color: item._id ? '#111' : '#999' }]}>
                        {new Date(item.createdAt || item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </View>
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    bubble: {
        width: "100%",
    },
    view: {
        flexDirection: "row",
        alignItems: "center",
        borderBottomEndRadius: 0,
        paddingTop: 10
    },
    footer: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginStart: 11,
    },
    ppIconView: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: "center"
    },
    slider: {
        width: "67%",
        height: 28,
        borderRadius: 14,
        marginEnd: 6,
        backgroundColor: '#fff4',
    },
    time: {
        fontSize: 10,
        right: 6,
    },
    timerText: {
        fontWeight: 500,
        fontSize: 9
    },
    timerView: {
        width: "50%",
        flexDirection: 'row',
        alignItems: "center",
        columnGap: 3,
    }
});