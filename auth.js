import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { getFirestore, doc, writeBatch } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

// Paste your own config from Firebase: Project settings > Your apps
const app = initializeApp({
  apiKey: "AIzaSyAbmSBpe7Y_soOwcdoh3SgDRC9HzJMXRMY",
  authDomain: "formula--gaming.firebaseapp.com",
  projectId: "formula--gaming",
  appId: "1:608113056701:web:812ece7fd8bfacb7b2d0d4"
});
const auth = getAuth(app), db = getFirestore(app);

document.getElementById("account").insertAdjacentHTML("beforeend", `
<details>
  <summary>Sign in</summary>
  <div class="account-panel">
    <input id="email" type="email" placeholder="Email">
    <input id="pass" type="password" placeholder="Password">
    <div class="account-actions"><button id="up">Create account</button><button id="in">Sign in</button></div>
    <p><input id="uname" placeholder="Username"></p>
    <button id="save">Save username</button>
    <p id="note" role="status"></p>
  </div>
</details>`);

const $ = id => document.getElementById(id);
const run = (id, fn) => $(id).onclick = async () => {
  try { $("note").textContent = await fn(); }
  catch (e) { $("note").textContent = "That didn't work: " + (e.code || e.message); }
};

run("up", async () => {
  const { user } = await createUserWithEmailAndPassword(auth, $("email").value, $("pass").value);
  await sendEmailVerification(user);
  return "Check your email for the verification link.";
});

run("in", async () => {
  const { user } = await signInWithEmailAndPassword(auth, $("email").value, $("pass").value);
  return user.emailVerified ? "Signed in." : "Please verify your email, then sign in again.";
});

run("save", async () => {
  const user = auth.currentUser, name = $("uname").value.trim();
  if (!user) return "Sign in first.";
  if (!/^[A-Za-z0-9_.!-]{3,20}$/.test(name)) return "Use 3-20 letters, numbers or _ . ! -";
  await user.reload();
  await user.getIdToken(true);
  const batch = writeBatch(db);
  batch.set(doc(db, "usernames", name.toLowerCase()), { uid: user.uid });
  batch.set(doc(db, "users", user.uid), { name });
  await batch.commit();
  return "Username saved.";
});

/* Paste into Firestore Database > Rules, and replace badword1|badword2
   with your blocked words (lowercase):

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow create: if request.auth != null && request.auth.uid == uid
        && request.auth.token.email_verified
        && request.resource.data.keys().hasOnly(['name'])
        && getAfter(/databases/$(database)/documents/usernames/$(request.resource.data.name.lower())).data.uid == uid;
    }
    match /usernames/{id} {
      allow create: if request.auth != null
        && request.auth.token.email_verified
        && request.resource.data.uid == request.auth.uid
        && id == id.lower()
        && id.matches('[a-z0-9_.!-]{3,20}')
        && !id.matches('.*(badword1|badword2).*')
        && getAfter(/databases/$(database)/documents/users/$(request.auth.uid)).data.name.lower() == id;
    }
  }
}
*/
