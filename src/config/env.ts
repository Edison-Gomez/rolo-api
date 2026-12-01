import dotenv from "dotenv";

dotenv.config();

const required = (name: string): string => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Falta la variable de entorno requerida: ${name}`);
    }
    return value;
};

export const env = {
    port: Number(process.env.PORT) || 3000,
    // En Render (variable RENDER) se trabaja como producción aunque no se defina NODE_ENV.
    nodeEnv: process.env.NODE_ENV || (process.env.RENDER ? "production" : "development"),
    mongoUri: required("MONGO_URI"),
    mongoDBName: process.env.MONGO_DB_NAME || "app",
    // Secreto con el que se firman los tokens de sesión (JWT). Debe ser largo y privado.
    jwtSecret: required("JWT_SECRET"),
    // Cuánto dura una sesión antes de tener que volver a iniciar sesión.
    jwtExpira: process.env.JWT_EXPIRA || "30d",
};
