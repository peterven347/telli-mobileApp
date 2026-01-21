import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ListScreen from './temp/ListScreen';
import SharedTransitionScreen from './temp/SharedTransitionScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="List" component={ListScreen} />
        <Stack.Screen
          name="SharedTransition"
          component={SharedTransitionScreen}
          options={{
            animation: 'fade',
            presentation: 'transparentModal',
          }}
        />
      </Stack.Navigator>
  );
}