package com.pms.common

import com.pms.common.config.JacksonConfig
import org.junit.jupiter.api.Test
import tools.jackson.databind.DatabindException
import tools.jackson.databind.json.JsonMapper
import java.time.LocalDate
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull

class StrictLocalDateDeserializerTest {

    private val mapper = JsonMapper.builder().addModule(JacksonConfig().strictLocalDateModule()).build()

    private fun read(json: String): LocalDate? = mapper.readValue(json, LocalDate::class.java)

    @Test
    fun `yyyy-MM-dd 문자열을 받는다`() {
        assertEquals(LocalDate.of(2026, 10, 23), read("\"2026-10-23\""))
    }

    @Test
    fun `null은 날짜 없음이다`() {
        assertNull(read("null"))
    }

    @Test
    fun `시각, 시간대, 다른 구분자, 빈 문자열, 없는 날짜는 거부한다`() {
        listOf(
            "2026-10-22T15:00:00.000Z",
            "2026-10-23T00:00:00+09:00",
            "2026-10-23T00:00:00",
            "2026/10/23",
            "2026-02-30",
            "",
            "   ",
        ).forEach { value -> assertFailsWith<DatabindException>(value) { read("\"$value\"") } }
    }

    @Test
    fun `문자열이 아닌 값은 거부한다`() {
        listOf("20000", "[2026,10,23]", "true", "{}")
            .forEach { json -> assertFailsWith<DatabindException>(json) { read(json) } }
    }
}
