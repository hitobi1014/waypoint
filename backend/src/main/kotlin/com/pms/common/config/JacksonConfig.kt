package com.pms.common.config

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import tools.jackson.databind.JacksonModule
import tools.jackson.databind.module.SimpleModule
import java.time.LocalDate

@Configuration
class JacksonConfig {

    /** Spring Boot가 JacksonModule 빈을 공용 JsonMapper에 등록한다 */
    @Bean
    fun strictLocalDateModule(): JacksonModule =
        SimpleModule("strictLocalDate").addDeserializer(LocalDate::class.java, StrictLocalDateDeserializer())
}
