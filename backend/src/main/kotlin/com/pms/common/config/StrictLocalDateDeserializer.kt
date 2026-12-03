package com.pms.common.config

import tools.jackson.core.JsonParser
import tools.jackson.core.JsonToken
import tools.jackson.databind.DeserializationContext
import tools.jackson.databind.deser.std.StdDeserializer
import java.time.LocalDate
import java.time.format.DateTimeParseException

/**
 * 날짜는 "yyyy-MM-dd" 문자열만 받는다 (null은 날짜 없음).
 *
 * 기본 역직렬화는 "2026-10-22T15:00:00.000Z"에서 시간대 변환 없이 앞의 날짜만 남겨,
 * 한국 시간 10/23이 10/22로 저장된다. 빈 문자열이나 숫자도 받아들이므로 모두 거부한다.
 */
class StrictLocalDateDeserializer : StdDeserializer<LocalDate>(LocalDate::class.java) {

    override fun deserialize(p: JsonParser, ctxt: DeserializationContext): LocalDate {
        if (!p.hasToken(JsonToken.VALUE_STRING)) {
            return ctxt.handleUnexpectedToken(ctxt.constructType(LocalDate::class.java), p) as LocalDate
        }
        val text = p.string
        return try {
            LocalDate.parse(text) // ISO_LOCAL_DATE: 시각이나 시간대가 붙으면 실패한다
        } catch (e: DateTimeParseException) {
            ctxt.handleWeirdStringValue(LocalDate::class.java, text, "yyyy-MM-dd 형식이어야 합니다") as LocalDate
        }
    }
}
