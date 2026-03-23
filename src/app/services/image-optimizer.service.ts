import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ImageOptimizerService {
  /**
   * Reads an image File and returns a compressed data URL (WebP format).
   * @param file The original image file
   * @param maxWidth Max width in pixels
   * @param maxHeight Max height in pixels 
   * @param quality Image quality 0 to 1
   */
  async compressFile(file: File, maxWidth = 1024, maxHeight = 1024, quality = 0.7): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        this.compressDataUrl(dataUrl, maxWidth, maxHeight, quality)
          .then(resolve)
          .catch(reject);
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Compresses an existing data URL using HTML5 Canvas.
   */
  private async compressDataUrl(dataUrl: string, maxWidth: number, maxHeight: number, quality: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          // Fallback to original if canvas fails
          resolve(dataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        
        // Use webp for better compression, fallback to jpeg
        let compressed = canvas.toDataURL('image/webp', quality);
        if (compressed.startsWith('data:image/png')) { 
          // Browser doesn't support webp encoding
          compressed = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(compressed);
      };
      img.src = dataUrl;
    });
  }
}
