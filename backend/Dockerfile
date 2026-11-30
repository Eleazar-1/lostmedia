# ---------- Etapa de construcción ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Cacheamos las dependencias primero
COPY pom.xml .
RUN mvn -q -B dependency:go-offline

# Compilamos y empaquetamos (los tests se ejecutan en CI, no en la imagen)
COPY src ./src
RUN mvn -q -B clean package -DskipTests

# ---------- Etapa de ejecución ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

# curl para los healthchecks + usuario sin privilegios
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system lostmedia && useradd --system --gid lostmedia lostmedia

COPY --from=build /app/target/lostmedia-backend.jar app.jar

# Carpeta de imágenes (se montará como volumen)
RUN mkdir -p /app/data/uploads && chown -R lostmedia:lostmedia /app
USER lostmedia

EXPOSE 8080
ENV JAVA_OPTS=""

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
