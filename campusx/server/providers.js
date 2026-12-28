import twilio from 'twilio';
import { OAuth2Client } from 'google-auth-library';
import { check } from './validation.js';

export function configured(env, origin) {
  const {
    TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN,
    TWILIO_VERIFY_SERVICE_SID,
    TWILIO_FROM_NUMBER,
    TWILIO_MESSAGING_SERVICE_SID,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
  } = env;
  const client =
    TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN
      ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, { timeout: 9000, autoRetry: false })
      : null;
  const verify = client && TWILIO_VERIFY_SERVICE_SID && client.verify.v2.services(TWILIO_VERIFY_SERVICE_SID);
  const google =
    GOOGLE_CLIENT_ID &&
    GOOGLE_CLIENT_SECRET &&
    new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, origin + '/api/google/');
  return {
    googleEnabled: Boolean(google),
    otpEnabled: Boolean(verify),
    superPhone: env.SUPER_ADMIN_PHONE,
    superEmail: env.SUPER_ADMIN_EMAIL?.trim().toLowerCase(),
    authorizationUrl(state) {
      check(google, 'Google sign-in is unavailable.', 503);
      return google.generateAuthUrl({ scope: ['openid', 'email'], state, prompt: 'select_account' });
    },
    async identity(code) {
      const { tokens } = await google.getToken(code);
      const ticket = await google.verifyIdToken({ idToken: tokens.id_token, audience: GOOGLE_CLIENT_ID });
      return ticket.getPayload();
    },
    async sendCode(to) {
      check(verify, 'SMS verification is not configured.', 503);
      const response = await verify.verifications.create({ to, channel: 'sms' });
      return response.sid;
    },
    async verifyCode(verificationSid, code) {
      try {
        const result = await verify.verificationChecks.create({ verificationSid, code });
        return result.status === 'approved' && result.sid === verificationSid;
      } catch (error) {
        if ([400, 404, 429].includes(error.status)) return false;
        throw error;
      }
    },
    async notify(to, body, attempt) {
      if (!client || !(TWILIO_MESSAGING_SERVICE_SID || TWILIO_FROM_NUMBER)) return { status: 'FAILED' };
      const sender = TWILIO_MESSAGING_SERVICE_SID
        ? { messagingServiceSid: TWILIO_MESSAGING_SERVICE_SID }
        : { from: TWILIO_FROM_NUMBER };
      try {
        const result = await client.messages.create({
          ...sender,
          to,
          body,
          ...(origin.startsWith('https:')
            ? { statusCallback: origin + '/api/sms-status/?attempt=' + attempt }
            : {}),
        });
        return {
          sid: result.sid,
          status: ['failed', 'undelivered'].includes(result.status) ? 'FAILED' : 'ACCEPTED',
        };
      } catch (error) {
        // A timeout can occur after acceptance. Do not risk a second charge or message.
        return { status: error.status >= 400 && error.status < 500 ? 'FAILED' : 'UNKNOWN' };
      }
    },
    validCallback(signature, url, data) {
      return Boolean(
        TWILIO_AUTH_TOKEN &&
          signature &&
          data.AccountSid === TWILIO_ACCOUNT_SID &&
          twilio.validateRequest(TWILIO_AUTH_TOKEN, signature, url, data),
      );
    },
  };
}
