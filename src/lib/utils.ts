import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const base64_to_pdf_url = (data: string) => {
    console.log(data)
    if (!data) {
        throw new Error("No data provided for conversion to PDF URL.");
    }

    // Clean the base64 string by removing any invalid characters
    const cleanedBase64String = data./*  */replace(/[\r\n\s]+/g, ""); // Remove newlines and whitespace
    const base64Data = cleanedBase64String.replace(/^data:application\/pdf;base64,/, ""); // Remove any prefix if it exists

    try {
        // Convert the base64 string to binary data
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);

        // Create a blob and return the URL
        const blob = new Blob([byteArray], { type: 'application/pdf' });
        
        
        return URL.createObjectURL(blob);
    } catch (error) {
        console.error("Failed to convert base64 to PDF URL:", error);
        throw error;
    }
};

export function formatDate(date: Date | null): string | null {
    if (!date) return null;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year}, ${hours}:${minutes}`;
}


export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

