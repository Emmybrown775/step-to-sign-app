import {
  SafeAreaView,
  View,
  TouchableOpacity,
  ScrollView,
  Alert,
  Clipboard,
} from "react-native";
import { ThemedText } from "../components/ThemedText";
import { Colors } from "../constants/Colors";
import { Ionicons } from "@expo/vector-icons";
import { useAuthContext } from "../providers/AuthProvider";

import QRCode from "react-native-qrcode-svg";

export default function Receive() {
  const { user } = useAuthContext();

  const copyToClipboard = async () => {
    if (user) {
      await Clipboard.setString(user);
      Alert.alert("Copied!", "Wallet address copied to clipboard");
    }
  };

  const formatAddress = (address: string) => {
    return "0x" + address.slice(0, 6) + "..." + address.slice(-6);
  };

  return (
    <SafeAreaView
      className="flex-1  px-5"
      style={{ backgroundColor: Colors.dark.background }}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* QR Code Card */}
        <View
          className="px-6 py-8 rounded-3xl mb-6 shadow-lg items-center"
          style={{ backgroundColor: Colors.dark.card }}
        >
          <View
            className="p-6 rounded-3xl mb-6"
            style={{ backgroundColor: Colors.dark.background }}
          >
            {user ? (
              <QRCode
                value={user}
                size={200}
                backgroundColor={Colors.dark.background}
                color={Colors.dark.text}
                logo={require("../assets/images/sui-logo-white.png")}
                logoSize={40}
                logoBackgroundColor={Colors.dark.primary}
                logoMargin={4}
                logoBorderRadius={8}
              />
            ) : (
              <View
                className="justify-center items-center"
                style={{ width: 200, height: 200 }}
              >
                <Ionicons
                  name="qr-code"
                  color={Colors.dark.textSecondary}
                  size={80}
                />
                <ThemedText
                  className="mt-4 text-center"
                  style={{ color: Colors.dark.textSecondary }}
                >
                  No wallet connected
                </ThemedText>
              </View>
            )}
          </View>

          <ThemedText
            className="mb-2 text-center"
            style={{ color: Colors.dark.textSecondary }}
          >
            Your Wallet Address
          </ThemedText>

          <ThemedText
            type="defaultSemiBold"
            className="text-center mb-6"
            style={{ fontSize: 18 }}
          >
            {user ? formatAddress(user) : "Not connected"}
          </ThemedText>

          {/* Copy Button */}
          <TouchableOpacity
            className="flex-row items-center justify-center px-8 py-4 rounded-2xl w-full"
            style={{ backgroundColor: Colors.dark.primary }}
            onPress={copyToClipboard}
            disabled={!user}
          >
            <Ionicons name="copy" color={Colors.dark.background} size={20} />
            <ThemedText
              className="ml-2"
              style={{
                color: Colors.dark.background,
                fontWeight: "600",
                opacity: user ? 1 : 0.5,
              }}
            >
              Copy Address
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Info Card */}
        <View
          className="px-6 py-6 rounded-3xl mb-6 shadow-sm"
          style={{ backgroundColor: Colors.dark.card }}
        >
          <View className="flex-row items-center mb-4">
            <Ionicons
              name="information-circle"
              color={Colors.dark.primary}
              size={24}
            />
            <ThemedText type="defaultSemiBold" className="ml-3">
              How to receive SUI
            </ThemedText>
          </View>

          <View className="space-y-3">
            <View className="flex-row justify-start">
              <ThemedText
                className="mr-2"
                style={{ color: Colors.dark.textSecondary }}
              >
                1.
              </ThemedText>
              <ThemedText
                className="flex-1 justify-start "
                type="link"
                style={{ color: Colors.dark.textSecondary }}
              >
                Share your wallet address or QR code with the sender
              </ThemedText>
            </View>

            <View className="flex-row">
              <ThemedText
                className="mr-2"
                style={{ color: Colors.dark.textSecondary }}
              >
                2.
              </ThemedText>
              <ThemedText
                className="flex-1"
                style={{ color: Colors.dark.textSecondary }}
                type="link"
              >
                Wait for the transaction to be confirmed on the Sui network
              </ThemedText>
            </View>

            <View className="flex-row">
              <ThemedText
                className="mr-2"
                style={{ color: Colors.dark.textSecondary }}
              >
                3.
              </ThemedText>
              <ThemedText
                className="flex-1"
                style={{ color: Colors.dark.textSecondary }}
                type="link"
              >
                Your balance will update automatically once received
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Warning Card */}
        <View
          className="px-6 py-5 rounded-3xl mb-6 shadow-sm border"
          style={{
            backgroundColor: Colors.dark.cardSecondary,
            borderColor: "#FFA500",
            borderWidth: 1,
          }}
        >
          <View className="flex-row items-center mb-3">
            <Ionicons name="warning" color="#FFA500" size={20} />
            <ThemedText
              type="defaultSemiBold"
              className="ml-2"
              style={{ color: "#FFA500" }}
            >
              Important
            </ThemedText>
          </View>

          <ThemedText
            style={{ color: Colors.dark.textSecondary, lineHeight: 20 }}
            type="link"
          >
            Only send SUI tokens to this address. Sending other tokens may
            result in permanent loss of funds.
          </ThemedText>
        </View>

        {/* Add some bottom padding */}
        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}
