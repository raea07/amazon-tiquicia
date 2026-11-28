import { StoryScreen } from "@yuntera/expo-kit/ui";
import { phoneStoryWords } from "@yuntera/i18n";
import { Stack, useLocalSearchParams } from "expo-router";

/**
 * The story screen of the shared components (SISTEMA.md §20.3), for people
 * and the stories run only. Nothing navigates here, and it renders nothing
 * unless EXPO_PUBLIC_YUNTERA_STORIES was 1 when the app was exported or built:
 * Expo writes the value into the bundle, so a store build made without it
 * shows an empty screen at this address.
 */
export default function SistemaInterno() {
  const params = useLocalSearchParams<{ apariencia?: string; idioma?: string }>();
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StoryScreen
        app="shop"
        switchValue={process.env.EXPO_PUBLIC_YUNTERA_STORIES}
        words={phoneStoryWords}
        params={params}
        code="000000"
      />
    </>
  );
}
