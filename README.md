# 🔎 LostMedia

> **Lo perdido puede volver a encontrarse.**

LostMedia es una plataforma web full-stack que conecta a las personas que han **perdido** un objeto con quienes lo han **encontrado**. Funciona como un marketplace, pero en lugar de vender productos, el objetivo es **recuperar objetos y reconectarlos con sus dueños**.

---

## 📑 Índice

1. [Descripción y objetivo](#-descripción-y-objetivo)
2. [Tecnologías](#-tecnologías)
3. [Arquitectura](#-arquitectura)
4. [Estructura de carpetas](#-estructura-de-carpetas)
5. [Requisitos](#-requisitos)
6. [Instalación y arranque con Docker](#-instalación-y-arranque-con-docker)
7. [Variables de entorno](#-variables-de-entorno)
8. [Detener los contenedores y ver logs](#-detener-los-contenedores-y-ver-logs)
9. [Accesos (frontend, backend, Swagger)](#-accesos)
10. [Base de datos](#-base-de-datos)
11. [Funcionamiento de la aplicación](#-funcionamiento-de-la-aplicación)
12. [Principales endpoints de la API](#-principales-endpoints-de-la-api)
13. [Desarrollo sin Docker](#-desarrollo-sin-docker-opcional)
14. [Pruebas / Tests](#-pruebas--tests)
15. [Preparación para despliegue futuro](#-preparación-para-despliegue-futuro)
16. [Estado de verificación](#-estado-de-verificación)

---

## 🎯 Descripción y objetivo

- Una persona que encuentra un objeto publica un anuncio con fotografías, descripción, categoría y la **ubicación aproximada** donde lo halló.
- Cualquiera puede explorar las publicaciones, buscar coincidencias y **contactar** con quien lo encontró mediante mensajería interna.
- Cada usuario dispone de un **perfil** donde gestiona sus publicaciones, su historial de objetos recuperados y sus conversaciones.
- La privacidad es prioritaria: **nunca se exponen domicilios exactos** y se recomienda realizar la entrega en lugares públicos.

---

## 🧰 Tecnologías

### Frontend
- **Angular 18** (componentes *standalone*, arquitectura por *features*)
- **TypeScript**, **SCSS**
- **Angular Router** (con *lazy loading*) y **Reactive Forms**
- **Guards** e **Interceptors** funcionales
- Gestión de estado con **Signals**
- Diseño **responsive** (ordenador, tablet y móvil)

### Backend
- **Java 21** + **Spring Boot 3.3**
- **Spring Security** + **JWT** (cookies HttpOnly) + **BCrypt**
- **Spring Data JPA** (Hibernate)
- **Bean Validation** (Jakarta Validation)
- **API REST** documentada con **OpenAPI / Swagger UI**
- Arquitectura por capas y gestión global de excepciones

### Base de datos e infraestructura
- **PostgreSQL 16**
- **Flyway** para las migraciones
- **Docker** y **Docker Compose**
- **Nginx** como servidor del frontend y *reverse proxy* de la API

---

## 🏛 Arquitectura

```
Navegador
   │  (HTTP, mismo origen)
   ▼
┌─────────────────────────┐        ┌──────────────────────────┐        ┌───────────────┐
│  Frontend (Nginx)       │  /api  │  Backend (Spring Boot)   │  JDBC  │  PostgreSQL   │
│  Angular SPA            ├───────►│  API REST + Seguridad    ├───────►│  Base de datos│
│  sirve estáticos + proxy│        │  JWT en cookie HttpOnly  │        │  (Flyway)     │
└─────────────────────────┘        └───────────┬──────────────┘        └───────────────┘
                                               │ Volumen
                                               ▼
                                     Imágenes en disco
                                     (volumen Docker)
```

Puntos clave de diseño:

- **Mismo origen**: el navegador solo habla con Nginx. Las llamadas a `/api` se reenvían al backend dentro de la red interna de Docker. Así las **cookies HttpOnly** funcionan de forma segura y el frontend **nunca** depende de `localhost:8080`.
- **Autenticación por cookies**: el token JWT de acceso y el de refresco viajan en cookies `HttpOnly` (no accesibles desde JavaScript), con `SameSite=Lax` y `Secure` configurable para producción.
- **Almacenamiento de imágenes**: se guardan en disco (volumen persistente), no como Base64 en la base de datos. La capa `StorageService` está abstraída para poder migrar a S3 en el futuro.

---

## 📁 Estructura de carpetas

```
ProyectoLostMedia/
├── docker-compose.yml          # Orquestación de los 3 servicios
├── .env.example                # Plantilla de variables de entorno
├── README.md
│
├── backend/                    # API REST (Spring Boot)
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/lostmedia/
│       │   ├── config/         # Propiedades, OpenAPI
│       │   ├── domain/         # Entidades JPA y enums
│       │   ├── dto/            # DTOs de petición y respuesta
│       │   ├── exception/      # Excepciones + handler global
│       │   ├── mapper/         # Conversión entidad ↔ DTO
│       │   ├── repository/     # Spring Data + Specifications
│       │   ├── security/       # JWT, filtros, SecurityConfig
│       │   ├── service/        # Lógica de negocio
│       │   ├── storage/        # Almacenamiento de archivos
│       │   ├── validation/     # Validadores personalizados
│       │   └── web/            # Controladores REST
│       └── resources/
│           ├── application.yml
│           └── db/migration/   # Migraciones Flyway (V1__...)
│
└── frontend/                   # SPA (Angular)
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    └── src/app/
        ├── core/               # servicios, modelos, guards, interceptors
        ├── shared/             # componentes reutilizables (navbar, card…)
        └── features/           # auth, home, item-detail, item-form,
                                #   profile, messages, not-found
```

---

## ✅ Requisitos

Para la ejecución con Docker **solo necesitas**:

- [Docker](https://www.docker.com/) 24+ y Docker Compose v2.

Para desarrollo local sin Docker (opcional): Java 21, Maven 3.9+, Node 20+ y PostgreSQL 16.

---

## 🚀 Instalación y arranque con Docker

1. **Clona o copia el proyecto** y entra en la carpeta raíz.

2. **Crea tu archivo `.env`** a partir de la plantilla:

   ```bash
   cp .env.example .env        # Linux / macOS
   copy .env.example .env      # Windows (cmd)
   ```

   Edita `.env` y, como mínimo, cambia `DB_PASSWORD` y `JWT_SECRET`.
   > También puedes arrancar sin `.env`: el `docker-compose.yml` incluye valores por defecto para desarrollo.

3. **Arranca todo el proyecto** desde la raíz:

   ```bash
   docker compose up --build
   ```

   Esto construye y levanta automáticamente:
   - `db` → PostgreSQL
   - `backend` → Spring Boot (aplica las migraciones Flyway al arrancar)
   - `frontend` → Angular servido por Nginx

4. Cuando los contenedores estén listos, abre **http://localhost:8081**.

La primera construcción descarga dependencias y puede tardar varios minutos. Las siguientes son mucho más rápidas gracias al cacheo de capas.

---

## 🔐 Variables de entorno

Todas se definen en `.env` (ver `.env.example`):

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | Credenciales de PostgreSQL | `lostmedia` |
| `DB_PORT` | Puerto de la BD publicado en el host | `5432` |
| `FRONTEND_PORT` | Puerto del frontend en el host | `8081` |
| `BACKEND_PORT` | Puerto del backend en el host | `8080` |
| `SPRING_PROFILES_ACTIVE` | Perfil de Spring (`dev`/`prod`) | `prod` |
| `JWT_SECRET` | Clave de firma JWT (**mín. 32 caracteres**) | *(cámbialo)* |
| `JWT_ACCESS_TTL` | Caducidad del token de acceso (s) | `3600` |
| `JWT_REFRESH_TTL` | Caducidad del token de refresco (s) | `604800` |
| `COOKIE_SECURE` | `true` en producción con HTTPS | `false` |
| `COOKIE_SAME_SITE` | Política SameSite | `Lax` |
| `CORS_ALLOWED_ORIGINS` | Orígenes permitidos (coma) | `http://localhost:8081,http://localhost` |

> **Seguridad:** el archivo `.env` real está en `.gitignore` y nunca debe subirse al repositorio. No contiene secretos reales de ejemplo.

---

## 🛑 Detener los contenedores y ver logs

```bash
# Detener y eliminar los contenedores (los datos SE CONSERVAN en los volúmenes)
docker compose down

# Detener sin eliminar (pausa rápida)
docker compose stop

# Ver logs de todos los servicios en tiempo real
docker compose logs -f

# Ver logs de un servicio concreto
docker compose logs -f backend

# ⚠️ Eliminar TAMBIÉN los datos (base de datos e imágenes). Solo si quieres empezar de cero:
docker compose down -v
```

> Un `docker compose down` **no borra** la base de datos: los datos viven en los volúmenes `lostmedia_db_data` y `lostmedia_uploads_data` y persisten entre reinicios. Solo se eliminan con el flag `-v`.

---

## 🌐 Accesos

| Servicio | URL |
|---|---|
| **Frontend (aplicación)** | http://localhost:8081 |
| **Backend (API REST)** | http://localhost:8080/api |
| **Swagger UI** | http://localhost:8080/api/swagger-ui.html |
| **OpenAPI JSON** | http://localhost:8080/api/v3/api-docs |
| **Health check** | http://localhost:8080/api/actuator/health |

---

## 🗄 Base de datos

Modelo relacional (PostgreSQL), creado por **Flyway** (`backend/src/main/resources/db/migration/V1__init_schema.sql`):

| Tabla | Descripción | Relaciones |
|---|---|---|
| `users` | Usuarios registrados | 1 : N con `found_items` |
| `found_items` | Publicaciones de objetos encontrados | N : 1 con `users`; 1 : N con `item_images` |
| `item_images` | Imágenes de cada publicación | N : 1 con `found_items` |
| `conversations` | Conversaciones vinculadas a un objeto y a dos usuarios | N : 1 con `found_items` y `users` |
| `messages` | Mensajes de cada conversación | N : 1 con `conversations` y `users` |

Las **categorías** y los **estados** se gestionan como enumerados (`ItemCategory`, `ItemStatus`) y se exponen vía API en `/api/catalog`. Se definen claves foráneas con `ON DELETE CASCADE`, índices para los filtros (categoría, ciudad, provincia, estado, fecha) y restricciones de unicidad (email, usuario, una conversación por objeto e interesado).

**Estados de una publicación:** `AVAILABLE` (Disponible), `IN_RECOVERY` (En proceso de recuperación), `RECOVERED` (Recuperado), `ARCHIVED` (Archivado). Por defecto, el catálogo público muestra las publicaciones no archivadas; los objetos recuperados siguen siendo visibles pero claramente identificados.

---

## 🧭 Funcionamiento de la aplicación

### Registro e inicio de sesión
- Registro con nombre visible, nombre de usuario (único), correo (único) y contraseña con confirmación. La contraseña se almacena con **BCrypt**.
- Inicio de sesión con correo y contraseña. El backend responde con **cookies HttpOnly** (`access_token` y `refresh_token`); el frontend renueva el acceso automáticamente cuando caduca.
- La API **nunca** devuelve contraseñas ni sus hashes.

### Publicaciones
- Un usuario autenticado publica un objeto con título, descripción, categoría, ubicación aproximada, ciudad, provincia, fecha de hallazgo y de 1 a 6 imágenes (con previsualización y posibilidad de eliminarlas antes de publicar).
- Las imágenes se guardan en disco (volumen) y se sirven por `/api/files/{archivo}`.
- CRUD completo: crear, consultar, consultar por id, editar, eliminar y cambiar de estado. Solo el **propietario** puede modificar o eliminar su publicación.

### Exploración y filtros
- Búsqueda por palabra clave (título y descripción), y filtros por categoría, ciudad, provincia y estado, **combinables** y con **paginación real** en el backend. Los filtros se reflejan en la URL (son compartibles).

### Mensajería
- Botón **"Contactar"** en cada publicación: abre una conversación vinculada al objeto. No se permite contactar con uno mismo ni leer conversaciones ajenas.
- Los mensajes se guardan en la base de datos; hay indicador de **no leídos** en la barra de navegación y en cada conversación. La arquitectura permite añadir WebSockets en el futuro sin rediseñar.

### Perfil
- Cabecera con avatar, nombre, fecha de registro, biografía y estadísticas.
- Apartados: **Mis publicaciones** (con gestión y cambio de estado), **Recuperados**, **Mensajes** y **Configuración** (editar perfil, cambiar contraseña, cambiar avatar y eliminar cuenta).

---

## 🔗 Principales endpoints de la API

> Base: `http://localhost:8080/api` · Documentación interactiva en **Swagger UI**.

### Autenticación — `/auth`
| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `POST` | `/auth/register` | Registrar cuenta | ❌ |
| `POST` | `/auth/login` | Iniciar sesión | ❌ |
| `POST` | `/auth/refresh` | Renovar el token de acceso | 🍪 refresh |
| `POST` | `/auth/logout` | Cerrar sesión | ❌ |
| `GET`  | `/auth/me` | Usuario autenticado | ✅ |

### Publicaciones — `/items`
| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/items` | Buscar/filtrar (paginado): `keyword, category, city, province, status, page, size, sort` | ❌ |
| `GET` | `/items/{id}` | Detalle | ❌ |
| `GET` | `/items/{id}/related` | Objetos relacionados (misma ciudad) | ❌ |
| `POST` | `/items` | Crear (multipart: `data` + `images`) | ✅ |
| `PUT` | `/items/{id}` | Editar | ✅ propietario |
| `PATCH` | `/items/{id}/status` | Cambiar estado | ✅ propietario |
| `DELETE` | `/items/{id}` | Eliminar | ✅ propietario |
| `POST` | `/items/{id}/images` | Añadir imágenes | ✅ propietario |
| `DELETE` | `/items/{id}/images/{imageId}` | Eliminar una imagen | ✅ propietario |

### Usuarios — `/users`
| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/users/me` | Mi perfil | ✅ |
| `PUT` | `/users/me` | Editar perfil | ✅ |
| `POST` | `/users/me/password` | Cambiar contraseña | ✅ |
| `POST` | `/users/me/avatar` | Cambiar avatar (multipart) | ✅ |
| `GET` | `/users/me/items` | Mis publicaciones (filtrable por estado) | ✅ |
| `DELETE` | `/users/me` | Eliminar cuenta | ✅ |
| `GET` | `/users/{id}/public` | Perfil público | ❌ |
| `GET` | `/users/{id}/items` | Publicaciones de un usuario | ❌ |

### Mensajería — `/conversations`
| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `POST` | `/conversations` | Iniciar/continuar conversación (`itemId`, `message`) | ✅ |
| `GET` | `/conversations` | Mis conversaciones | ✅ |
| `GET` | `/conversations/unread-count` | Nº de mensajes sin leer | ✅ |
| `GET` | `/conversations/{id}` | Detalle + marcar como leídos | ✅ participante |
| `POST` | `/conversations/{id}/messages` | Enviar mensaje | ✅ participante |

### Catálogo y archivos
| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/catalog/categories` | Lista de categorías |
| `GET` | `/catalog/statuses` | Lista de estados |
| `GET` | `/files/{archivo}` | Servir imagen |

---

## 💻 Desarrollo sin Docker (opcional)

**Base de datos:** levanta solo PostgreSQL con Docker:
```bash
docker compose up -d db
```

**Backend** (necesita Java 21 y Maven):
```bash
cd backend
# Variables mínimas (ejemplo en bash)
export DB_URL=jdbc:postgresql://localhost:5432/lostmedia
export DB_USER=lostmedia DB_PASSWORD=lostmedia
export JWT_SECRET=una-clave-de-desarrollo-de-al-menos-32-caracteres
./mvnw spring-boot:run        # o: mvn spring-boot:run
```
La API quedará en `http://localhost:8080/api`.

**Frontend** (necesita Node 20+):
```bash
cd frontend
npm install
npm start      # ng serve con proxy a localhost:8080
```
La app de desarrollo quedará en `http://localhost:4200` (el `proxy.conf.json` redirige `/api` al backend, manteniendo el mismo origen).

---

## 🧪 Pruebas / Tests

### Backend (JUnit 5 + Mockito)
```bash
cd backend
./mvnw test        # o: mvn test
```
Incluye pruebas de:
- **Autenticación** (`AuthServiceTest`): registro correcto, hash de contraseña y conflictos por email/usuario duplicados.
- **JWT** (`JwtServiceTest`): generación y validación de tokens, rechazo de tipo/token inválido.
- **Permisos** (`FoundItemServicePermissionTest`): solo el propietario puede gestionar su publicación (403 en caso contrario).

### Frontend (Jasmine + Karma)
```bash
cd frontend
npm test
```
Incluye pruebas de `ToastService` y del `StatusBadgeComponent`.

---

## 🚢 Preparación para despliegue futuro

El proyecto está pensado para desplegarse en un VPS o cualquier servidor con Docker:

- **Configuración por variables de entorno** y separación `dev` / `prod` (`application-prod.yml`).
- **Persistencia** de base de datos e imágenes mediante volúmenes.
- **Seguridad de producción:** define un `JWT_SECRET` fuerte, `COOKIE_SECURE=true` (HTTPS) y `CORS_ALLOWED_ORIGINS` con tu dominio real.
- **HTTPS con proxy inverso:** coloca un **Nginx** o **Caddy** delante que termine TLS y reenvíe al servicio `frontend`. Al compartir origen, no se requieren cambios en el código del cliente.
- **Healthchecks** definidos para `db` y `backend`, útiles para orquestadores.
- **Logs** accesibles con `docker compose logs`.

> No es necesario contratar ningún servidor ahora: la estructura ya queda lista para ello.

---

## 🔎 Estado de verificación

El proyecto se ha **construido y probado de extremo a extremo** con Docker. Verificado:

- ✅ `docker compose build`: se construyen las imágenes de backend (Maven *package*) y frontend (`ng build`).
- ✅ Compilación de **Angular** sin errores (bundle de producción generado) y de **Spring Boot**.
- ✅ **Tests del backend**: `Tests run: 8, Failures: 0, Errors: 0` (autenticación, JWT y permisos).
- ✅ Arranque completo: PostgreSQL *healthy* → migraciones **Flyway** aplicadas → backend *healthy* → frontend sirviendo.
- ✅ Flujo real probado vía API: **registro**, **login** (cookies HttpOnly), `GET /auth/me`, **crear publicación con imagen** (multipart, archivo guardado en disco), **listado** y **detalle**, **mensajería** entre dos usuarios con contador de no leídos, y **control de permisos** (un usuario ajeno recibe **403** al intentar borrar una publicación).
- ✅ **Frontend + proxy Nginx**: sirve la SPA y reenvía `/api` (incluidas las imágenes `/api/files/...`).
- ✅ **Persistencia**: tras reiniciar el contenedor del backend, las publicaciones se conservan (volúmenes Docker).

> ⚠️ **Nota sobre puertos:** si al arrancar ves un error como *"ports are not available: ... 8080"*, significa que ese puerto ya está ocupado en tu equipo. Cambia `BACKEND_PORT` / `FRONTEND_PORT` / `DB_PORT` en tu `.env` (p. ej. `BACKEND_PORT=18080`, `FRONTEND_PORT=18081`) y vuelve a ejecutar `docker compose up --build`.

Si algún contenedor no arranca, revisa los logs:
```bash
docker compose logs -f backend
docker compose logs -f db
```
