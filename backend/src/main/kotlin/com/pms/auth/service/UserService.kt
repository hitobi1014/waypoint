package com.pms.auth.service

import com.pms.auth.dto.MeResponse
import com.pms.auth.repository.UserRepository
import com.pms.common.exception.UnauthorizedException
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional(readOnly = true)
class UserService(
    private val userRepository: UserRepository,
) {
    fun getMe(userId: Long): MeResponse {
        // 세션은 남아 있는데 사용자가 삭제된 경우
        val user = userRepository.findByIdOrNull(userId) ?: throw UnauthorizedException()
        return MeResponse.from(user)
    }
}
