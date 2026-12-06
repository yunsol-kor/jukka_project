package kr.jukka;

import java.io.IOException;
import java.util.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
class StockCatalog {
    private final List<Map<String,Object>> stocks;
    StockCatalog(ObjectMapper mapper) throws IOException {
        try (var input = new ClassPathResource("demo-stocks.json").getInputStream()) {
            stocks = mapper.readValue(input, new TypeReference<>() {});
        }
    }
    List<Map<String,Object>> search(String query) {
        String q = query.strip().toLowerCase(Locale.ROOT);
        return stocks.stream().filter(s -> (s.get("name").toString() + s.get("code")).toLowerCase(Locale.ROOT).contains(q)).toList();
    }
    Map<String,Object> detail(String code) {
        var stock = stocks.stream().filter(s -> s.get("code").equals(code)).findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock not found"));
        var result = new LinkedHashMap<>(stock); result.put("isDemo", true); result.put("period", "2024.12"); return result;
    }
}
