import {
  Flex,
  Image,
  Text,
  Tabs,
  TabList,
  Tab,
  Spacer,
  IconButton,
  Icon,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Avatar,
  useColorMode,
} from "@chakra-ui/react";
import { useState } from "react";
import { FiSun, FiMoon, FiChevronDown, FiUser } from "react-icons/fi";

export function TopBar() {
  const [login, setLogin] = useState(false);
  const { colorMode, toggleColorMode } = useColorMode();

  const handleLoginReq = () => {
    console.log("login req");
  };

  return (
    <Flex
      h="100%"
      px={6}
      align="center"
      bg="gray.850"
      borderBottom="1px solid"
      borderColor="gray.700"
    >
      <Text fontWeight="bold" mr={6}>
        AstraVis
      </Text>

      <Tabs variant="unstyled">
        <TabList gap={2}>
          {["View 01", "View 02", "View 03", "Server-A"].map((v) => (
            <Tab
              key={v}
              px={4}
              py={2}
              borderRadius="md"
              _selected={{ bg: colorMode === "dark" ? "gray.700" : "gray.100" }}
            >
              {v}
            </Tab>
          ))}
        </TabList>
      </Tabs>

      <Spacer />

      <IconButton
        aria-label="toggle theme"
        icon={colorMode === "dark" ? <FiSun /> : <FiMoon />}
        onClick={toggleColorMode}
        variant="ghost"
        mr={3}
      />

      <Menu>
        <MenuButton>
          <Flex align="center" gap={2}>
            <Avatar size="sm" />
            {login ? <FiChevronDown /> : <div></div>}
          </Flex>
        </MenuButton>
        {login ? (
          <MenuList>
            <MenuItem>Profile</MenuItem>
            <MenuItem>Settings</MenuItem>
            <MenuItem>Logout</MenuItem>
          </MenuList>
        ) : (
          <div></div>
        )}
      </Menu>
    </Flex>
  );
}
