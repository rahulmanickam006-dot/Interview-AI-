# INTERVIEW AI — Android release preparation

## Production backend decision

Java Spring Boot is the selected primary backend. The mobile client now calls the Spring Boot contracts:

- `GET /api/health`
- `GET /api/roles`
- `POST /api/interview/start`
- `POST /api/interview/answer`
- `POST /api/interview/clarify`

The older Express files are retained for reference but should not be started alongside Spring Boot on the same port.

## Run the Java backend

Requirements: Java 21.

```bash
cd event
export GEMINI_API_KEY="your-key"
./mvnw spring-boot:run
```

The backend serves the web app and API at `http://localhost:3000` by default. Do not commit API keys or put them in the mobile app bundle. For production, configure `GEMINI_API_KEY` on the server host and deploy the backend behind HTTPS.

## Connect the Android app

- Android Emulator: `http://10.0.2.2:3000` reaches the development host machine.
- Physical Android device: use the Mac's LAN IP address and ensure both devices are on the same Wi-Fi; this is development-only.
- Play Store release: set the backend URL in the app settings to the deployed HTTPS API base URL. Do not use localhost, 10.0.2.2, or a private LAN IP in a public release.

## Android identity

The Expo config currently uses `com.rahul.interviewai` as a provisional Android application ID. Confirm ownership/availability and decide the permanent package ID before the first Play Console upload; changing it after publishing creates a different app identity. The EAS project ID is intentionally a placeholder and must be configured with your Expo account before an EAS build.

## Important release blockers still requiring implementation and testing

1. The mobile voice-dictation and read-aloud controls are simulated in the current UI; real speech recognition and text-to-speech still need implementation.
2. Test all API flows against a running Spring Boot server with and without a Gemini key.
3. Configure a permanent HTTPS backend URL, production secrets, rate limiting, and appropriate CORS/security policies before public launch.
4. Add and test privacy policy, data safety disclosures, account/data deletion handling if applicable, store listing assets, and Google Play testing requirements.
5. Create a signed Android App Bundle and test it on physical devices before production submission.

## Build checks

The Java 21 runtime is present in the review environment, but Maven Wrapper could not download Maven because the Maven Central network request failed. Therefore a successful Spring Boot build has not yet been verified here.
