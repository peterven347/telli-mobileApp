import React, { useEffect } from 'react';
import { Animated, Pressable, StyleSheet, Text, TouchableOpacity, useAnimatedValue } from 'react-native';
import Oct from "react-native-vector-icons/Octicons"

const Dropdown = ({ dropVisible, setDropVisible, dropDownOption, setDropDownOption }) => {
    const dropdownAnim = useAnimatedValue(0)
    const options = ["all", "unread", "sort A-Z",]

    useEffect(() => {
        if (dropVisible) {
            Animated.timing(dropdownAnim, {
                toValue: 1,
                duration: 220,
                useNativeDriver: false
            }).start()
        } else {
            Animated.timing(dropdownAnim, {
                toValue: 0,
                duration: 220,
                useNativeDriver: false
            }).start();
        }
    }, [dropVisible])

    return (
        <Pressable hitSlop={3} onPress={() => setDropVisible(true)}>
            <Oct name="triangle-down" size={24} color="#444" width={24} style={{ textAlign: "center" }} />
            {dropVisible &&
                <Animated.View style={[styles.dropdown]}>
                    {
                        options.map((i) =>
                            <TouchableOpacity key={i} onPress={() => { setDropDownOption(i); setDropVisible(false) }} style={{}}>
                                <Text numberOfLines={1} style={[styles.i, {backgroundColor: dropDownOption === i ? "#999" : "#444"}]}>
                                    {i}
                                </Text>
                            </TouchableOpacity>
                        )}
                </Animated.View>
            }
        </Pressable>
    );
};

const styles = StyleSheet.create({
    dropdown: {
        position: 'absolute',
        top: "10%",
        end: -5,
        borderRadius: 2,
        backgroundColor: "#444",
        width: 76,
        zIndex: 1
    },
    i: {
        padding: 10,
        color: "#eee",
        fontWeight: 500,
        // textAlign: "center"
    }
});

export default Dropdown;
