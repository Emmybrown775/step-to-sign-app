import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BleError,
  BleManager,
  Characteristic,
  Device,
} from "react-native-ble-plx";
import { Alert, PermissionsAndroid } from "react-native";
import * as ExpoDevice from "expo-device";
import { BluetoothStateManager } from "react-native-bluetooth-state-manager";
import { router } from "expo-router";
import { Buffer } from "buffer";
import { getFullnodeUrl, SuiClient } from "@mysten/sui/client";
import { fromHex, MIST_PER_SUI } from "@mysten/sui/utils";
import { blake2b } from "blakejs";
import { useErrorModal } from "../components/ErrorModal";
import { useGlobalError } from "../providers/ErrorProvider";

const NUS_SERVICE_UUID = "12345678-1234-5678-1234-123456789abc";
const NUS_RX_CHARACTERISTIC_UUID = "87654321-4321-1234-4321-cba987654321"; // Write
const NUS_TX_CHARACTERISTIC_UUID = "11111111-2222-2222-4444-555555555555"; // Notify

// BLE chunk size (MTU - 3 bytes for ATT header)
const BLE_CHUNK_SIZE = 20;

export enum STATE {
  IDLE,
  AWAITING_SIG,
  BROADCASTING_TX,
}

export function useBLE() {
  const bleManager = useMemo(() => new BleManager(), []);
  const [allDevices, setAllDevices] = useState<Device[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<Device | null>(null);
  const [publicKey, setPublickKey] = useState<string | null>(null);
  const [passwordPresent, setPasswordPresent] = useState<boolean>(false);

  const [systemState, setSystemState] = useState<STATE>(STATE.IDLE);
  const client = new SuiClient({ url: getFullnodeUrl("testnet") });
  const connectedDeviceRef = useRef<Device | null>(null);
  const onTrainAckCallBack = useRef(null);
  const onConfirmSetPasswordAckCallback = useRef(null);
  const [recievedSequence, setRecievedSequence] = useState<string | null>(null);
  const [recievedState, setRecievedState] = useState<string | null>(null);
  const { showError } = useGlobalError();

  // State to store BLE message chunks
  const [bleBuffer, setBleBuffer] = useState("");
  useEffect(() => {
    connectedDeviceRef.current = connectedDevice;
  }, [connectedDevice]);

  const requestAndroidPermission = async () => {
    const permissions = [
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    ];
    const results = await PermissionsAndroid.requestMultiple(permissions);
    return Object.values(results).every(
      (result) => result === PermissionsAndroid.RESULTS.GRANTED,
    );
  };

  const requestPermissions = async () => {
    if ((ExpoDevice.platformApiLevel ?? -1) < 31) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } else {
      return await requestAndroidPermission();
    }
  };

  const scanForPheripherals = () => {
    console.log("Starting BLE scan...");
    bleManager.stopDeviceScan();
    bleManager.startDeviceScan(null, null, (error, device) => {
      if (error) {
        console.error(error);
        return;
      }

      if (device.name && device.name.includes("STS")) {
        setAllDevices((prevState) => {
          return prevState.some((d) => d.id === device.id)
            ? prevState
            : [...prevState, device];
        });
      }
    });
  };

  const enableBluetooth = () => {
    BluetoothStateManager.requestToEnable()
      .then(() => {
        scanForPheripherals();
      })
      .catch(() => {
        console.log("User Aborted");
      });
  };

  const promptToEnable = () => {
    Alert.alert("Bluetooth Required", "Please Enable Bluetooth to continue", [
      { text: "Turn On", onPress: enableBluetooth },
      { text: "Exit App", onPress: () => {} },
    ]);
  };

  const checkBluetoothState = () => {
    bleManager.onStateChange((state) => {
      if (state === "PoweredOn") {
        scanForPheripherals();
      } else {
        promptToEnable();
      }
    }, true);
  };

  // Helper to detect if the buffer has a complete message framed with < >
  const isMessageComplete = (data: string) =>
    data.includes("<") &&
    data.includes(">") &&
    data.indexOf("<") < data.indexOf(">");

  const connectToDevice = async (device: Device) => {
    try {
      const deviceConnection = await bleManager.connectToDevice(device.id);
      setConnectedDevice(deviceConnection);
      deviceConnection.onDisconnected(disconnectFromDevice);
      await deviceConnection.discoverAllServicesAndCharacteristics();
      bleManager.stopDeviceScan();

      // Monitor regular TX characteristic for commands/responses
      deviceConnection.monitorCharacteristicForService(
        NUS_SERVICE_UUID,
        NUS_TX_CHARACTERISTIC_UUID,
        textMessageCallback,
      );

      // Send default message on connect
      const message = "get_address";
      const base64Message = Buffer.from(message).toString("base64");

      await deviceConnection.writeCharacteristicWithoutResponseForService(
        NUS_SERVICE_UUID,
        NUS_RX_CHARACTERISTIC_UUID,
        base64Message,
      );
    } catch (error) {
      console.error(error);
    }
  };

  // Callback for text messages (commands, responses)
  const textMessageCallback = (
    error: BleError,
    characteristics: Characteristic,
  ) => {
    if (error) {
      console.error("Text notification error", error);
      return;
    }
    const base64Value = characteristics.value;
    if (base64Value) {
      const chunk = Buffer.from(base64Value, "base64").toString("utf-8");
      console.log("🔹 BLE Text Chunk Received:", chunk);

      setBleBuffer((prevBuffer) => {
        const updatedBuffer = prevBuffer + chunk;

        // If message is complete (framed with < >)
        if (isMessageComplete(updatedBuffer)) {
          const fullMessage = updatedBuffer.substring(
            updatedBuffer.indexOf("<") + 1,
            updatedBuffer.indexOf(">"),
          );

          console.log("✅ Full BLE Message:", fullMessage);

          // Route message by type
          if (fullMessage.startsWith("SUI:")) {
            const address = fullMessage.replace("SUI:", "");

            const key = Buffer.from(address, "hex");

            if (key.length !== 32) {
              throw new Error("Invalid public key length. Expected 32 bytes.");
            }

            const schemeFlag = Buffer.from([0x00]); // Ed25519
            const toHash = Buffer.concat([schemeFlag, key]);

            const hash = blake2b(toHash, null, 32);
            console.log(
              "✅ Sui Address:",
              "0x" + Buffer.from(hash).toString("hex"),
            );
            setPublickKey("0x" + Buffer.from(hash).toString("hex"));
          } else if (fullMessage.startsWith("SIG:")) {
            const signature = fullMessage.replace("SIG:", "").split("msg");
            if (signature[0] === "error") {
              setSystemState(STATE.IDLE);
              showError("Transaction Signing Failed", "Wrong Password");
            } else {
              setSystemState(STATE.BROADCASTING_TX);
              broadcastTX(signature[0], signature[1]);
            }

            console.log("✍️ Signature received:", signature);
          } else if (
            fullMessage === "TRAIN_ACK" &&
            onTrainAckCallBack.current
          ) {
            onTrainAckCallBack.current();
          } else if (fullMessage.startsWith("PASSWORD")) {
            const strings = fullMessage.split("+");
            const state = strings[1];

            if (state === "1") {
              setPasswordPresent(true);
            } else {
              setPasswordPresent(false);
            }
          } else if (fullMessage.startsWith("SET_PASSWORD_ACK")) {
            const strings = fullMessage.split("+");
            const state = strings[1];

            if (state === "1") {
              onConfirmSetPasswordAckCallback.current(true);
            } else {
              onConfirmSetPasswordAckCallback.current(false);
            }
          } else if (fullMessage.startsWith("morse")) {
            const strings = fullMessage.split("+");

            // if (
            //   strings[1] === "set_password_denied" ||
            //   strings[1] === "set_password_confirmed"
            // ) {
            //   setRecievedSequence(null);
            //   setRecievedState(null);
            // }
            setRecievedSequence(strings[2]);
            setRecievedState(strings[1]);
          }
          return ""; // Clear buffer
        }

        return updatedBuffer;
      });
    }
  };

  const clearSequence = () => {
    setRecievedSequence(null);
    setRecievedState(null);
  };

  const waitForTrainAck = (callback) => {
    onTrainAckCallBack.current = callback;
  };

  const waitForConfirmSetPasswordAck = (callback) => {
    onConfirmSetPasswordAckCallback.current = (active: boolean) =>
      callback(active);
  };

  const sendMessage = useCallback(async (message: string) => {
    const device = connectedDeviceRef.current;

    if (!device) {
      console.error("❌ No device connected");
      throw new Error("No device connected");
    }

    console.log("📤 Sending message:", message, "to device:", device.id);

    try {
      if (message.length <= BLE_CHUNK_SIZE) {
        const base64Message = Buffer.from(message).toString("base64");
        await device.writeCharacteristicWithoutResponseForService(
          NUS_SERVICE_UUID,
          NUS_RX_CHARACTERISTIC_UUID,
          base64Message,
        );
        console.log("📤 Sent:", message);
        return;
      }

      // For long messages, send in chunks
      console.log("📤 Sending long message in chunks:", message);
      for (let i = 0; i < message.length; i += BLE_CHUNK_SIZE) {
        const chunk = message.substring(i, i + BLE_CHUNK_SIZE);
        const base64Chunk = Buffer.from(chunk).toString("base64");

        await device.writeCharacteristicWithoutResponseForService(
          NUS_SERVICE_UUID,
          NUS_RX_CHARACTERISTIC_UUID,
          base64Chunk,
        );

        console.log("📤 Sent chunk:", chunk);
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    } catch (error) {
      console.error("❌ Send Error:", error);
      throw error;
    }
  }, []);

  // Updated sendMessage function to handle chunking

  const disconnectFromDevice = () => {
    try {
      setConnectedDevice(null);
      setBleBuffer("");
      setPublickKey(null);
      setAllDevices([]);
      router.push("/");
    } catch (error) {
      console.error(error);
    }
  };

  async function broadcastTX(sig: string, msg: string): Promise<boolean> {
    const cSignature = suiSignatureHexToBase64(sig);
    try {
      const result = await client.executeTransactionBlock({
        transactionBlock: fromHex(msg),
        signature: cSignature,
        options: {
          showEffects: true,
          showEvents: true,
          showBalanceChanges: true,
          showInput: true,
          showObjectChanges: true,
        },
      });

      let amount =
        Number(BigInt(result.balanceChanges[0].amount)) / Number(MIST_PER_SUI);
      let recipient = null;
      const txHash = result.digest;

      // Alternative: Get from object changes
      if (!amount && result.objectChanges) {
        for (const change of result.objectChanges) {
          if (change.type === "created") {
            recipient = change.sender;
            break;
          }
        }
      }

      router.replace(
        `/success?amount=${amount}&recipient=${recipient}&txHash=${txHash}`,
      );
    } catch (error) {
      console.error(error);
      return false;
    } finally {
      changeState(STATE.IDLE);
    }

    return true;
  }

  function suiSignatureHexToBase64(hex: string): string {
    if (hex.startsWith("0x")) hex = hex.slice(2);
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
    }
    return Buffer.from(bytes).toString("base64");
  }

  const changeState = async (state: STATE) => {
    setSystemState(state);
  };

  return {
    scanForPheripherals,
    requestPermissions,
    connectToDevice,
    allDevices,
    connectedDevice,
    disconnectFromDevice,
    checkBluetoothState,
    sendMessage,
    publicKey,
    passwordPresent,
    client,
    systemState,
    changeState,

    // IMU-related exports

    // Training-specific exports
    waitForTrainAck,
    waitForConfirmSetPasswordAck,
    recievedSequence,
    recievedState,
    clearSequence,
  };
}
