import { useFonts } from "expo-font";
import { Stack, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { Platform } from "react-native";
import { useNotificationTap } from "../hooks/useNotificationTap";
import { ThemeProvider, useTheme } from "../hooks/useTheme";
import { getToken } from "../utils/tokenStorage";
import { rememberPendingRoute } from "../utils/pendingRoute";

// Screens that can be seen without signing in.
const PUBLIC_PATHS = ["/", "/login", "/register", "/role-select", "/forgot-password", "/terms"];

export default function RootLayout() {
  const router = useRouter();
  const pathname = usePathname();

  const [fontsReady, fontsFailed] = useFonts({
    "Familjen-Medium": require("../assets/fonts/FamiljenGrotesk-Medium.ttf"),
    "Familjen-Bold": require("../assets/fonts/FamiljenGrotesk-Bold.ttf"),
    "DMMono-Medium": require("../assets/fonts/DMMono-Medium.ttf"),
  });

  // Tapping a push notification opens the booking or conversation it is about.
  useNotificationTap();

  // When the session has ended and can't be renewed, send the user to log in
  // instead of leaving them on a screen that silently fails to load.
  useEffect(() => {
    if (PUBLIC_PATHS.includes(pathname)) return;

    let cancelled = false;
    getToken().then((token) => {
      if (!token && !cancelled) {
        rememberPendingRoute(pathname);
        router.replace("/login");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  // A phone reads these from the app itself in an instant. The web shows its own letters meanwhile.
  if (!fontsReady && !fontsFailed && Platform.OS !== "web") return null;

  return (
    <ThemeProvider>
      <ThemedStack />
    </ThemeProvider>
  );
}

// The screens, the status bar and the window behind them all follow light/dark mode.
function ThemedStack() {
  const { colors, scheme } = useTheme();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);

  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </>
  );
}
