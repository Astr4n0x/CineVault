package com.cinevault.tv

import com.cinevault.tv.data.MediaType
import org.junit.Assert.assertEquals
import org.junit.Test

class ModelsTest {
    @Test
    fun `fromWire maps movie, tv, and anime`() {
        assertEquals(MediaType.MOVIE, MediaType.fromWire("movie"))
        assertEquals(MediaType.TV, MediaType.fromWire("TV"))
        assertEquals(MediaType.ANIME, MediaType.fromWire("anime"))
        assertEquals(MediaType.MOVIE, MediaType.fromWire(null))
    }
}
