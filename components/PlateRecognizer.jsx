import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

const API_URL = "https://api.platerecognizer.com/v1/plate-reader/";

const API_TOKEN = "324e9dda687ebef0377b9372c5cc4df1ae15f216";

const REGIONS = ["pl"];

async function pickImage(source) {
  const options = {
    mediaTypes: ["images"],
    quality: 0.7,
  };

  if (source === "camera") {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      throw new Error("Brak zgody na użycie aparatu.");
    }
    const result = await ImagePicker.launchCameraAsync(options);
    return result.canceled ? null : result.assets[0];
  }

  const result = await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled ? null : result.assets[0];
}

async function recognizePlate(base64) {
  if (!API_TOKEN) {
    throw new Error(
      "Brak tokenu Plate Recognizer w pliku PlateRecognizer.jsx.",
    );
  }
  if (!base64) {
    throw new Error("Nie udało się odczytać zdjęcia.");
  }

  const body = { upload: base64 };
  if (REGIONS.length > 0) {
    body.regions = REGIONS;
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      Authorization: `Token ${API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Plate Recognizer ${response.status}: ${text}`);
  }

  return response.json();
}

export async function scanLicensePlate(source = "camera") {
  const asset = await pickImage(source);
  if (!asset) return null;

  const small = await ImageManipulator.manipulateAsync(
    asset.uri,
    [{ resize: { width: 1280 } }],
    {
      compress: 0.7,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );

  const apiResult = await recognizePlate(small.base64);
  const best = apiResult.results?.[0];

  return {
    uri: asset.uri,
    plate: best ? best.plate.toUpperCase() : null,
    score: best ? best.score : null,
    region: best?.region?.code ?? null,
    raw: apiResult,
  };
}
