package com.cineseat.auth.service;
import com.cineseat.auth.dto.AuthDtos.*;import com.cineseat.auth.model.*;import com.cineseat.auth.repository.*;
import org.springframework.beans.factory.annotation.Value;import org.springframework.mail.SimpleMailMessage;import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;import org.springframework.stereotype.Service;import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.MediaType;import org.springframework.web.client.RestClient;
import java.security.MessageDigest;import java.security.SecureRandom;import java.time.Instant;import java.util.*;
@Service public class AuthService{
private final UserRepository users;private final OtpRepository otps;private final RefreshTokenRepository refresh;
private final PasswordEncoder encoder;private final JwtService jwt;private final JavaMailSender mail;
private final String mailUser;private final String resendKey;private final String resendFrom;private final SecureRandom random=new SecureRandom();
public AuthService(UserRepository u,OtpRepository o,RefreshTokenRepository r,PasswordEncoder e,JwtService j,JavaMailSender m,@Value("${spring.mail.username:}")String mailUser,@Value("${RESEND_API_KEY:}")String resendKey,@Value("${RESEND_FROM:CineSeat <onboarding@resend.dev>}")String resendFrom){users=u;otps=o;refresh=r;encoder=e;jwt=j;mail=m;this.mailUser=mailUser;this.resendKey=resendKey;this.resendFrom=resendFrom;}
@Transactional public AuthResponse register(RegisterRequest req){
 String cleanName=req.name().trim();
 String cleanEmail=req.email().trim().toLowerCase();
 String cleanMobile=req.mobile()==null?"":req.mobile().trim();
 if(users.existsByEmailIgnoreCase(cleanEmail)) throw new IllegalArgumentException("An account with this email already exists.");
 if(!cleanMobile.isEmpty()&&users.existsByMobile(cleanMobile)) throw new IllegalArgumentException("An account with this mobile number already exists.");
 if(users.existsByNameIgnoreCase(cleanName)) throw new IllegalArgumentException("An account with this name already exists.");
 AppUser u=new AppUser();u.name=cleanName;u.email=cleanEmail;u.mobile=cleanMobile;u.passwordHash=encoder.encode(req.password());u.emailVerified=true;users.save(u);
 return issue(u);}
@Transactional public AuthResponse login(LoginRequest req){
 AppUser u=users.findByEmailIgnoreCase(req.email().trim()).orElseThrow(()->new IllegalArgumentException("No account found with this email address."));
 if(!encoder.matches(req.password(),u.passwordHash)) throw new IllegalArgumentException("Wrong password. Please try again.");
 return issue(u);}
@Transactional public AuthResponse verifyOtp(OtpRequest req){
 OtpCode o=otps.findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(req.email()).orElseThrow(()->new IllegalArgumentException("Verification code not found. Request a new code."));
 if(o.expiresAt.isBefore(Instant.now())) throw new IllegalArgumentException("Verification code expired. Request a new code.");
 if(o.attempts>=5) throw new IllegalArgumentException("Too many attempts. Request a new code.");
 o.attempts++;
 if(!encoder.matches(req.code(),o.codeHash)){otps.save(o);throw new IllegalArgumentException("Incorrect verification code.");}
 o.used=true;otps.save(o);
 AppUser u=users.findByEmailIgnoreCase(req.email()).orElseThrow();u.emailVerified=true;users.save(u);return issue(u);}
@Transactional public Map<String,String> resend(EmailRequest req){sendOtp(req.email().toLowerCase());return Map.of("message","Verification code sent.");}
@Transactional public Map<String,String> forgot(EmailRequest req){
 // Always return the same message to avoid revealing whether an account exists.
 users.findByEmailIgnoreCase(req.email()).ifPresent(u->sendOtp(u.email,"Your CineSeat password reset code"));
 return Map.of("message","If an account exists for this email, a 6-digit reset code has been sent.");}
@Transactional public Map<String,String> resetPassword(ResetPasswordRequest req){
 OtpCode o=otps.findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(req.email()).orElseThrow(()->new IllegalArgumentException("Reset code not found. Request a new code."));
 if(o.expiresAt.isBefore(Instant.now())) throw new IllegalArgumentException("Reset code expired. Request a new code.");
 if(o.attempts>=5) throw new IllegalArgumentException("Too many attempts. Request a new code.");
 o.attempts++;
 if(!encoder.matches(req.code(),o.codeHash)){otps.save(o);throw new IllegalArgumentException("Incorrect reset code.");}
 o.used=true;otps.save(o);
 AppUser u=users.findByEmailIgnoreCase(req.email()).orElseThrow(()->new IllegalArgumentException("Account not found."));
 u.passwordHash=encoder.encode(req.newPassword());
 u.emailVerified=true;
 users.save(u);
 return Map.of("message","Password updated successfully. You can now sign in.");}
public List<UserView> listUsers(){
 return users.findAll().stream().map(u->new UserView(u.id,u.name,u.email,u.mobile,u.role)).toList();}
private AuthResponse issue(AppUser u){
 String raw=UUID.randomUUID()+"."+UUID.randomUUID();RefreshToken t=new RefreshToken();t.userId=u.id;t.tokenHash=sha(raw);t.expiresAt=Instant.now().plusSeconds(30L*24*3600);refresh.save(t);
 return new AuthResponse(jwt.accessToken(u),raw,new UserView(u.id,u.name,u.email,u.mobile,u.role));}
private void sendOtp(String email){sendOtp(email,"Your CineSeat verification code");}
private void sendOtp(String email,String subject){
 String code=String.format("%06d",random.nextInt(1_000_000));
 OtpCode o=new OtpCode();o.email=email.toLowerCase();o.codeHash=encoder.encode(code);o.expiresAt=Instant.now().plusSeconds(300);otps.save(o);
 System.out.println("[CineSeat] OTP for "+email+" ("+subject+"): "+code);
 String text="Your CineSeat code is "+code+". It expires in 5 minutes.";
 if(resendKey!=null&&!resendKey.isBlank()){
  new Thread(()->{
   try{
    RestClient.create().post()
     .uri("https://api.resend.com/emails")
     .header("Authorization","Bearer "+resendKey)
     .contentType(MediaType.APPLICATION_JSON)
     .body(Map.of("from",resendFrom,"to",List.of(email),"subject",subject,"text",text))
     .retrieve().toBodilessEntity();
    System.out.println("[CineSeat] Sent email via Resend to "+email);
   }catch(Exception ex){
    System.out.println("[CineSeat] Resend failed: "+ex.getMessage());
   }
  }).start();
 } else if(mailUser!=null&&!mailUser.isBlank()){
  new Thread(()->{
   try{
    SimpleMailMessage m=new SimpleMailMessage();
    m.setFrom(mailUser);m.setTo(email);m.setSubject(subject);m.setText(text);
    mail.send(m);
   }catch(Exception ex){
    System.out.println("[CineSeat] Mail send failed (using console OTP above): "+ex.getMessage());
   }
  }).start();
 }
}
private String sha(String v){try{return Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-256").digest(v.getBytes()));}catch(Exception e){throw new IllegalStateException(e);}}
}
