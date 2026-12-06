package kr.jukka;
import java.util.*;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api")
class StockController {
    private final StockCatalog catalog;
    StockController(StockCatalog catalog) { this.catalog = catalog; }
    @GetMapping("/health") Map<String,String> health() { return Map.of("status", "ok", "dataMode", "demo"); }
    @GetMapping("/stocks") List<Map<String,Object>> search(@RequestParam(defaultValue="") String q) { return catalog.search(q); }
    @GetMapping("/stocks/{code}") Map<String,Object> detail(@PathVariable String code) { return catalog.detail(code); }
}
