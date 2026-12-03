package com.pms.common.config

import io.swagger.v3.oas.models.OpenAPI
import io.swagger.v3.oas.models.info.Info
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.context.annotation.Profile

@Configuration
@Profile("local", "dev")
class SwaggerConfig {

    @Bean
    fun openAPI(): OpenAPI =
        OpenAPI()
            .info(
                Info()
                    .title("PMS API Documentation")
                    .description("개인용 Project Management System API. 세션 인증: POST /api/auth/test-login 호출 후 다른 API를 사용합니다.")
                    .version("v1.0.0")
            )
}
