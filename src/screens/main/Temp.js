import React, { useMemo, useCallback } from 'react';
import { Text, Linking, StyleSheet } from 'react-native';
import { parseText } from '../../utils/parseText';

/**
 * <ParsedText text="Hi @ada, call 0803 123 4567 or visit www.example.com" />
 *
 * Props:
 *  text             string to render
 *  style            style for the whole <Text>
 *  linkStyle        style for links and emails
 *  phoneStyle       style for phone numbers
 *  mentionStyle     style for @mentions
 *  onLinkPress(url)       override default link handling
 *  onEmailPress(email)    override default mailto handling
 *  onPhonePress(number)   override default tel handling
 *  onMentionPress(username)  called with the name WITHOUT the "@"
 *  ...rest          passed to the root <Text> (numberOfLines, selectable, etc.)
 */
export default function ParsedText({
	text = 'Hi @ada, call 0803 123 4567 or visit www.example.com',
	style,
	linkStyle,
	phoneStyle,
	mentionStyle,
	onLinkPress,
	onEmailPress,
	onPhonePress,
	onMentionPress,
	...rest
}) {
	const tokens = useMemo(() => parseText(text), [text]);

	const open = useCallback(async (url) => {
		try {
			await Linking.openURL(url);
		} catch (e) {
			console.warn('Could not open URL:', url, e);
		}
	}, []);

	const handlePress = useCallback(
		(token) => {
			switch (token.type) {
				case 'link': {
					if (onLinkPress) return onLinkPress(token.value);
					const url = /^https?:\/\//i.test(token.value)
						? token.value
						: `https://${token.value}`;
					return open(url);
				}
				case 'email':
					if (onEmailPress) return onEmailPress(token.value);
					return open(`mailto:${token.value}`);
				case 'phone': {
					const number = token.value.replace(/[^\d+]/g, '');
					if (onPhonePress) return onPhonePress(number);
					return open(`tel:${number}`);
				}
				case 'mention':
					if (onMentionPress) return onMentionPress(token.value.slice(1));
					return undefined;
				default:
					return undefined;
			}
		},
		[onLinkPress, onEmailPress, onPhonePress, onMentionPress, open]
	);

	const styleFor = (type) => {
		switch (type) {
			case 'link':
			case 'email':
				return [styles.link, linkStyle];
			case 'phone':
				return [styles.phone, phoneStyle];
			case 'mention':
				return [styles.mention, mentionStyle];
			default:
				return undefined;
		}
	};

	return (
		<Text style={style} {...rest}>
			{tokens.map((token) =>
				token.type === 'text' ? (
					token.value
				) : (
					<Text
						selectable
						key={`${token.start}-${token.type}`}
						style={styleFor(token.type)}
						onPress={() => handlePress(token)}
					>
						{token.value}
					</Text>
				)
			)}
		</Text>
	);
}

const styles = StyleSheet.create({
	link: { color: '#1a73e8', },
	phone: { color: '#1a73e8', },
	mention: { color: '#7b3fe4', fontWeight: '600' },
});