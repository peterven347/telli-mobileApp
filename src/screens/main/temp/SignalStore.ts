import * as Keychain from 'react-native-keychain';

export class SignalStore {
  private store: Map<string, any> = new Map();

  async get(key: string) {
    return this.store.get(key);
  }

  async put(key: string, value: any) {
    this.store.set(key, value);
  }

  async remove(key: string) {
    this.store.delete(key);
  }

  async saveToDisk() {
    await Keychain.setGenericPassword(
      'signal',
      JSON.stringify([...this.store])
    );
  }

  async loadFromDisk() {
    const creds = await Keychain.getGenericPassword();
    if (creds) {
      this.store = new Map(JSON.parse(creds.password));
    }
  }
}
