import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

export function useStoredList(key: string) {
  const [list, setList] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((value) => value && setList(JSON.parse(value)))
      .catch(() => {});
  }, [key]);

  const update = (change: (old: string[]) => string[]) =>
    setList((old) => {
      const next = change(old);
      AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
      return next;
    });

  return [list, update] as const;
}