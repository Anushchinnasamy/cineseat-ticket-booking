package com.cineseat.auth.controller;import com.cineseat.auth.dto.AuthDtos.*;import com.cineseat.auth.service.AuthService;
import jakarta.validation.Valid;import org.springframework.http.*;import org.springframework.web.bind.MethodArgumentNotValidException;import org.springframework.web.bind.annotation.*;import java.util.Map;
@RestController @RequestMapping("/api/auth") @CrossOrigin(origins="http://localhost:5175")
public class AuthController{
private final AuthService service;public AuthController(AuthService s){service=s;}
@PostMapping("/register") public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest r){return ResponseEntity.status(201).body(service.register(r));}
@PostMapping("/login") public AuthResponse login(@Valid @RequestBody LoginRequest r){return service.login(r);}
@PostMapping("/otp/verify") public AuthResponse verify(@Valid @RequestBody OtpRequest r){return service.verifyOtp(r);}
@PostMapping("/otp/resend") public Map<String,String> resend(@Valid @RequestBody EmailRequest r){return service.resend(r);}
@PostMapping("/forgot-password") public Map<String,String> forgot(@Valid @RequestBody EmailRequest r){return service.forgot(r);}
@PostMapping("/reset-password") public Map<String,String> resetPassword(@Valid @RequestBody ResetPasswordRequest r){return service.resetPassword(r);}
@GetMapping("/users") public java.util.List<UserView> listUsers(){return service.listUsers();}
@ExceptionHandler(IllegalArgumentException.class) public ResponseEntity<Map<String,String>> bad(IllegalArgumentException e){return ResponseEntity.badRequest().body(Map.of("message",e.getMessage()));}
@ExceptionHandler(MethodArgumentNotValidException.class) public ResponseEntity<Map<String,String>> invalid(MethodArgumentNotValidException e){
 String msg=e.getBindingResult().getFieldErrors().stream().findFirst().map(fe->switch(fe.getField()){
  case "email"->"Please enter a valid email address.";
  case "password","newPassword"->"Password must be at least 8 characters long.";
  case "code"->"Please enter a valid 6-digit code.";
  case "name"->"Please enter your full name.";
  default->"Please check your input and try again.";
 }).orElse("Please check your input and try again.");
 return ResponseEntity.badRequest().body(Map.of("message",msg));}
}
