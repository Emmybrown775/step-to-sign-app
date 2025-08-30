import { SplashScreen, Stack } from "expo-router";
import "../global.css";
import { useFonts } from "expo-font";
import {
  Livvic_100Thin,
  Livvic_200ExtraLight,
  Livvic_300Light,
  Livvic_400Regular,
  Livvic_500Medium,
  Livvic_600SemiBold,
  Livvic_700Bold,
} from "@expo-google-fonts/livvic";
import { useEffect } from "react";
import { BLEProvider } from "../providers/BLEContext";
import { Colors } from "../constants/Colors";
import { AuthProvider } from "../providers/AuthProvider";
import { ErrorProvider } from "../providers/ErrorProvider";

export default function RootLayout() {
  const [loaded] = useFonts({
    Livvic_100Thin,
    Livvic_200ExtraLight,
    Livvic_300Light,
    Livvic_400Regular,
    Livvic_500Medium,
    Livvic_600SemiBold,
    Livvic_700Bold,
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  });

  if (!loaded) {
    return null;
  }

  return (
    <ErrorProvider>
      <BLEProvider>
        <AuthProvider>
          <Stack>
            <Stack.Screen
              name="index"
              options={{ title: "Home", headerShown: false }}
            />
            <Stack.Screen
              name="(tabs)"
              options={{ title: "Tabs", headerShown: false }}
            />
            <Stack.Screen
              name="send"
              options={{
                title: "Send",
                headerShown: true,
                headerStyle: {
                  backgroundColor: Colors.dark.background,
                },
                headerShadowVisible: false,
                headerTitleStyle: {
                  fontFamily: "Livvic_500Medium",
                  color: Colors.dark.text,
                },
                headerTitleAlign: "center",
                headerTintColor: Colors.dark.text,
              }}
            />

            <Stack.Screen
              name="recieve"
              options={{
                title: "Recieve",
                headerShown: true,
                headerStyle: {
                  backgroundColor: Colors.dark.background,
                },
                headerShadowVisible: false,
                headerTitleStyle: {
                  fontFamily: "Livvic_500Medium",
                  color: Colors.dark.text,
                },
                headerTitleAlign: "center",
                headerTintColor: Colors.dark.text,
              }}
            />
            <Stack.Screen
              name="success"
              options={{
                title: "Success",
                headerShown: false,
              }}
            />

            <Stack.Screen
              name="change_password"
              options={{
                title: "Change Password",
                headerShown: true,
                headerStyle: {
                  backgroundColor: Colors.dark.background,
                },
                headerShadowVisible: false,
                headerTitleStyle: {
                  fontFamily: "Livvic_500Medium",
                  color: Colors.dark.text,
                },
                headerTitleAlign: "center",
                headerTintColor: Colors.dark.text,
              }}
            />

            <Stack.Screen
              name="forgot_password"
              options={{
                title: "Forgot Password",
                headerShown: true,
                headerStyle: {
                  backgroundColor: Colors.dark.background,
                },
                headerShadowVisible: false,
                headerTitleStyle: {
                  fontFamily: "Livvic_500Medium",
                  color: Colors.dark.text,
                },
                headerTitleAlign: "center",
                headerTintColor: Colors.dark.text,
              }}
            />

            <Stack.Screen
              name="reset_password"
              options={{
                title: "Reset Password",
                headerShown: true,
                headerStyle: {
                  backgroundColor: Colors.dark.background,
                },
                headerShadowVisible: false,
                headerTitleStyle: {
                  fontFamily: "Livvic_500Medium",
                  color: Colors.dark.text,
                },
                headerTitleAlign: "center",
                headerTintColor: Colors.dark.text,
              }}
            />

            <Stack.Screen
              name="set_password"
              options={{
                title: "Set Password",
                headerShown: true,
                headerStyle: {
                  backgroundColor: Colors.dark.background,
                },
                headerShadowVisible: false,
                headerTitleStyle: {
                  fontFamily: "Livvic_500Medium",
                  color: Colors.dark.text,
                },
                headerTitleAlign: "center",
                headerTintColor: Colors.dark.text,
              }}
            />
          </Stack>
        </AuthProvider>
      </BLEProvider>
    </ErrorProvider>
  );
}
