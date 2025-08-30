import React from "react";
import {
  Modal,
  View,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
} from "react-native";
import { ThemedText } from "./ThemedText";
import { Colors } from "../constants/Colors";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";

interface ErrorModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  buttonText?: string;
  type?: "error" | "warning" | "info";
}

export default function ErrorModal({
  visible,
  onClose,
  title,
  message,
  buttonText = "OK",
  type = "error",
}: ErrorModalProps) {
  const scaleValue = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.spring(scaleValue, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }).start();
    } else {
      Animated.timing(scaleValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, scaleValue]);

  const getIconAndColor = () => {
    switch (type) {
      case "warning":
        return {
          icon: "warning" as const,
          color: "#FFA500",
          backgroundColor: "rgba(255, 165, 0, 0.1)",
        };
      case "info":
        return {
          icon: "information-circle" as const,
          color: Colors.dark.primary,
          backgroundColor: `rgba(${hexToRgb(Colors.dark.primary)}, 0.1)`,
        };
      default:
        return {
          icon: "close-circle" as const,
          color: "#FF4444",
          backgroundColor: "rgba(255, 68, 68, 0.1)",
        };
    }
  };

  const { icon, color, backgroundColor } = getIconAndColor();

  const defaultTitle = () => {
    switch (type) {
      case "warning":
        return "Warning";
      case "info":
        return "Information";
      default:
        return "Error";
    }
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 justify-center items-center px-5">
          <BlurView intensity={20} tint="dark" className="absolute inset-0" />

          <TouchableWithoutFeedback>
            <Animated.View
              className="w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden"
              style={{
                backgroundColor: Colors.dark.card,
                transform: [{ scale: scaleValue }],
              }}
            >
              {/* Header with Icon */}
              <View
                className="px-6 py-6 items-center"
                style={{ backgroundColor }}
              >
                <View
                  className="p-4 rounded-full mb-4"
                  style={{ backgroundColor: color + "20" }}
                >
                  <Ionicons name={icon} size={32} color={color} />
                </View>

                <ThemedText
                  type="subtitle"
                  className="text-center"
                  style={{ color }}
                >
                  {title || defaultTitle()}
                </ThemedText>
              </View>

              {/* Content */}
              <View className="px-6 py-6">
                <ThemedText
                  className="text-center mb-6 leading-6"
                  style={{
                    color: Colors.dark.textSecondary,
                    lineHeight: 24,
                  }}
                >
                  {message}
                </ThemedText>

                {/* Action Button */}
                <TouchableOpacity
                  className="py-4 rounded-2xl items-center"
                  style={{ backgroundColor: Colors.dark.primary }}
                  onPress={onClose}
                >
                  <ThemedText
                    type="defaultSemiBold"
                    style={{
                      color: Colors.dark.background,
                      fontSize: 16,
                    }}
                  >
                    {buttonText}
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

// Helper function to convert hex to rgb
function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (result) {
    const r = parseInt(result[1], 16);
    const g = parseInt(result[2], 16);
    const b = parseInt(result[3], 16);
    return `${r}, ${g}, ${b}`;
  }
  return "0, 0, 0";
}

// Hook for easy error handling
export function useErrorModal() {
  const [error, setError] = React.useState<{
    visible: boolean;
    title?: string;
    message: string;
    type?: "error" | "warning" | "info";
  }>({
    visible: false,
    message: "",
  });

  const showError = (
    message: string,
    title?: string,
    type: "error" | "warning" | "info" = "error",
  ) => {
    setError({
      visible: true,
      message,
      title,
      type,
    });
  };

  const hideError = () => {
    setError((prev) => ({ ...prev, visible: false }));
  };

  const ErrorModalComponent = () => (
    <ErrorModal
      visible={error.visible}
      onClose={hideError}
      title={error.title}
      message={error.message}
      type={error.type}
    />
  );

  return {
    showError,
    hideError,
    ErrorModalComponent,
  };
}
