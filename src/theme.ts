import { extendTheme, ThemeConfig } from "@chakra-ui/react"

const config: ThemeConfig = {
  initialColorMode: "dark",
  useSystemColorMode: false,
}

const theme = extendTheme({
  config,
  // styles: {
  //   global: {
  //     body: {
  //       bg: "gray.900",
  //       color: "gray.100",
  //     },
  //   },
  // },
  // components: {
  //   Card: {
  //     baseStyle: {
  //       container: {
  //         bg: "gray.800",
  //         borderRadius: "xl",
  //         boxShadow: "lg",
  //       },
  //     },
  //   },
  // },
})

export default theme