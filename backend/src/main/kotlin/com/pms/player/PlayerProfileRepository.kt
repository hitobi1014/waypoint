package com.pms.player

import org.springframework.data.jpa.repository.JpaRepository

interface PlayerProfileRepository : JpaRepository<PlayerProfile, Long>
