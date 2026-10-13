package com.pms.auth.config

import org.slf4j.LoggerFactory
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.web.cors.CorsConfiguration
import org.springframework.web.cors.CorsConfigurationSource
import org.springframework.web.cors.UrlBasedCorsConfigurationSource

@ConfigurationProperties(prefix = "app.cors")
data class CorsProperties(val allowedOrigins: List<String>)

@Configuration
@EnableConfigurationProperties(CorsProperties::class)
class CorsConfig {
    private val logger = LoggerFactory.getLogger(CorsConfig::class.java)

    @Bean
    fun corsConfigurationSource(props: CorsProperties): CorsConfigurationSource {
        logger.info("CORS 정보: ${props.allowedOrigins.joinToString(",")}")
        val config = CorsConfiguration().apply {
            allowedOrigins = props.allowedOrigins
            allowedMethods = listOf("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
            allowedHeaders = listOf("*")
            allowCredentials = true
        }
        return UrlBasedCorsConfigurationSource().apply { registerCorsConfiguration("/**", config) }
    }
}