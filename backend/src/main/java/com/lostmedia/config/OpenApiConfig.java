package com.lostmedia.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Metadatos de la documentación OpenAPI / Swagger UI.
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI lostMediaOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("LostMedia API")
                        .description("API REST de LostMedia: publicación y recuperación de "
                                + "objetos encontrados. La autenticación se gestiona mediante "
                                + "cookies HttpOnly con tokens JWT.")
                        .version("1.0.0")
                        .contact(new Contact().name("LostMedia"))
                        .license(new License().name("MIT")));
    }
}
