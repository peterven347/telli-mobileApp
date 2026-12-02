import RNFS from "react-native-fs"

export const deleteLocalFiles = async (filePaths = []) => {
    const paths = Array.isArray(filePaths) ? filePaths : [filePaths];

    await Promise.all(
        paths.map(async (filePath) => {
            try {
                const cleanPath = filePath.replace('file://', '');
                const fileExists = await RNFS.exists(cleanPath);
                if (fileExists) {
                    await RNFS.unlink(cleanPath);
                }
            } catch (error) {
                console.log(`Error deleting local copy (${filePath}):`, error);
            }
        })
    );
};