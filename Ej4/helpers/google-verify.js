import { OAuth2Client } from 'google-auth-library';

const getClient = () => {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  if (!googleClientId) {
    throw new Error('GOOGLE_CLIENT_ID no está configurada');
  }
  return new OAuth2Client(googleClientId);
};

// Esto hace la comprobación de la credencial que envía Google.
export const googleVerify = async (idToken = '') => {
  if (!idToken) {
    throw new Error('El token de identificación (idToken) no fue proporcionado.');
  }

  const ticket = await getClient().verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID
  });

  const payload = ticket.getPayload();
  if (!payload) {
    throw new Error('El payload del token no contiene información válida.');
  }

  const { sub, email, email_verified } = payload;
  if (!sub || !email || !email_verified) {
    throw new Error('El token de Google no contiene un email válido.');
  }

  return sub;
};
