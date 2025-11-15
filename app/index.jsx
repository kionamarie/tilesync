import { Image, StyleSheet, Text, View, Pressable } from "react-native";
import { Link, useRouter } from "expo-router";
import logo from "../assets/logo.png";

export default function App() {
  const router = useRouter();

  const navigateToGame = (difficulty) => {
    router.push({
      pathname: "/tiles",
      params: { difficulty },
    });
  };

  return (
    <View style={styles.container}>
      <Image source={logo} style={styles.image} />
      <View style={styles.content}>
        <Text style={styles.title}>TileSync</Text>
        <View style={styles.buttonContainer}>
          <Pressable
            style={styles.button}
            onPress={() => navigateToGame("easy")}
          >
            <Text style={styles.buttonText}>Easy</Text>
          </Pressable>
          <Pressable
            style={styles.button}
            onPress={() => navigateToGame("medium")}
          >
            <Text style={styles.buttonText}>Medium</Text>
          </Pressable>
          <Pressable
            style={styles.button}
            onPress={() => navigateToGame("hard")}
          >
            <Text style={styles.buttonText}>Hard</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "rgba(32, 45, 31, 1)",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "60%",
    resizeMode: "contain",
    position: "absolute",
    top: 0,
  },
  content: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    paddingBottom: 200,
  },
  title: {
    backgroundColor: "darkgoldenrod",
    padding: 15,
    borderRadius: 10,
    borderColor: "rgba(233, 207, 80, 1)",
    borderWidth: 2,
    color: "white",
    fontSize: 40,
    fontWeight: "bold",
    fontFamily: "Futura",
    marginBottom: 40,
    textAlign: "center",
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
  },
  button: {
    width: 110,
    height: 60,
    backgroundColor: "darkgoldenrod",
    borderRadius: 8,
    borderColor: "rgba(233, 207, 80, 1)",
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 24,
    fontFamily: "Futura",
  },
});
