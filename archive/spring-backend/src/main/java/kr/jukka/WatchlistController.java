package kr.jukka;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/me/watchlist")
class WatchlistController {
    private final WatchlistRepository repository;
    private final StockCatalog catalog;
    WatchlistController(WatchlistRepository repository, StockCatalog catalog) { this.repository=repository; this.catalog=catalog; }
    @GetMapping List<String> list(@AuthenticationPrincipal Jwt jwt) { return repository.findByOwnerOrderByCode(jwt.getSubject()).stream().map(e -> e.code).toList(); }
    @PutMapping("/{code}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void add(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) { catalog.detail(code); repository.save(new WatchlistEntry(jwt.getSubject(), code)); }
    @DeleteMapping("/{code}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) { repository.deleteById(jwt.getSubject() + ":" + code); }
}
