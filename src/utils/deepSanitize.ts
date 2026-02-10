export const deepSanitize = (obj: any): any => {
    if (typeof obj === "string") {
      return obj.replace(/\u0000/g, "").trim();
    }
    if (Array.isArray(obj)) {
      return obj.map(deepSanitize);
    }
    if (typeof obj === "object" && obj !== null) {
      return Object.fromEntries(
        Object.entries(obj).map(([k, v]) => [k, deepSanitize(v)])
      );
    }
    return obj;
  };