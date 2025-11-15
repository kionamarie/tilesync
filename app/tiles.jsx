import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
  Image,
  SafeAreaView,
  Dimensions,
} from "react-native";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import logo from "../assets/logo.png";
import { Audio } from "expo-av";

const hiddenTiles = () => {
  // Get difficulty from user's selection on home screen
  const { difficulty } = useLocalSearchParams();

  // Calculate tile grid based on difficulty
  const { n, numCols } = useMemo(() => {
    if (difficulty === "hard") {
      return { n: 80, numCols: 10 }; // 8x10 grid
    }
    if (difficulty === "medium") {
      return { n: 30, numCols: 6 }; // 5x6 grid
    }
    return { n: 12, numCols: 4 }; // Default to easy (3x4 grid)
  }, [difficulty]);

  const uniqueCount = n / 2;
  const screen = Dimensions.get("window");

  // Compute grid shape
  const numRows = Math.ceil(n / numCols);

  // Calculate avail width and height
  const horizontalPadding = 40;
  const availWidth = screen.width - horizontalPadding;

  const tileSpacing = 8;
  const minTileSize = 60;
  const calculatedSize = (availWidth - (numCols - 1) * tileSpacing) / numCols;
  const tileSize = Math.max(minTileSize, calculatedSize);

  // define states and hooks
  const router = useRouter();
  const [steps, setSteps] = useState(0);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [count, setCount] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const backgroundMusic = useRef(null);
  const clickSound = useRef(null);
  const [isGameWon, setIsGameWon] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState([]);
  const [tiles, setTiles] = useState(() => {
    const initialTiles = [];
    for (let i = 0; i < n; i++) {
      initialTiles.push({ flipped: false, matched: false });
    }
    return initialTiles;
  });

  // to hold the values of the tile labels
  const labels = useMemo(() => {
    let numbers = Array.from({ length: uniqueCount }, (_, i) => i + 1);
    numbers = numbers.concat(numbers); // double array for dupe numbers
    const shuffled = numbers.sort(() => Math.random() - 0.5);
    return shuffled; // return value of shuffled array
  }, [n]);
  4; // execute loop to create rows of tiles based on number of numCols
  const rows = useMemo(() => {
    const temp = [];
    for (let i = 0; i < n; i += numCols) {
      temp.push(labels.slice(i, Math.min(i + numCols, n)));
    }
    return temp;
  }, [labels, n, numCols]);

  // Function to play the click sound
  const playClickSound = async () => {
    try {
      await clickSound.current?.replayAsync();
    } catch (error) {
      console.log("Error playing click sound", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      const loadSounds = async () => {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });

        // Load and play background music
        const { sound: bgSound } = await Audio.Sound.createAsync(
          require("../assets/bg.mp3"),
          { isLooping: true }
        );
        backgroundMusic.current = bgSound;
        await bgSound.playAsync();

        // Load click sound
        const { sound: clkSound } = await Audio.Sound.createAsync(
          require("../assets/click.mp3")
        );
        clickSound.current = clkSound;
      };

      loadSounds();

      // cleanup function
      return () => {
        backgroundMusic.current?.unloadAsync();
        clickSound.current?.unloadAsync();
      };
    }, [])
  );

  // Load high score from storage on component mount
  useEffect(() => {
    const loadHighScore = async () => {
      const highScoreKey = `highScore_${difficulty}`;
      try {
        const storedHighScore = await AsyncStorage.getItem(highScoreKey);
        if (storedHighScore !== null) {
          setHighScore(parseInt(storedHighScore, 10));
        }
      } catch (e) {
        console.error(
          "Failed to load high score for difficulty:",
          difficulty,
          e
        );
      }
    };
    loadHighScore();
  }, [difficulty]); // Re-run when difficulty changes

  // timer
  useEffect(() => {
    if (!isGameWon) {
      const interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [isGameWon]);

  // Check for a win condition
  useEffect(() => {
    const allMatched = tiles.length > 0 && tiles.every((tile) => tile.matched);
    if (allMatched && !isGameWon) {
      // Only run if all tiles are matched AND we haven't processed the win yet
      setIsGameWon(true); // Mark the game as won to prevent this from running again

      // Define scoring parameters based on difficulty
      const scoring = {
        easy: { maxSteps: 30, maxTime: 60, baseScore: 1000 },
        medium: { maxSteps: 75, maxTime: 180, baseScore: 5000 },
        hard: { maxSteps: 180, maxTime: 300, baseScore: 10000 },
      };

      const { maxSteps, maxTime, baseScore } =
        scoring[difficulty] || scoring.easy;

      const stepScore = Math.max(0, maxSteps - steps);
      const timeScore = Math.max(0, maxTime - seconds);
      // Add base score to prevent a score of 0 if one of the multipliers is 0
      const finalScore = baseScore + stepScore * 10 + timeScore * 5;

      setScore(finalScore); // Update the score state

      let alertMessage;

      if (finalScore > highScore) {
        setHighScore(finalScore);
        const highScoreKey = `highScore_${difficulty}`;
        alertMessage = `Congratulations! You've set a new high score of ${finalScore}!`;
        const saveHighScore = async () => {
          try {
            await AsyncStorage.setItem(highScoreKey, finalScore.toString());
          } catch (e) {
            console.error(
              "Failed to save high score for difficulty:",
              difficulty,
              e
            );
          }
        };
        saveHighScore();
      } else {
        alertMessage = `You successfully matched all the tiles with a score of ${finalScore}.`;
      }
      Alert.alert("You win!", alertMessage);
    }
  }, [tiles, highScore, seconds, steps, isGameWon]);

  // handler function for pressing tiles
  const handlePressTile = (index) => {
    playClickSound();
    setSteps((prev) => prev + 1);
    if (selectedIndices.length < 2 && !tiles[index].matched) {
      setTiles((prev) => {
        const update = [...prev];
        update[index] = { ...update[index], flipped: true }; // Flip the tile
        return update;
      });

      setSelectedIndices([...selectedIndices, index]); // Add selected index to the array
      setCount(selectedIndices.length + 1); //Update the count
    }

    //Checking match or no match after 2 selections
    if (selectedIndices.length === 1) {
      const firstIndex = selectedIndices[0];

      if (labels[firstIndex] === labels[index]) {
        // Match found!
        setTiles((prev) => {
          const update = [...prev];
          update[firstIndex] = { ...update[firstIndex], matched: true }; //Mark tiles as matched
          update[index] = { ...update[index], matched: true };
          return update;
        });
        setCount(0);
        setSelectedIndices([]); // Clear selected indices for the next pair
      } else {
        // No match, Flip tiles back after delay
        setTimeout(() => {
          setTiles((prev) => {
            const update = [...prev];
            update[firstIndex] = { ...update[firstIndex], flipped: false };
            update[index] = { ...update[index], flipped: false };
            return update;
          });
          setCount(0);
          setSelectedIndices([]); // Clear selected indices for the next pair
        }, 1000); // Flip back after 1 second
      }
    }
  };

  // handler function for pressing reset button
  const handleReset = () => {
    playClickSound();
    const initialTiles = [];
    for (let i = 0; i < n; i++) {
      initialTiles.push({ flipped: false, matched: false });
    }
    setTiles(initialTiles);
    setCount(0);
    setSelectedIndices([]);
    setSteps(0);
    setSeconds(0);
    setScore(0);
    setIsGameWon(false); // Merged the logic here
  };

  return (
    <SafeAreaView style={styles.container} key={difficulty}>
      <View style={styles.headerContainer}>
        <Image source={logo} style={styles.image} />
        <Text style={styles.difficulty}>{difficulty} </Text>
        <Text style={styles.score}>High Score: {highScore} </Text>
      </View>

      <View style={styles.statsContainer}>
        <Text style={styles.statsText}>Time: {seconds}</Text>
        <Text style={styles.statsText}>Steps: {steps} </Text>
      </View>

      <View style={styles.gridContainer}>
        {rows?.map((row, rowIndex) => (
          <View style={styles.row} key={rowIndex}>
            {row.map((tileValue, colIndex) => {
              const index = rowIndex * numCols + colIndex;
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.tile,
                    {
                      width: tileSize,
                      height: tileSize,
                      margin: tileSpacing / 2,
                    },
                    tiles[index].flipped && styles.tileActive,
                    tiles[index].matched && styles.tileMatched,
                  ]}
                  onPress={() => handlePressTile(index)}
                  activeOpacity={0.8}
                  disabled={tiles[index].matched}
                >
                  {(tiles[index].flipped || tiles[index].matched) && (
                    <Text style={styles.tileText}>{tileValue}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.statsContainer}>
        <TouchableOpacity onPress={handleReset}>
          <Text style={styles.resetText}> Reset Tiles</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/")}>
          <Text style={styles.resetText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default hiddenTiles;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    backgroundColor: "rgba(32, 45, 31, 1)",
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 10,
  },

  row: {
    flexDirection: "row",
  },
  tile: {
    borderRadius: 10,
    borderColor: "rgba(233, 207, 80, 1)",
    borderWidth: 2,
    backgroundColor: "darkgoldenrod",
    alignItems: "center",
    justifyContent: "center",
  },
  tileActive: {
    backgroundColor: "white",
    borderWidth: 4,
    borderColor: "darkgoldenrod",
  },
  tileText: {
    fontSize: 36,
    fontWeight: "bold",
    color: "darkkhaki",
  },
  resetText: {
    fontSize: 18,
    color: "darkolivegreen",
    fontWeight: "bold",
    textDecorationLine: "underline",
    fontFamily: "Futura",
  },
  footerContainer: {
    alignItems: "center",
    marginTop: 20,
  },
  tileMatched: {
    backgroundColor: "white",
    borderColor: "darkolivegreen",
    opacity: 0.5,
  },
  image: {
    width: 100,
    height: 100,
    resizeMode: "contain",
    // marginTop: 50,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    paddingHorizontal: 10,
    // marginBottom: 100,
  },
  statsText: {
    color: "white",
    fontSize: 22,
    fontFamily: "Futura",
  },
  difficulty: {
    textTransform: "uppercase",
    color: "white",
    fontSize: 25,
    fontFamily: "Futura",
    fontWeight: "bold",
    marginTop: 10,
  },
  score: {
    color: "white",
    fontSize: 24,
    fontFamily: "Futura",
  },
});
