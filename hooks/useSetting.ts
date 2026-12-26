import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

export function useSetting<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(fallback);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(key)
        .then((saved) => saved !== null && setValue(JSON.parse(saved)))
        .catch(() => {});
    }, [key])
  );

  const save = (next: T) => {
    setValue(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
  };

  return [value, save] as const;
}