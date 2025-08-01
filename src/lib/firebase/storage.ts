
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { app } from "./config";
import { v4 as uuidv4 } from 'uuid';

const storage = getStorage(app);

export const uploadFile = async (file: File, path: string): Promise<string> => {
    const fileRef = ref(storage, `${path}/${uuidv4()}-${file.name}`);
    await uploadBytes(fileRef, file);
    const url = await getDownloadURL(fileRef);
    return url;
};
