
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { app } from "./config";
import { v4 as uuidv4 } from 'uuid';

const storage = getStorage(app);

export const uploadFileWithProgress = (
    file: File,
    path: string,
    onProgress: (progress: number) => void
): Promise<string> => {
    return new Promise((resolve, reject) => {
        // Create a unique file path to prevent overwrites
        const filePath = `${path}/${uuidv4()}-${file.name}`;
        const storageRef = ref(storage, filePath);
        
        const uploadTask = uploadBytesResumable(storageRef, file);

        uploadTask.on('state_changed',
            (snapshot) => {
                // Calculate and report progress
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                onProgress(progress);
            },
            (error) => {
                // Handle unsuccessful uploads
                console.error("Upload failed:", error);
                switch (error.code) {
                    case 'storage/unauthorized':
                        reject(new Error("You don't have permission to upload files."));
                        break;
                    case 'storage/canceled':
                        reject(new Error("Upload was canceled."));
                        break;
                    case 'storage/unknown':
                        reject(new Error("An unknown error occurred during upload."));
                        break;
                    default:
                         reject(new Error("File upload failed."));
                }
            },
            () => {
                // Handle successful uploads on complete
                getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
                    resolve(downloadURL);
                }).catch(reject);
            }
        );
    });
};
