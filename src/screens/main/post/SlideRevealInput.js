import React, { useRef, useState } from 'react';
import { View, Animated, TouchableOpacity, TextInput as RNTextInput, StyleSheet, Text, Keyboard } from 'react-native';
import Mi from 'react-native-vector-icons/MaterialIcons';

const SlideRevealInput = ({
    inputValue,
    setInputValue,
    onChangeText = () => { },
}) => {
    const animatedValue = useRef(new Animated.Value(0)).current;
    const [isExpanded, setIsExpanded] = useState(false);
    const inputRef = useRef(null);

    const toggleExpand = () => {
        if (isExpanded) {
            Keyboard.dismiss();
            Animated.timing(animatedValue, {
                toValue: 0,
                duration: 300,
                useNativeDriver: false,
            }).start(() => {
                setIsExpanded(false);
                setInputValue('');
                onChangeText('');
            });
        } else {
            setIsExpanded(true);
            Animated.timing(animatedValue, {
                toValue: 1,
                duration: 300,
                useNativeDriver: false,
            }).start(() => {
                inputRef.current?.focus();
            });
        }
    };

    const iconPosition = animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -200],
    });

    const inputOpacity = animatedValue.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0, 0, 1],
    });

    const inputWidth = animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 200],
    });

    const closeIconOpacity = animatedValue.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0, 0, 1],
    });

    return (
        <View style={[styles.container, { borderBottomColor: isExpanded ? "#ccc" : "transparent" }]}>
            <Animated.View
                style={[
                    styles.inputWrapper,
                    {
                        width: inputWidth,
                        opacity: inputOpacity,
                    },
                ]}
            >
                <RNTextInput
                    ref={inputRef}
                    style={[styles.textInput]}
                    placeholder={"search"}
                    value={inputValue}
                    maxLength={30}
                    onChangeText={(text) => {
                        setInputValue(text);
                        onChangeText(text);
                    }}
                    placeholderTextColor="#666"
                />
            </Animated.View>

            <Animated.View
                style={[
                    {
                        transform: [{ translateX: iconPosition }],
                    },
                ]}
            >
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => { !isExpanded && toggleExpand() }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Mi
                        name={"search"}
                        size={26}
                        color={"#66b"}
                        style={{ marginTop: 2 }}
                    />
                </TouchableOpacity>
            </Animated.View>

            <Animated.View
                style={[
                    styles.closeIconWrapper,
                    {
                        opacity: closeIconOpacity,
                    },
                ]}
            >
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={toggleExpand}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Mi
                        name="close"
                        size={20}
                        color={"#66b"}
                    />
                </TouchableOpacity>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        overflow: 'hidden',
        borderBottomWidth: 1,
        // backgroundColor: "yellow",
        height: 28

    },
    inputWrapper: {
        justifyContent: 'center',
    },
    textInput: {
        flex: 1,
        // minHeight: 28,
        fontSize: 14,
        color: '#000',
        paddingLeft: 28,
        includeFontPadding: false,
        textAlignVertical: 'bottom',
        paddingBottom: 4,
    },
    closeIconWrapper: {
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default SlideRevealInput;
