package com.cinevault.tv

import com.cinevault.tv.data.EmbedParams
import com.cinevault.tv.data.MediaType
import com.cinevault.tv.data.Servers
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ServersTest {
    @Test
    fun `getById falls back to vidcore for unknown id`() {
        val srv = Servers.getById("nonexistent")
        assertEquals("vidcore", srv.id)
    }

    @Test
    fun `builds movie and tv embed URLs correctly`() {
        val vidcore = Servers.getById("vidcore")
        assertEquals(
            "https://vidcore.org/embed/movie/550",
            vidcore.buildUrl(EmbedParams(MediaType.MOVIE, 550L)),
        )
        assertEquals(
            "https://vidcore.org/embed/tv/1396/2/5",
            vidcore.buildUrl(EmbedParams(MediaType.TV, 1396L, season = 2, episode = 5)),
        )
    }

    @Test
    fun `withAutoplayParam appends once`() {
        val first = Servers.withAutoplayParam("https://vidcore.org/embed/movie/550")
        assertTrue(first.endsWith("?autoplay=1"))
        assertEquals(first, Servers.withAutoplayParam(first))
    }
}
