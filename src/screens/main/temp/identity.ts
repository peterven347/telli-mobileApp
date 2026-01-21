import {
  KeyHelper,
} from '@privacyresearch/libsignal-protocol-typescript';

export async function generateIdentity() {
  const identityKeyPair = await KeyHelper.generateIdentityKeyPair();
  const registrationId = KeyHelper.generateRegistrationId();

  return { identityKeyPair, registrationId };
}
