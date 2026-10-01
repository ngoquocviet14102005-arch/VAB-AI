export interface StoredObject {
  key: string;
  size: number;
  contentType: string;
  checksum: string;
}
export interface ObjectStorage {
  put(key: string, content: Uint8Array, contentType: string): Promise<StoredObject>;
  read(key: string): Promise<Uint8Array>;
  move(sourceKey: string, destinationKey: string): Promise<StoredObject>;
  exists(key: string): Promise<boolean>;
  getSignedReadUrl(key: string, expiresInSeconds: number): Promise<string>;
  delete(key: string): Promise<void>;
}
