package com.lostmedia.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Habilita las propiedades de configuración tipadas de la aplicación.
 */
@Configuration
@EnableConfigurationProperties({
        StorageProperties.class,
        SecurityProperties.class,
        CorsProperties.class
})
public class AppConfig {
}
