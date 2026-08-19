import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';

import LoginScreen from './screens/LoginScreen';
import NotesScreen from './screens/NotesScreen ';

export type RootStackParamList = {
  Login: undefined;
  Notes: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ title: 'Masuk / Daftar' }}
        />
        <Stack.Screen
          name="Notes"
          component={NotesScreen}
          options={{ title: 'Catatan Saya', headerBackVisible: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
