import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

export function useStoredList(key: string) {
  const [list, setList] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(key)
        .then((value) => setList(value ? JSON.parse(value) : []))
        .catch(() => {});
    }, [key])
  );

  const update = (change: (old: string[]) => string[]) =>
    setList((old) => {
      const next = change(old);
      AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
      return next;
    });

  return [list, update] as const;
}