function blobToImageUrl(blob) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(blob);
        resolve(url);
    });
}