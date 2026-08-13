import Share from 'react-native-share';
import RNFS from 'react-native-fs';


const detectImageMimeType = (base64) => {
    if (base64.startsWith('/9j/')) return 'image/jpeg';
    if (base64.startsWith('iVBORw0KGgo')) return 'image/png';
    if (base64.startsWith('R0lGOD')) return 'image/gif';
    if (base64.startsWith('UklGR')) return 'image/webp';
    return null;
};

const getMimeType = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    const mimeMap = {
        // Images
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        gif: 'image/gif',
        webp: 'image/webp',
        bmp: 'image/bmp',
        heic: 'image/heic',
        svg: 'image/svg+xml',

        // Audio
        mp3: 'audio/mpeg',
        wav: 'audio/wav',
        m4a: 'audio/mp4',
        aac: 'audio/aac',
        ogg: 'audio/ogg',
        flac: 'audio/flac',
        opus: 'audio/opus',

        // Video
        mp4: 'video/mp4',
        mov: 'video/quicktime',
        avi: 'video/x-msvideo',
        webm: 'video/webm',
        mkv: 'video/x-matroska',
        '3gp': 'video/3gpp',

        // Documents
        pdf: 'application/pdf',
        doc: 'application/msword',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        xls: 'application/vnd.ms-excel',
        xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ppt: 'application/vnd.ms-powerpoint',
        pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        txt: 'text/plain',
        csv: 'text/csv',
        rtf: 'application/rtf',

        // Archives
        zip: 'application/zip',
        rar: 'application/vnd.rar',
        '7z': 'application/x-7z-compressed',
        tar: 'application/x-tar',
        gz: 'application/gzip',
    };
    return mimeMap[ext] || 'application/octet-stream';
};

const getFinalMimeType = (filename, base64) => {
    const imageType = detectImageMimeType(base64);
    return imageType || getMimeType(filename);
};

export async function shareFile(fileUri) {
    try {
        const filePath = fileUri.replace('file://', '');
        const base64Data = await RNFS.readFile(filePath, 'base64');
        await Share.open({
            urls: [`data:${getFinalMimeType(fileUri, base64Data)};base64,${base64Data}`],
            useInternalStorage: true,
            title: "tril",
            // message: "vh",
        });
    } catch(err) {
        console.log(err)
    }
}