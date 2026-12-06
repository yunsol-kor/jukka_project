package kr.jukka;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
interface WatchlistRepository extends JpaRepository<WatchlistEntry,String> {
    List<WatchlistEntry> findByOwnerOrderByCode(String owner);
}
