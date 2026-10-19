package com.pms.label

import jakarta.persistence.*

@Entity
@Table(name = "labels")
class Label(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(nullable = false, unique = true)
    var name: String,

    @Column(nullable = false)
    var color: String,

    @Column(length = 255)
    var description: String? = null
) {

    fun updateInfo(name: String, color: String, description: String?) {
        this.name = name
        this.color = color
        this.description = description
    }
}
