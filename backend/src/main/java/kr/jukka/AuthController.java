package kr.jukka;

import java.time.Instant;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController @RequestMapping("/api/auth")
class AuthController {
    record Credentials(@NotBlank @Email @Size(max=254) String email, @NotBlank @Size(min=8,max=64) String password) {}
    record Token(String accessToken, String tokenType, long expiresIn) {}
    private final AccountRepository accounts; private final PasswordEncoder passwords; private final JwtEncoder encoder;
    AuthController(AccountRepository accounts, PasswordEncoder passwords, JwtEncoder encoder) { this.accounts=accounts; this.passwords=passwords; this.encoder=encoder; }
    @PostMapping("/register") @ResponseStatus(HttpStatus.CREATED)
    Token register(@Valid @RequestBody Credentials credentials) {
        var email=credentials.email().strip().toLowerCase(Locale.ROOT);
        var account=new Account(UUID.randomUUID().toString(),email,passwords.encode(credentials.password()));
        try { accounts.saveAndFlush(account); } catch(DataIntegrityViolationException e) { throw new ResponseStatusException(HttpStatus.CONFLICT,"Registration unavailable"); }
        return issue(account);
    }
    @PostMapping("/login") Token login(@Valid @RequestBody Credentials credentials) {
        var account=accounts.findByEmail(credentials.email().strip().toLowerCase(Locale.ROOT))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid credentials"));
        if (!passwords.matches(credentials.password(),account.passwordHash)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid credentials");
        return issue(account);
    }
    private Token issue(Account account) {
        var now=Instant.now();
        var claims=JwtClaimsSet.builder().issuer("jukka").subject(account.id).issuedAt(now).expiresAt(now.plusSeconds(900)).build();
        var params=JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),claims);
        return new Token(encoder.encode(params).getTokenValue(),"Bearer",900);
    }
}
