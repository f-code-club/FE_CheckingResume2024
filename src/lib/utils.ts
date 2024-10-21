import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const base64_to_pdf_url = (data: string) => {
    if (!data) {
        throw new Error("No data provided for conversion to PDF URL.");
    }

    // Clean the base64 string by removing any invalid characters
    const base64String = data.replace(/[\r\n]+/g, ""); // Remove newlines
    const base64Data = base64String.replace(/^data:application\/pdf;base64,/, ""); // Remove any prefix

    try {
        const bytes = atob(base64Data);
        const byteNumbers = new Uint8Array(bytes.length);

        for (let i = 0; i < bytes.length; i++) {
            byteNumbers[i] = bytes.charCodeAt(i);
        }

        const blob = new Blob([byteNumbers], { type: 'application/pdf' });
        return URL.createObjectURL(blob);
    } catch (error) {
        console.error("Failed to convert base64 to PDF URL:", error);
        throw error;
    }
}
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); };

