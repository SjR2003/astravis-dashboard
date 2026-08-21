import { Grid, GridItem, useColorMode } from "@chakra-ui/react";
import { TopBar } from "./TopBar";
import { SideBar } from "./SideBar";
import { VideoGrid } from "../video/VideoGrid";

export function AppShell() {
  const { colorMode, toggleColorMode } = useColorMode();

  return (
    <Grid
      templateAreas={`
        "top top"
        "side main"
      `}
      gridTemplateRows="64px 1fr"
      gridTemplateColumns="260px 1fr"
      h="100vh"
      bg={colorMode === "dark" ? "gray.900" : "white"}
    >
      <GridItem area="top">
        <TopBar />
      </GridItem>

      <GridItem area="side" overflow="hidden">
        <SideBar />
      </GridItem>

      <GridItem area="main" p={4} overflow="auto">
        <VideoGrid />
      </GridItem>
    </Grid>
  );
}
