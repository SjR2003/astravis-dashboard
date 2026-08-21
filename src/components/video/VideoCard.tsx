// video/VideoCard.tsx
import {
  Card,
  CardHeader,
  CardBody,
  Flex,
  Text,
  IconButton,
  Box,
} from "@chakra-ui/react";
import { FiSettings, FiMaximize, FiCamera } from "react-icons/fi";
import { useEffect, useRef } from "react";

interface VideoCardProps {
  title: string;
  stream: MediaStream | null;
  index: number;
  isConnected: boolean;
  registerVideoElement: (
    index: number,
    element: HTMLVideoElement | null,
  ) => void;
}

export function VideoCard({
  title,
  stream,
  index,
  isConnected,
  registerVideoElement,
}: VideoCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      registerVideoElement(index, videoRef.current);
    }

    return () => {
      registerVideoElement(index, null);
    };
  }, [index, registerVideoElement]);

  useEffect(() => {
    console.log("video mounted:", index, !!videoRef.current);
  }, []);

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (!document.fullscreenElement) {
        videoRef.current.requestFullscreen().catch((err) => {
          console.error(`Error attempting fullscreen:`, err);
        });
      } else {
        document.exitFullscreen();
      }
    }
  };

  const handleSnapshot = () => {
    if (videoRef.current && stream) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);

        // Create download link
        const link = document.createElement("a");
        link.download = `snapshot-${title.replace(/\s+/g, "-")}-${Date.now()}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
      }
    }
  };

  return (
    <Card h="100%" borderRadius="xl">
      <CardHeader py={2}>
        <Flex align="center">
          <Text fontSize="sm" fontWeight="medium">
            {title}
            {stream && isConnected && (
              <Text as="span" ml={2} fontSize="xs" color="green.400">
                ● Live
              </Text>
            )}
          </Text>
          <Flex ml="auto" gap={1}>
            {stream && (
              <IconButton
                size="sm"
                aria-label="snapshot"
                icon={<FiCamera />}
                variant="ghost"
                onClick={handleSnapshot}
                title="Take Snapshot"
              />
            )}
            <IconButton
              size="sm"
              aria-label="settings"
              icon={<FiSettings />}
              variant="ghost"
              title="Camera Settings"
            />
            <IconButton
              size="sm"
              aria-label="fullscreen"
              icon={<FiMaximize />}
              variant="ghost"
              onClick={handleFullscreen}
              title="Fullscreen"
            />
          </Flex>
        </Flex>
      </CardHeader>

      <CardBody p={0} position="relative">
        <Box
          bg="black"
          h="100%"
          borderBottomRadius="xl"
          display="flex"
          alignItems="center"
          justifyContent="center"
          position="relative"
          overflow="hidden"
          minHeight="300px"
          maxHeight="350px"
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />

          {/* Overlay stats */}
          {stream && (
            <Box
              position="absolute"
              bottom={2}
              right={2}
              bg="blackAlpha.700"
              px={2}
              py={1}
              borderRadius="md"
            >
              <Text fontSize="xs" color="white">
                {videoRef.current?.videoWidth || 0}×
                {videoRef.current?.videoHeight || 0}
              </Text>
            </Box>
          )}
        </Box>
      </CardBody>
    </Card>
  );
}
