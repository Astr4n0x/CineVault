import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { GuestCacheSyncModal } from "@/components/GuestCacheSyncModal";
import { AuthProvider } from "@/lib/auth";
import { Colors } from "@/lib/theme";

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 1000 * 60 * 5,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="light" />
        <GuestCacheSyncModal />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: Colors.background },
            headerTintColor: Colors.text,
            headerTitleStyle: { fontWeight: "700" },
            contentStyle: { backgroundColor: Colors.background },
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="auth/index" options={{ title: "Sign In / Sign Up" }} />
          <Stack.Screen name="auth/success" options={{ headerShown: false }} />
          <Stack.Screen
            name="title/[mediaType]/[id]"
            options={{
              title: "",
              headerTransparent: true,
              headerStyle: { backgroundColor: "transparent" },
            }}
          />
          <Stack.Screen name="watch/[mediaType]/[id]" options={{ title: "Now Playing" }} />
          <Stack.Screen name="popular" options={{ title: "Popular" }} />
          <Stack.Screen name="top-rated" options={{ title: "Top Rated" }} />
          <Stack.Screen name="trending" options={{ title: "Trending" }} />
          <Stack.Screen
            name="anime/[id]"
            options={{
              title: "",
              headerTransparent: true,
              headerStyle: { backgroundColor: "transparent" },
            }}
          />
          <Stack.Screen name="anime/watch/[id]" options={{ title: "Anime Player" }} />
        </Stack>
      </AuthProvider>
    </QueryClientProvider>
  );
}
