import React, {useState} from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const longTexts = [
  {
    id: '1',
    title: 'First note',
    text:
      'This is a very long piece of text that should be collapsed to two lines by default. Tapping the button will expand it to show the rest of the content so the full paragraph is visible.',
  },
  {
    id: '2',
    title: 'Second note',
    text:
      'Another example of an expandable paragraph. It can stay compact in the list and reveal its full message when the user wants to read more without leaving the screen.',
  },
  {
    id: '3',
    title: 'Third note',
    text:
      'A third long text is included to show that each item can be toggled independently. One item can be expanded while the others remain collapsed.',
  },
  {
    id: '4',
    title: 'Fourth note',
    text:
      'This extra sample gives the list more height so the expand behavior is easier to test when the content is longer than the screen.',
  },
  {
    id: '5',
    title: 'Fifth note',
    text:
      'A final example keeps the list feeling natural while you test the toggle behavior near the bottom of the screen.',
  },
  {
    id: '6',
    title: 'Sixth note',
    text:
      'This item was added to make the list noticeably longer, so you can scroll through more content and test the expanding cards with more room to move.',
  },
  {
    id: '7',
    title: 'Seventh note',
    text:
      'Another additional card keeps the list feeling substantial and gives the screen a better vertical flow when you expand and collapse several items in a row.',
  },
  {
    id: '8',
    title: 'Eighth note',
    text:
      'The list now includes even more sample content so the scroll area is visibly longer and the interaction is easier to preview in a real device view.',
  },
  {
    id: '9',
    title: 'Ninth note',
    text:
      'This final addition makes the dataset much longer, which is useful for testing how the page responds when many cards are present at once.',
  },
  {
    id: '71',
    title: 'Seventh note',
    text:
      'Another additional card keeps the list feeling substantial and gives the screen a better vertical flow when you expand and collapse several items in a row.',
  },
  {
    id: '83',
    title: 'Eighth note',
    text:
      'The list now includes even more sample content so the scroll area is visibly longer and the interaction is easier to preview in a real device view.',
  },
  {
    id: '89',
    title: 'Ninth note',
    text:
      'This final addition makes the dataset much longer, which is useful for testing how the page responds when many cards are present at once.',
  },
  {
    id: '97',
    title: 'Ninth note',
    text:
      'This final addition makes the dataset much longer, which is useful for testing how the page responds when many cards are present at once.',
  },
  {
    id: '761',
    title: 'Seventh note',
    text:
      'Another additional card keeps the list feeling substantial and gives the screen a better vertical flow when you expand and collapse several items in a row.',
  },
  {
    id: '8h3',
    title: 'Eighth note',
    text:
      'The list now includes even more sample content so the scroll area is visibly longer and the interaction is easier to preview in a real device view.',
  },
  {
    id: '8ol9',
    title: 'Ninth note',
    text:
      'This final addition makes the dataset much longer, which is useful for testing how the page responds when many cards are present at once.',
  },
];

const Temp = () => {
  const [expandedId, setExpandedId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedId((prevId) => (prevId === id ? null : id));
  };

  const renderItem = ({item}) => {
    const isExpanded = expandedId === item.id;

    return (
      <View style={styles.card}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.body} numberOfLines={isExpanded ? undefined : 2}>
          {item.text}
        </Text>
        <TouchableOpacity onPress={() => toggleExpand(item.id)}>
          <Text style={styles.toggleText}>
            {isExpanded ? 'Show less' : 'Show more'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={longTexts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        extraData={expandedId}
        disableVirtualization={true}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
    padding: 16,
  },
  listContent: {
    paddingBottom: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: {width: 0, height: 2},
    elevation: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    color: '#1f2937',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    color: '#4b5563',
  },
  toggleText: {
    marginTop: 8,
    color: '#2563eb',
    fontWeight: '600',
  },
});

export default Temp;
