// contexts/WebRTCContext.tsx
import React, { createContext, useContext, useState, ReactNode } from "react";

interface WebRTCStream {
  id: string;
  title: string;
  stream: MediaStream | null;
  error?: string;
}

interface WebRTCContextType {
  streams: WebRTCStream[];
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  connectToServer: () => Promise<void>;
  disconnectFromServer: () => void;
}

const WebRTCContext = createContext<WebRTCContextType | undefined>(undefined);

export const WebRTCProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [streams, setStreams] = useState<WebRTCStream[]>([
    { id: "stream1", title: "CCTV 01 / Meeting Room", stream: null },
    { id: "stream2", title: "CCTV 02 / Workspace", stream: null },
    { id: "stream3", title: "CCTV 03 / Vendor Room", stream: null },
    { id: "stream4", title: "CCTV 04 / Entry Gate", stream: null },
  ]);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [pc, setPc] = useState<RTCPeerConnection | null>(null);

  const cleanup = () => {
    if (pc) {
      pc.close();
      setPc(null);
    }
    if (ws) {
      ws.close();
      setWs(null);
    }
    setStreams((prev) => prev.map((s) => ({ ...s, stream: null })));
    setIsConnected(false);
    setIsConnecting(false);
  };

  const connectToServer = async () => {
    if (isConnecting || isConnected) return;

    setIsConnecting(true);
    setError(null);

    try {
      const websocket = new WebSocket("ws://127.0.0.1:8000/ws/signaling");
      setWs(websocket);

      websocket.onopen = () => {
        websocket.send(
          JSON.stringify({
            type: "auth",
            username: "admin",
            password: "admin",
          }),
        );
      };

      websocket.onmessage = async (event) => {
        const data = JSON.parse(event.data);

        if (data.type === "auth_ok") {
          const config = {
            iceServers: [
              {
                urls: [
                  "stun:stun.l.google.com:19302",
                  "stun:stun1.l.google.com:19302",
                  "stun:stun2.l.google.com:19302",
                ],
              },
              {
                urls: "turn:relay1.expressturn.com:3478",
                username: "efTv5K5Sp3b4b2JY6",
                credential: "r1B8D6M2a8K4b7R5",
              },
            ],
            iceTransportPolicy: "all" as RTCIceTransportPolicy,
          };

          const peerConnection = new RTCPeerConnection(config);
          setPc(peerConnection);

          // Create empty streams for each video
          const newStreams = streams.map((s) => ({
            ...s,
            stream: new MediaStream(),
          }));
          setStreams(newStreams);

          // Add transceivers for each stream
          const transceivers = [];
          for (let i = 0; i < streams.length; i++) {
            const transceiver = peerConnection.addTransceiver("video", {
              direction: "recvonly",
            });
            (transceiver as any).index = i;
            transceivers.push(transceiver);
          }

          peerConnection.ontrack = (event) => {
            const index = (event.transceiver as any).index;
            if (index !== undefined && newStreams[index]) {
              setStreams((prev) => {
                const updated = [...prev];
                if (event.streams[0] && updated[index]) {
                  updated[index] = {
                    ...updated[index],
                    stream: event.streams[0],
                  };
                } else if (event.track) {
                  const newStream = new MediaStream([event.track]);
                  updated[index] = {
                    ...updated[index],
                    stream: newStream,
                  };
                }
                return updated;
              });
            }
          };

          peerConnection.oniceconnectionstatechange = () => {
            console.log("ICE:", peerConnection.iceConnectionState);
          };

          peerConnection.onconnectionstatechange = () => {
            console.log("CONN:", peerConnection.connectionState);
            if (peerConnection.connectionState === "connected") {
              setIsConnected(true);
              setIsConnecting(false);
            } else if (
              peerConnection.connectionState === "disconnected" ||
              peerConnection.connectionState === "failed" ||
              peerConnection.connectionState === "closed"
            ) {
              cleanup();
            }
          };

          peerConnection.onsignalingstatechange = () => {
            console.log("SIG:", peerConnection.signalingState);
          };

          peerConnection.onicecandidate = (event) => {
            if (event.candidate && websocket.readyState === WebSocket.OPEN) {
              websocket.send(
                JSON.stringify({
                  type: "ice_candidate",
                  candidate: event.candidate.candidate,
                  sdpMid: event.candidate.sdpMid,
                  sdpMLineIndex: event.candidate.sdpMLineIndex,
                }),
              );
            }
          };

          const offer = await peerConnection.createOffer();
          await peerConnection.setLocalDescription(offer);

          websocket.send(
            JSON.stringify({
              type: "offer",
              sdp: offer.sdp,
              sdp_type: offer.type,
            }),
          );
        } else if (data.type === "answer" && pc) {
          await pc.setRemoteDescription({ type: "answer", sdp: data.sdp });
        } else if (data.type === "ice_candidate" && pc) {
          await pc.addIceCandidate({
            candidate: data.candidate,
            sdpMid: data.sdpMid,
            sdpMLineIndex: data.sdpMLineIndex,
          });
        }
      };

      websocket.onerror = (error) => {
        console.error("WebSocket error:", error);
        setError("Connection error occurred");
        cleanup();
      };

      websocket.onclose = () => {
        console.log("WebSocket closed");
        cleanup();
      };
    } catch (err) {
      console.error("Connection failed:", err);
      setError("Failed to connect to server");
      setIsConnecting(false);
      cleanup();
    }
  };

  const disconnectFromServer = () => {
    cleanup();
  };

  return (
    <WebRTCContext.Provider
      value={{
        streams,
        isConnected,
        isConnecting,
        error,
        connectToServer,
        disconnectFromServer,
      }}
    >
      {children}
    </WebRTCContext.Provider>
  );
};

export const useWebRTC = () => {
  const context = useContext(WebRTCContext);
  if (context === undefined) {
    throw new Error("useWebRTC must be used within a WebRTCProvider");
  }
  return context;
};
