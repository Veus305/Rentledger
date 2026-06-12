# RentLedger — Firebase Setup Guide

## Step 1: Create a Firebase Project

1. Go to https://console.firebase.google.com
2. Click **"Add project"**
3. Name it: `RentLedger` (or any name you prefer)
4. Disable Google Analytics (optional) → click **Continue**
5. Click **Create project** and wait for it to provision

---

## Step 2: Create a Firestore Database

1. In your Firebase project, click **Firestore Database** in the left menu
2. Click **Create database**
3. Choose **Start in test mode** (you can add security rules later)
4. Select your closest region (e.g. `europe-west1` or `us-central`)
5. Click **Done**

---

## Step 3: Create Collections

In Firestore, go to **"Start collection"** and create these 5 collections:

### Collection: `rooms`
Fields per document:
```
name          (string)   — Room 1A
floor         (string)   — Ground Floor
desc          (string)   — One bedroom unit
rent          (number)   — 350
waterRate     (number)   — 1.20
powerRate     (number)   — 0.15
initWater     (number)   — 0
initPower     (number)   — 0
paymentDesc   (string)   — Due 1st of month
status        (string)   — vacant / occupied / maintenance
createdAt     (timestamp)
updatedAt     (timestamp)
```

### Collection: `tenants`
Fields per document:
```
name          (string)   — Full legal name
idNum         (string)   — National ID or Passport
phone         (string)   — +263712345678
email         (string)   — tenant@example.com
gender        (string)   — male / female / other
occupants     (number)   — 1
moveIn        (string)   — 2024-01-01 (YYYY-MM-DD)
leaseEnd      (string)   — 2025-01-01
roomId        (string)   — Firestore document ID of the room
deposit       (number)   — 700
notes         (string)   — Any extra notes
documents     (array)    — [{name, url, type, uploadedAt}]
createdAt     (timestamp)
updatedAt     (timestamp)
```

### Collection: `readings`
Fields per document:
```
roomId        (string)   — Firestore room document ID
date          (string)   — 2024-06-01
water         (number)   — Current water meter reading
power         (number)   — Current power meter reading (kWh)
rentStatus    (string)   — paid / partial / unpaid
amountPaid    (number)   — Amount received this period
notes         (string)   — Any notes on this reading
createdAt     (timestamp)
```

### Collection: `bills`
Fields per document:
```
roomId        (string)
month         (string)   — 2024-06 (YYYY-MM)
rent          (number)   — Base rent amount
waterInit     (number)   — Initial water reading
waterFinal    (number)   — Final water reading
waterUsed     (number)   — waterFinal - waterInit
waterRate     (number)   — Rate per unit
waterCost     (number)   — waterUsed × waterRate
powerInit     (number)   — Initial power reading
powerFinal    (number)   — Final power reading
powerUsed     (number)   — powerFinal - powerInit
powerRate     (number)   — Rate per kWh
powerCost     (number)   — powerUsed × powerRate
total         (number)   — rent + waterCost + powerCost
paid          (boolean)  — false
createdAt     (timestamp)
```

### Collection: `complaints`
Fields per document:
```
roomId        (string)   — (empty string if general)
type          (string)   — note / complaint / maintenance / compliment
subject       (string)   — Brief subject
body          (string)   — Full description
status        (string)   — open / in-progress / resolved
date          (string)   — 2024-06-01
createdAt     (timestamp)
```

---

## Step 4: Enable Firebase Storage (for document uploads)

1. In the Firebase console, click **Storage** in the left menu
2. Click **Get started**
3. Click **Next** (keep default security rules for now)
4. Choose your storage region → click **Done**

---

## Step 5: Register Your Web App

1. In the Firebase console, click the **gear icon** → **Project settings**
2. Scroll to **"Your apps"** → click the **`</>`** (Web) icon
3. Give the app a nickname: `RentLedger Web`
4. Click **Register app**
5. You will see a `firebaseConfig` object like:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "rentledger-xxxxx.firebaseapp.com",
  projectId: "rentledger-xxxxx",
  storageBucket: "rentledger-xxxxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};
```

---

## Step 6: Paste Config into app.js

Open `app.js` and replace the placeholder config at the top:

```javascript
const firebaseConfig = {
  apiKey:            "AIzaSy...",          // ← your key
  authDomain:        "rentledger-xxxxx.firebaseapp.com",
  projectId:         "rentledger-xxxxx",
  storageBucket:     "rentledger-xxxxx.appspot.com",
  messagingSenderId: "123456789",
  appId:             "1:123456789:web:abcdef123456"
};
```

---

## Step 7: Set Firestore Security Rules (when ready for production)

In **Firestore → Rules**, replace with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // All reads and writes require authentication
    // Since RentLedger uses password-only auth (no Firebase Auth),
    // keep test mode or restrict to your own IP via hosting config.
    match /{document=**} {
      allow read, write: if true; // Change before going public!
    }
  }
}
```

For production, consider enabling **Firebase Authentication** with email/password.

---

## Step 8: Set Storage Security Rules

In **Storage → Rules**:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true; // Tighten before production
    }
  }
}
```

---

## Step 9: Deploy / Host Your App

**Option A — Firebase Hosting (recommended, free):**
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# Set public directory to: . (current folder)
# Configure as single-page app: No
firebase deploy
```

**Option B — Run locally:**
Just open `index.html` directly in Chrome (enable CORS if needed), or use VS Code Live Server extension.

---

## Admin Password
The admin password is hardcoded in `app.js` as:
```javascript
const ADMIN_PASSWORD = "RENT";
```
Change this to any value you prefer. For enhanced security, hash it or move to Firebase Authentication.

---

## File Structure
```
RentLedger/
├── index.html     — Main app markup
├── style.css      — All styling
├── app.js         — App logic + Firebase integration
└── FIREBASE_SETUP.md  — This guide
```
