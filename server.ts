import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import "dotenv/config";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { Firestore } from "@google-cloud/firestore";
import firebaseConfig from "./firebase-applet-config.json" with { type: "json" };

// Initialize Firebase Admin SDK safely
let adminApp: any = null;
try {
  adminApp = initializeApp({
    projectId: firebaseConfig.projectId,
  });
  console.log("Firebase Admin initialized successfully.");
} catch (e) {
  console.warn("Failed to initialize Firebase Admin with default settings, attempting fallback:", e);
  try {
    adminApp = initializeApp({
      projectId: firebaseConfig.projectId,
    }, 'admin-fallback');
  } catch (e2) {
    console.error("Firebase Admin initialization failed completely:", e2);
  }
}

// Initialize server-side Firestore bypassing security rules
const serverDb = new Firestore({
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId || "(default)",
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON bodies
  app.use(express.json());

  // API endpoints for username resolution and backend authentication
  app.post("/api/auth/resolve-username", async (req, res) => {
    try {
      const { username } = req.body;
      if (!username) {
        return res.status(400).json({ error: "Username is required" });
      }

      const inputClean = username.trim().toLowerCase();
      
      // Query usernames collection
      const usernameDocRef = serverDb.collection("usernames").doc(inputClean);
      const docSnap = await usernameDocRef.get();

      if (docSnap.exists) {
        return res.json({ email: docSnap.data()?.email });
      }

      // Hardcoded magical fallback for primary admin
      if (inputClean === "admin" || inputClean === "ihifaash") {
        return res.json({ email: "ihifaash@gmail.com" });
      }

      // Otherwise, return fallback system local email format
      return res.json({ email: `${inputClean}@system.local` });
    } catch (error: any) {
      console.error("Error in resolve-username API:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { emailOrUsername, username, password } = req.body;
      const input = (username || emailOrUsername || "").trim();
      if (!input || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      const inputClean = input.toLowerCase();
      let targetEmail = "";
      let userData: any = null;

      // 1. Resolve user profile and email address
      if (inputClean.includes("@")) {
        // Look up directly by email doc ID in users collection
        const userDocRef = serverDb.collection("users").doc(inputClean);
        const userSnap = await userDocRef.get();
        if (userSnap.exists) {
          userData = userSnap.data();
          targetEmail = inputClean;
        }
      } else {
        // Look up by username. Check "username" field query first
        const usersRef = serverDb.collection("users");
        const querySnap = await usersRef.where("username", "==", inputClean).get();
        if (!querySnap.empty) {
          const doc = querySnap.docs[0];
          userData = doc.data();
          targetEmail = userData.email || doc.id;
        } else {
          // Fallback to usernames mapping
          const usernameDocRef = serverDb.collection("usernames").doc(inputClean);
          const docSnap = await usernameDocRef.get();
          if (docSnap.exists) {
            targetEmail = docSnap.data()?.email || `${inputClean}@system.local`;
            const userDocRef = serverDb.collection("users").doc(targetEmail);
            const userSnap = await userDocRef.get();
            if (userSnap.exists) {
              userData = userSnap.data();
            }
          } else if (inputClean === "admin" || inputClean === "ihifaash") {
            targetEmail = "ihifaash@gmail.com";
            const userDocRef = serverDb.collection("users").doc(targetEmail);
            const userSnap = await userDocRef.get();
            if (userSnap.exists) {
              userData = userSnap.data();
            }
          } else {
            targetEmail = `${inputClean}@system.local`;
          }
        }
      }

      // 2. Self-bootstrap primary admin on first login
      if (!userData) {
        if (targetEmail === "ihifaash@gmail.com") {
          userData = {
            id: "ihifaash@gmail.com",
            email: "ihifaash@gmail.com",
            username: "ihifaash",
            name: "LGA Admin",
            role: "admin",
            password: password || "password123",
            createdAt: Date.now()
          };
          // Write bootstrap user
          await serverDb.collection("users").doc("ihifaash@gmail.com").set(userData);
          // Register public username mapping
          await serverDb.collection("usernames").doc("ihifaash").set({ email: "ihifaash@gmail.com" });
        } else {
          return res.status(401).json({ error: "Account is not registered or pre-authorized by an administrator." });
        }
      }

      // 3. Verify password
      const storedPassword = userData.password || "password123";
      if (password !== storedPassword) {
        return res.status(401).json({ error: "Incorrect username or password." });
      }

      // 4. Try to create a Firebase custom token to authenticate on client
      let customToken: string | null = null;
      if (adminApp) {
        try {
          customToken = await getAuth().createCustomToken(targetEmail, { email: targetEmail });
        } catch (tokenErr: any) {
          console.warn("Failed to generate custom token, using fallback authentication:", tokenErr.message);
        }
      }

      return res.json({
        success: true,
        email: targetEmail,
        user: {
          id: targetEmail,
          email: userData.email,
          username: userData.username,
          name: userData.name,
          role: userData.role,
          createdAt: userData.createdAt
        },
        customToken
      });
    } catch (error: any) {
      console.error("Error in login API:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, apps } = req.body;

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Invalid messages array provided." });
      }

      // Format messages into Gemini role structure
      const formattedContents = messages.map((msg: any) => {
        // Map common role names like 'assistant' or 'bot' to 'model'
        const role = msg.role === "user" ? "user" : "model";
        return {
          role,
          parts: [{ text: msg.content || "" }]
        };
      });

      // Construct dynamic system instruction containing actual registered apps
      const systemInstruction = `You are the LGA Portal Assistant, a friendly and highly knowledgeable digital concierge for this LGA North Nilandheatholhu Branch App Library.

Your core duties are:
1. Provide personalized application recommendations to users based on features or tasks they describe.
2. Guide users on how to use and navigate this application portal.
3. Be professional, direct, polite, and helpful. Use clear headings and structured list items where appropriate.

Here is the current real-time inventory of registered applications in this portal:
${JSON.stringify(apps || [], null, 2)}

When suggesting applications, please reference specific apps from this list above, mention their category ("Super App", "Simple App", or "Useful Link"), and explain why they align with the user's needs. If no applications match the request, explain this gently and offer to suggest other useful workspace links or simple utilities that might help, or mention that an Administrator can register new applications in the portal.

Portal Navigation & Usage Guide:
- Search Bar: Located at the top, allows searching applications by name or description.
- Ecosystem Tags: Located to the right of the search area on large screens, allows filtering apps instantly by clicking tags.
- App Cards:
  - Click on any application card to open its rating/review drawer.
  - You can rate apps (1 to 5 stars) and read or submit text reviews.
  - To open or run an application, click the top-right launcher icon (external link button) on the card.
- User Profile: In the header, users can see their current role (Admin, Developer, Staff, or Guest).
- Admin Control Center: Found at the bottom, allows Admin users to add/edit apps, manage user accounts, update office settings (Logo, Name), and backup/restore data. Developers can also edit their own apps.

Keep your answers engaging, polite, and strictly focused on helping the user within this portal! Always write in a clean, professional, human-like voice. Do not include internal IDs or JSON raw text in the output. Use clear bullet points and markdown for visual formatting.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: formattedContents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Error calling Gemini API:", error);
      res.status(500).json({ 
        error: "Failed to communicate with Gemini API.", 
        details: error.message 
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
