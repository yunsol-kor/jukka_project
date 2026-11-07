package kr.jukka;
import jakarta.persistence.*;
@Entity @Table(name="accounts")
class Account {
    @Id @Column(length=36) String id;
    @Column(nullable=false, unique=true, length=254) String email;
    @Column(name="password_hash", nullable=false, length=100) String passwordHash;
    protected Account() {}
    Account(String id,String email,String passwordHash) { this.id=id; this.email=email; this.passwordHash=passwordHash; }
}
