import { useEffect, useState } from 'react';

function useLocalStorage(key: string, defaultValue: unknown) {
    const [value, setValue] = useState(() => {
        const v = window.localStorage.getItem(key);

        return v === null? defaultValue : JSON.parse(v);
    })

    useEffect(() => {
        window.localStorage.setItem(
            key, JSON.stringify(value),
        )
    }, [key, value])

    return [value, setValue]
}

export { useLocalStorage }
