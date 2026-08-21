import { useState, useCallback, useRef } from "react";

interface StreamInfo {
  id: string;
  title: string;
  stream: MediaStream | null;
  videoElement: HTMLVideoElement | null;
}

interface WebRTCState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  streams: StreamInfo[];
  fps: number[];
}

const INITIAL_STREAMS: StreamInfo[] = [
  { id: "stream-1", title: "CCTV 01 / Meeting Room", stream: null, videoElement: null },
  { id: "stream-2", title: "CCTV 02 / Workspace", stream: null, videoElement: null },
  { id: "stream-3", title: "CCTV 03 / Vendor Room", stream: null, videoElement: null },
  { id: "stream-4", title: "CCTV 04 / Entry Gate", stream: null, videoElement: null },
];

export const useWebRTC = () => {
  const [state, setState] = useState<WebRTCState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    streams: INITIAL_STREAMS,
    fps: [0, 0, 0, 0],
  });
  
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteDescriptionSetRef = useRef(false);
  
  const actualStreamsRef = useRef<MediaStream[]>(
    Array.from({ length: 4 }, () => new MediaStream())
  );
  
  const videoElementsRef = useRef<(HTMLVideoElement | null)[]>([]);
  const connectingRef = useRef(false);
  const cleanedUpRef = useRef(false);
  
  // Refs برای FPS monitoring
  const statsIntervalRef = useRef<number>();
  const lastFpsRef = useRef<number[]>([0, 0, 0, 0]);

  const syncStreamToState = useCallback((index: number) => {
    setState(prev => {
      const newStreams = [...prev.streams];
      newStreams[index] = {
        ...newStreams[index],
        stream: actualStreamsRef.current[index],
      };
      return { ...prev, streams: newStreams };
    });
  }, []);

  // FPS Monitor با WebRTC Stats API و لاگ در کنسول
  const startFPSMonitor = useCallback(() => {
    if (!pcRef.current) return;
    
    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
    }
    
    statsIntervalRef.current = window.setInterval(async () => {
      if (!pcRef.current || pcRef.current.connectionState !== 'connected') return;
      
      try {
        const stats = await pcRef.current.getStats();
        const newFps = [0, 0, 0, 0];
        let streamIndex = 0;
        
        stats.forEach((report) => {
          if (report.type === 'inbound-rtp' && report.kind === 'video') {
            const fps = Math.round(report.framesPerSecond || 0);
            if (streamIndex < 4) {
              newFps[streamIndex] = fps;
              
              // لاگ فقط زمانی که FPS تغییر محسوس داشته باشد
              if (Math.abs(fps - lastFpsRef.current[streamIndex]) >= 2) {
                console.log(`🎬 Stream ${streamIndex} FPS: ${fps} ${fps >= 25 ? '✅' : fps >= 15 ? '⚠️' : '❌'}`);
              }
              
              streamIndex++;
            }
          }
        });
        
        lastFpsRef.current = newFps;
        
        // به‌روزرسانی state
        setState(prev => ({
          ...prev,
          fps: newFps
        }));
        
      } catch (err) {
        console.error("Error getting stats:", err);
      }
    }, 1000);
  }, []);

  const stopFPSMonitor = useCallback(() => {
    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
    }
    lastFpsRef.current = [0, 0, 0, 0];
  }, []);

  const registerVideoElement = useCallback(
    (index: number, element: HTMLVideoElement | null) => {
      // 🔴 UNMOUNT
      if (!element) {
        console.log("🧹 video unmounted", index);
        videoElementsRef.current[index] = null;
        return;
      }

      // 🟢 MOUNT
      console.log("🎬 registerVideoElement", index);
      videoElementsRef.current[index] = element;

      const stream = actualStreamsRef.current[index];
      
      // مهم: ابتدا srcObject را خالی کن سپس دوباره تنظیم کن
      if (element.srcObject !== stream) {
        element.srcObject = null;
        element.srcObject = stream;
      }
      
      element.autoplay = true;
      element.playsInline = true;
      element.muted = true;
      
      // تلاش برای پخش با مدیریت خطا
      const playPromise = element.play();
      if (playPromise !== undefined) {
        playPromise.catch(e => {
          console.warn(`Video ${index} play failed:`, e.message);
          // تلاش مجدد بعد از 100ms
          setTimeout(() => {
            if (videoElementsRef.current[index] && actualStreamsRef.current[index].getTracks().length > 0) {
              videoElementsRef.current[index]?.play().catch(e2 => 
                console.warn(`Video ${index} retry failed:`, e2.message)
              );
            }
          }, 100);
        });
      }
      
      syncStreamToState(index);
    },
    [syncStreamToState]
  );

  const cleanup = useCallback(() => {
    if (cleanedUpRef.current) return;

    console.log("🔄 Cleanup started");
    stopFPSMonitor();
    connectingRef.current = false;
    cleanedUpRef.current = true;
    
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      
      if (wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }

    if (pcRef.current) {
      pcRef.current.ontrack = null;
      pcRef.current.onicecandidate = null;
      pcRef.current.oniceconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }

    actualStreamsRef.current.forEach(stream => {
      stream.getTracks().forEach(track => {
        track.stop();
      });
    });

    pendingCandidatesRef.current = [];
    remoteDescriptionSetRef.current = false;

    videoElementsRef.current.forEach(el => {
      if (el) {
        el.srcObject = null;
      }
    });

    setState(prev => ({
      ...prev,
      isConnected: false,
      isConnecting: false,
      error: null,
      fps: [0, 0, 0, 0],
    }));
  }, [stopFPSMonitor]);

  const connect = useCallback(async () => {
    if (connectingRef.current || state.isConnected) return;
    connectingRef.current = true;
    cleanedUpRef.current = false;

    setState(prev => ({ ...prev, isConnecting: true, error: null }));

    try {
      const ws = new WebSocket("ws://127.0.0.1:8000/ws/signaling");
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ 
          type: "auth", 
          username: "admin", 
          password: "admin" 
        }));
      };

      ws.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log("📨 WS Message:", data.type);

          if (data.type === "auth_ok") {
            const pc = new RTCPeerConnection({
              iceServers: [
                { urls: "stun:stun.l.google.com:19302" },
                {
                  urls: "turn:relay1.expressturn.com:3478",
                  username: "efTv5K5Sp3b4b2JY6",
                  credential: "r1B8D6M2a8K4b7R5",
                },
              ],
            });

            pcRef.current = pc;

            pc.oniceconnectionstatechange = () => {
              console.log("🧊 ICE:", pc.iceConnectionState);
              if (pc.iceConnectionState === "connected" || 
                  pc.iceConnectionState === "completed") {
                connectingRef.current = false;
                setState(prev => ({
                  ...prev,
                  isConnected: true,
                  isConnecting: false,
                }));
                startFPSMonitor();
                console.log("✅ WebRTC Connected - FPS Monitor Started");
              }
            };

            for (let i = 0; i < 4; i++) {
              const transceiver = pc.addTransceiver("video", { 
                direction: "recvonly" 
              });
              (transceiver as any)._index = i; 
            }

            pc.ontrack = (event) => {
              const index = (event.transceiver as any)._index;
              if (index === undefined || index === null) return;
              
              console.log(`🎥 Track received for stream ${index}`);
              
              const stream = actualStreamsRef.current[index];
              const track = event.track;
              
              // حذف track قدیمی
              const existingTracks = stream.getTracks();
              existingTracks.forEach(existingTrack => {
                if (existingTrack.kind === track.kind) {
                  stream.removeTrack(existingTrack);
                  existingTrack.stop();
                }
              });
              
              // اضافه کردن track جدید
              stream.addTrack(track);
              
              // به‌روزرسانی video element اگر وجود دارد
              const videoEl = videoElementsRef.current[index];
              if (videoEl) {
                // اگر srcObject متفاوت است، آن را به‌روزرسانی کن
                if (videoEl.srcObject !== stream) {
                  videoEl.srcObject = stream;
                  videoEl.play().catch(e => console.warn(`Stream ${index} auto-play:`, e.message));
                }
              }
              
              syncStreamToState(index);
            };

            pc.onicecandidate = (event) => {
              if (event.candidate && ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({
                  type: "ice_candidate",
                  candidate: event.candidate.candidate,
                  sdpMid: event.candidate.sdpMid,
                  sdpMLineIndex: event.candidate.sdpMLineIndex,
                }));
              }
            };

            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);

            ws.send(JSON.stringify({
              type: "offer",
              sdp: offer.sdp,
              sdp_type: offer.type,
            }));
          }

          if (data.type === "answer") {
            const pc = pcRef.current;
            if (!pc) return;

            await pc.setRemoteDescription(
              new RTCSessionDescription({ 
                type: "answer", 
                sdp: data.sdp 
              })
            );
            
            remoteDescriptionSetRef.current = true;
            
            for (const candidate of pendingCandidatesRef.current) {
              try {
                await pc.addIceCandidate(candidate);
              } catch (err) {
                console.warn("Failed to add pending ICE candidate:", err);
              }
            }
            pendingCandidatesRef.current = [];
          }

          if (data.type === "ice_candidate") {
            const pc = pcRef.current;
            if (!pc) return;

            const candidate = {
              candidate: data.candidate,
              sdpMid: data.sdpMid,
              sdpMLineIndex: data.sdpMLineIndex
            };

            if (pc.remoteDescription && pc.remoteDescription.type) {
              await pc.addIceCandidate(candidate);
            } else {
              pendingCandidatesRef.current.push(candidate);
            }
          }

        } catch (err) {
          console.error("❌ Error processing message:", err);
          setState(prev => ({
            ...prev,
            error: "Failed to process server message",
            isConnecting: false,
          }));
          
          cleanup();
        }
      };

      ws.onerror = () => {
        setState(prev => ({ 
          ...prev, 
          error: "WebSocket error", 
          isConnecting: false 
        }));
        cleanup();
      };

      ws.onclose = () => {
        console.log("🔌 WebSocket closed");
        cleanup();
      };

    } catch (err) {
      console.error("❌ Connection error:", err);
      setState(prev => ({ 
        ...prev, 
        error: "Failed to establish connection", 
        isConnecting: false 
      }));
    }
  }, [state.isConnected, state.isConnecting, cleanup, syncStreamToState, startFPSMonitor]);

  const disconnect = useCallback(() => {
    cleanup();
  }, [cleanup]);

  return {
    ...state,
    connect,
    disconnect,
    registerVideoElement,
    videoElementsRef,
  };
};