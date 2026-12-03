package com.pms.auth.config

import org.springframework.boot.context.properties.ConfigurationProperties

/** OAuth 결과를 돌려보낼 프론트 주소 (끝 '/' 없음) */
@ConfigurationProperties(prefix = "app.frontend")
data class FrontendProperties(val url: String)
