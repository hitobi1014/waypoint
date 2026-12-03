package com.pms.auth.config

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.context.annotation.Profile

/**
 * 테스트 로그인 관련 빈의 등록 조건.
 * 운영에서는 완전히 꺼야 하므로 local/dev 프로필이면서 설정으로 켠 경우에만 등록한다.
 */
@Target(AnnotationTarget.CLASS)
@Retention(AnnotationRetention.RUNTIME)
@Profile("local", "dev")
@ConditionalOnProperty(prefix = "app.auth.test-login", name = ["enabled"], havingValue = "true")
annotation class TestLoginEnabled
