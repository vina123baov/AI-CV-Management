export function notEmpty(str: string | null | undefined): boolean {
    if (str === undefined || str === null || str === "")
        return false;
    return true;
}

export const isEmpty = (str: string | null | undefined): boolean => {
    return !notEmpty(str)
}

export const ignoreWhiteSpace = (str: string | null): string => {
    if (str === null)
        return ""

    str = str.trim()
    str = str.replaceAll(/\s+/g, " ")
    return str;
}
