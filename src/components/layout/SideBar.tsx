// layout/Sidebar.tsx
import {
  Box,
  Text,
  VStack,
  HStack,
  Icon,
  Divider,
  Button,
  Flex,
  useColorMode,
  Spacer,
} from "@chakra-ui/react";
import {
  FiCamera,
  FiPlay,
  FiStopCircle,
  FiAlertTriangle,
  FiX,
} from "react-icons/fi";
import { useWebRTC } from "../../hooks/useWebRTC";
import { useState } from "react";

const cameras = [
  "CCTV 01 / Meeting Room",
  "CCTV 02 / Workspace",
  "CCTV 03 / Vendor Room",
  "CCTV 04 / Lobby",
  "CCTV 05 / Entry Gate",
];

interface EventItem {
  id: string;
  title: string;
  src: string;
  time_left: Number;
}

export function SideBar() {
  const [events, setEvents] = useState<EventItem[]>([
    { id: "1", title: "smoking", src: "CCTV 01", time_left: 5 },
    { id: "2", title: "sleeping", src: "CCTV 03", time_left: 5 },
    { id: "3", title: "sleeping", src: "CCTV 04", time_left: 5 },
  ]);

  const { colorMode, toggleColorMode } = useColorMode();
  const { isConnected, isConnecting, connect, disconnect } = useWebRTC();

  const handleCameraSelect = (cameraName: string) => {
    console.log("Selected camera:", cameraName);
  };

  const handleEventSelect = (event: EventItem) => {
    if (events.includes(event)) console.log("Selected event:", event);
  };

  const handleCloseEvent = (eventToRemoveId: string) => {
    setEvents((pervEvents) =>
      pervEvents.filter((events) => events.id !== eventToRemoveId),
    );
  };

  return (
    <Box
      h="100%"
      bg="gray.850"
      p={4}
      borderRight="1px solid"
      borderColor="gray.700"
      display="flex"
      flexDirection="column"
    >
      {/* Connection Control */}
      <Button
        leftIcon={isConnected ? <FiStopCircle /> : <FiPlay />}
        colorScheme={isConnected ? "red" : "green"}
        onClick={isConnected ? disconnect : connect}
        isLoading={isConnecting}
        loadingText="Connecting..."
        mb={4}
        size="sm"
      >
        {isConnected ? "Disconnect" : "Connect All"}
      </Button>

      <Text fontSize="sm" mb={2}>
        Events
      </Text>
      <VStack align="stretch" spacing={2} flex="1" overflowY="auto">
        {events.length === 0 ? (
          <Text fontSize="sm" color="gray.400" mb={2}></Text>
        ) : (
          events.map((event) => (
            <HStack
              key={event.id}
              p={2}
              borderRadius="md"
              bg="red.400"
              _hover={{
                bg: "red.500",
                cursor: "pointer",
              }}
              onClick={() => handleEventSelect(event)}
            >
              <Icon
                as={FiAlertTriangle}
                color={colorMode === "dark" ? "black" : "white"}
              />
              <Text
                fontSize="sm"
                color={colorMode === "dark" ? "black" : "white"}
              >
                {event.title}
              </Text>
              <Spacer />
              <Icon
                as={FiX}
                color={colorMode === "dark" ? "black" : "white"}
                boxSize={5}
                transition="all 0.2s ease-in-out"
                _hover={{
                  transform: "scale(1.4)",
                  cursor: "pointer",
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseEvent(event.id);
                }}
              />
            </HStack>
          ))
        )}
      </VStack>

      <Divider my={4} />
      <Text fontSize="sm" mb={2}>
        Available Cameras
      </Text>
      <VStack align="stretch" spacing={2} flex="1" overflowY="auto">
        {cameras.map((cam) => (
          <HStack
            key={cam}
            p={2}
            borderRadius="md"
            _hover={{
              bg: colorMode === "dark" ? "gray.700" : "gray.100",
              cursor: "pointer",
            }}
            onClick={() => handleCameraSelect(cam)}
          >
            <Icon as={FiCamera} />
            <Text fontSize="sm">{cam}</Text>
          </HStack>
        ))}
      </VStack>

      <Spacer />
      <Divider my={4} />

      {/* Status */}
      <Box fontSize="xs" color="gray.500">
        <Flex justify="space-between" mb={1}>
          <Text>Status:</Text>
          <Text color={isConnected ? "green.400" : "red.400"}>
            {isConnected ? "Connected" : "Disconnected"}
          </Text>
        </Flex>
        {/* <Text>Server: localhost:8000</Text> */}
      </Box>
    </Box>
  );
}
