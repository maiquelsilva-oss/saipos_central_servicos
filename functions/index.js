n/**
 * Cloud Functions for Saipos / ProcureEase
 * Securely handles password reset via OTP 6-digits.
 */

const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

// Optimize for performance
setGlobalOptions({ maxInstances: 10, region: "us-central1" });

/**
 * resetUserPassword
 * Validates the 6-digit OTP in Firestore and updates the Firebase Auth password.
 */
exports.resetUserPassword = onCall(async (request) => {
  const { email, token, newPassword } = request.data;

  // 1. Basic validation
  if (!email || !token || !newPassword) {
    throw new HttpsError("invalid-argument", "Dados incompletos.");
  }

  if (newPassword.length < 6) {
    throw new HttpsError("invalid-argument", "A senha deve ter pelo menos 6 caracteres.");
  }

  try {
    const db = admin.firestore();
    const auth = admin.auth();

    // 2. Search for user in Firestore 'usuarios' collection
    const usersSnapshot = await db.collection("usuarios")
      .where("email", "==", email.toLowerCase().trim())
      .limit(1)
      .get();

    if (usersSnapshot.empty) {
      throw new HttpsError("not-found", "Usuário não encontrado.");
    }

    const userDoc = usersSnapshot.docs[0];
    const userData = userDoc.data();

    // 3. Validate Token (OTP) and expiration
    if (!userData.otpCode || userData.otpCode !== token) {
      throw new HttpsError("permission-denied", "Código inválido.");
    }

    if (!userData.otpExpires || userData.otpExpires < Date.now()) {
      throw new HttpsError("deadline-exceeded", "Código expirado.");
    }

    // 4. Update password in Firebase Authentication
    // First, find the user by email in Auth
    let firebaseUser;
    try {
      firebaseUser = await auth.getUserByEmail(email);
    } catch (e) {
      throw new HttpsError("not-found", "Usuário não encontrado no sistema de autenticação.");
    }

    await auth.updateUser(firebaseUser.uid, {
      password: newPassword
    });

    // 5. Clean up OTP in Firestore
    await userDoc.ref.update({
      password: newPassword, // Keep sync with Firestore if desired
      otpCode: null,
      otpExpires: null
    });

    return { success: true, message: "Senha atualizada com sucesso!" };

  } catch (error) {
    console.error("Erro no reset de senha:", error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError("internal", "Erro interno ao processar a senha.");
  }
});
