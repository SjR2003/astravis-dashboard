// video/VideoGrid.tsx
import {
  SimpleGrid,
  Button,
  Flex,
  Alert,
  AlertIcon,
  AlertDescription,
  Box,
  useColorMode,
} from "@chakra-ui/react";
import { VideoCard } from "./VideoCard";
import { useWebRTC } from "../../hooks/useWebRTC";
import { FiPlay, FiStopCircle } from "react-icons/fi";

export function VideoGrid() {
  const { colorMode, toggleColorMode } = useColorMode();

  const {
    streams,
    isConnected,
    isConnecting,
    error,
    connect,
    disconnect,
    registerVideoElement,
  } = useWebRTC();

  const handleConnectionToggle = () => {
    if (isConnected) {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <Box h="100%" display="flex" flexDirection="column" gap={4}>
      {/* Control Bar */}
      <Flex
        p={4}
        // bg={colorMode === "dark" ? "gray.800" : "gray.400"}
        borderRadius="lg"
        align="center"
        justify="space-between"
      >
        <Flex align="center" gap={4}>
          <Button
            leftIcon={isConnected ? <FiStopCircle /> : <FiPlay />}
            colorScheme={isConnected ? "red" : "green"}
            onClick={handleConnectionToggle}
            isLoading={isConnecting}
            loadingText="Connecting..."
            size="md"
          >
            {isConnected ? "Stop Streaming" : "Start Streaming"}
          </Button>

          {isConnected && (
            <Flex align="center" gap={2}>
              <Box w="2" h="2" borderRadius="full" bg="green.400" />
              <p color="gray.300">
                Connected · {streams.filter((s) => s.stream).length}/4 streams
                active
              </p>
            </Flex>
          )}
        </Flex>

        <Flex gap={2}>
          <Button
            size="sm"
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Refresh
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              streams.forEach((stream) => {
                if (stream.stream) {
                  stream.stream.getTracks().forEach((track) => track.stop());
                }
              });
            }}
          >
            Clear All
          </Button>
        </Flex>
      </Flex>

      {/* Error Alert */}
      {error && (
        <Alert status="error" borderRadius="lg">
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Video Grid */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4} flex="1" minH="0">
        {streams.map((streamInfo, index) => (
          <VideoCard
            key={streamInfo.id}
            title={streamInfo.title}
            stream={streamInfo.stream}
            index={index}
            isConnected={isConnected}
            registerVideoElement={registerVideoElement}
          />
        ))}
      </SimpleGrid>

      {/* Status Bar */}
      {/* <Flex
        p={2}
        bg="gray.800"
        borderRadius="md"
        justify="space-between"
        fontSize="xs"
        color="gray.400"
      >
        <p>WebRTC Streaming Server: ws://127.0.0.1:8000</p>
        <p>Status: {isConnected ? "Connected" : "Disconnected"}</p>
      </Flex> */}
    </Box>
  );
}
