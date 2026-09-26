package com.pms.auth.service

import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest
import org.springframework.security.oauth2.core.user.OAuth2User
import org.springframework.stereotype.Service

@Service
class CustomOAuth2UserService : DefaultOAuth2UserService() {

    override fun loadUser(userRequest: OAuth2UserRequest): OAuth2User {
        val oAuth2User = super.loadUser(userRequest)

        // 추가 처리가 필요하면 여기에서 (예: 사용자 정보 로깅)
        val userId = oAuth2User.getAttribute<Int>("id")
        val username = oAuth2User.getAttribute<String>("login")
        val email = oAuth2User.getAttribute<String>("email")

        println("GitHub 로그인 시도: userId=$userId username=$username, email=$email")

        return oAuth2User
    }
}