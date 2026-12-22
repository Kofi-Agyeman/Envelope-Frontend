// Background tasks have to be defined before anything else runs, including when
// the system wakes the app in the background without opening a screen.
import './services/backgroundCheck';
import 'expo-router/entry';
