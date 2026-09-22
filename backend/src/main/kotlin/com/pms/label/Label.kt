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
    var color: String
) {

    fun updateInfo(name: String, color: String) {
        this.name = name
        this.color = color
    }
}