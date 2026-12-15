# EcoReporte Cuenca

Aplicación móvil hecha con Expo, React Native y TypeScript para registrar reportes ciudadanos por barrio. Guarda las preferencias de cada usuario en `AsyncStorage`, los reportes y sesiones en SQLite (`expo-sqlite`) y el token activo en `expo-secure-store`.

## Cómo ejecutar el proyecto

```bash
npm install
npx expo start
```

## Flujo de autenticación y seguridad

El diagrama está dividido en los cuatro flujos principales implementados en la app (`src/seguridad/`, `src/db/usuarios.ts`, `src/storage/sesion.ts` y `src/context/SesionContext.tsx`).

```mermaid
flowchart TD
    classDef inicio fill:#2B1B4A,stroke:#22D3EE,color:#FFFFFF,stroke-width:2px
    classDef pantalla fill:#EEF2FF,stroke:#3730A3,color:#1E1B4B,stroke-width:1.5px
    classDef decision fill:#F3E8FF,stroke:#6D28D9,color:#2E1065,stroke-width:1.5px
    classDef seguridad fill:#CCFBF1,stroke:#0F766E,color:#134E4A,stroke-width:2px
    classDef error fill:#FEE2E2,stroke:#DC2626,color:#7F1D1D,stroke-width:1.5px

    subgraph Leyenda["Leyenda"]
        direction LR
        K1["Paso de seguridad"]:::seguridad
        K2["Error / Bloqueo"]:::error
        K3{"Decisión"}:::decision
        K4["Pantalla"]:::pantalla
    end

    subgraph F1["1. Abrir la app"]
        direction TB
        A0(["Abrir la app"]):::inicio
        A1{"¿Hay token en SecureStore?"}:::decision
        A2{"¿Sigue vigente en sesiones?"}:::decision
        A3["Borrar token vencido"]:::seguridad
        A_Log["Pantalla de Login"]:::pantalla
        A_Tabs["Pestañas: Reportes y Perfil"]:::pantalla

        A0 --> A1
        A1 -- "No" --> A_Log
        A1 -- "Sí" --> A2
        A2 -- "No" --> A3 --> A_Log
        A2 -- "Sí" --> A_Tabs
    end

    subgraph F2["2. Registro"]
        direction TB
        R0["Pantalla Registro"]:::pantalla
        R1{"¿Campos válidos? (nombre, correo, clave y confirmación)"}:::decision
        R_Err1["Error de validación"]:::error
        R2{"¿Correo ya registrado?"}:::decision
        R_Err2["Error: correo repetido"]:::error
        R3["Generar sal aleatoria (16 B)"]:::seguridad
        R4["Hash SHA-256 con sal (1000x)"]:::seguridad
        R5["Guardar usuario en SQLite"]
        R6["Crear token en sesiones y SecureStore"]:::seguridad
        R_Ok["Pestañas: Reportes y Perfil"]:::pantalla

        R0 --> R1
        R1 -- "No" --> R_Err1
        R1 -- "Sí" --> R2
        R2 -- "Sí" --> R_Err2
        R2 -- "No" --> R3 --> R4 --> R5 --> R6 --> R_Ok
    end

    subgraph F3["3. Inicio de sesión"]
        direction TB
        L0["Pantalla Login"]:::pantalla
        L1{"¿Bloqueo de 30s activo?"}:::decision
        L_ErrBloq["Bloqueado: cuenta regresiva"]:::error
        L2{"¿Correo y clave válidos?"}:::decision
        L_ErrFmt["Error de formato"]:::error
        L3["Buscar usuario por correo"]
        L4["Calcular hash y compararSeguro()"]:::seguridad
        L5{"¿Coincide el hash?"}:::decision
        L6["Crear token en sesiones y SecureStore"]:::seguridad
        L_Ok["Pestañas: Reportes y Perfil"]:::pantalla
        L7["Sumar intento fallido"]:::seguridad
        L8{"¿Llegó a 3 intentos?"}:::decision
        L_ErrGen["Mensaje genérico + intentos restantes"]:::error
        L_ErrLock["Mensaje genérico + Bloqueo 30s"]:::error

        L0 --> L1
        L1 -- "Sí" --> L_ErrBloq
        L1 -- "No" --> L2
        L2 -- "No" --> L_ErrFmt
        L2 -- "Sí" --> L3 --> L4 --> L5
        L5 -- "Sí" --> L6 --> L_Ok
        L5 -- "No" --> L7 --> L8
        L8 -- "No" --> L_ErrGen
        L8 -- "Sí" --> L_ErrLock
    end

    subgraph F4["4. Cierre de sesión"]
        direction TB
        C0["Perfil: pulsar Cerrar sesión"]:::pantalla
        C1["Confirmar cierre"]
        C2["Borrar token de tabla sesiones"]:::seguridad
        C3["Borrar token de SecureStore"]:::seguridad
        C4["Pantalla de Login"]:::pantalla

        C0 --> C1 --> C2 --> C3 --> C4
    end
```

### Controles de seguridad cubiertos

- **Rutas protegidas:** `_layout.tsx` usa `Stack.Protected` para separar `login`/`registro` de `(tabs)` y `reporte/[id]`.
- **Contraseñas:** nunca se guardan en texto plano; se almacena una sal aleatoria y el hash SHA-256 repetido 1000 veces (`src/seguridad/cifrado.ts`), comparado en tiempo constante con `compararSeguro`.
- **Login seguro:** ante cualquier fallo de credenciales se muestra el mismo mensaje genérico (`Correo o contraseña incorrectos.`), y tras 3 intentos fallidos se activa un bloqueo de 30 segundos con cuenta regresiva.
- **Sesiones:** el token de 32 bytes se guarda en `SecureStore` y se valida contra la tabla `sesiones` (vigencia de 7 días). Al cerrar sesión se borra de ambos lugares.
- **Aislamiento de datos:** todas las consultas en `src/db/reportes.ts` filtran por `usuario_id = ?`, por lo que cada usuario solo accede a sus propios reportes.
