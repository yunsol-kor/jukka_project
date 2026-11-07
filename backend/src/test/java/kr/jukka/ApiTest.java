package kr.jukka;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;

@SpringBootTest(properties = {
    "spring.profiles.active=demo",
    "app.jwt.secret=test-only-signing-secret-at-least-32-bytes-long"
})
@AutoConfigureMockMvc
class ApiTest {
    @Autowired MockMvc mvc;

    @Test void searchesStocksByCodeWithoutAuthentication() throws Exception {
        mvc.perform(get("/api/stocks").param("q", "000660"))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].name").value("SK하이닉스"));
    }
    @Test void unknownStockReturns404() throws Exception {
        mvc.perform(get("/api/stocks/999999")).andExpect(status().isNotFound());
    }
    @Test void detailDisclosesDemoDataAndFinancialPeriod() throws Exception {
        mvc.perform(get("/api/stocks/005930"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.isDemo").value(true))
            .andExpect(jsonPath("$.period").value("2024.12"));
    }
    @Test void watchlistRequiresAuthentication() throws Exception {
        mvc.perform(get("/api/me/watchlist")).andExpect(status().isUnauthorized());
    }
    @Test void authenticatedWatchlistIsIsolatedByUser() throws Exception {
        mvc.perform(put("/api/me/watchlist/005930").with(jwt().jwt(j -> j.subject("alice"))))
            .andExpect(status().isNoContent());
        mvc.perform(get("/api/me/watchlist").with(jwt().jwt(j -> j.subject("alice"))))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0]").value("005930"));
        mvc.perform(get("/api/me/watchlist").with(jwt().jwt(j -> j.subject("bob"))))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
    }
    @Test void malformedTokenIsRejected() throws Exception {
        mvc.perform(get("/api/me/watchlist").header("Authorization", "Bearer invalid-token"))
            .andExpect(status().isUnauthorized());
    }
}
