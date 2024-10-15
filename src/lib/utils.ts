import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const base64_to_pdf_url = (data: string) => {
    const bytes = atob(data);
    const blob = new Blob([Uint8Array.from(bytes, (m) => m.codePointAt(0))], {
        type: 'application/pdf',
    });
    return URL.createObjectURL(blob);
};

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
