package kr.jukka;
import jakarta.persistence.*;
@Entity
@Table(name="watchlist_entries", uniqueConstraints=@UniqueConstraint(columnNames={"owner_id", "stock_code"}))
class WatchlistEntry {
    @Id @Column(length=160) String id;
    @Column(name="owner_id", nullable=false, length=120) String owner;
    @Column(name="stock_code", nullable=false, length=6) String code;
    protected WatchlistEntry() {}
    WatchlistEntry(String owner, String code) { this.id = owner + ":" + code; this.owner = owner; this.code = code; }
}
