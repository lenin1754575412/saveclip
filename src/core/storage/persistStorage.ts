import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/** Storage común para todos los stores persistidos (zustand persist -> AsyncStorage). */
export const persistStorage = createJSONStorage(() => AsyncStorage);
