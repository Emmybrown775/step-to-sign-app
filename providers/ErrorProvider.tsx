// providers/ErrorProvider.tsx
import React, { createContext, useContext } from "react";
import ErrorModal from "../components/ErrorModal";

interface ErrorContextType {
  showError: (
    message: string,
    title?: string,
    type?: "error" | "warning" | "info",
  ) => void;
}

const ErrorContext = createContext<ErrorContextType | undefined>(undefined);

export function ErrorProvider({ children }: { children: React.ReactNode }) {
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

  return (
    <ErrorContext.Provider value={{ showError }}>
      {children}
      <ErrorModal
        visible={error.visible}
        onClose={hideError}
        title={error.title}
        message={error.message}
        type={error.type}
      />
    </ErrorContext.Provider>
  );
}

export function useGlobalError() {
  const context = useContext(ErrorContext);
  if (context === undefined) {
    throw new Error("useGlobalError must be used within an ErrorProvider");
  }
  return context;
}
