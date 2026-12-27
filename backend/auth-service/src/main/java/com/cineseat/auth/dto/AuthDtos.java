package com.cineseat.auth.dto;import jakarta.validation.constraints.*;
public class AuthDtos{
public record RegisterRequest(@NotBlank String name,@Email @NotBlank String email,String mobile,@Size(min=8) String password){}
public record LoginRequest(@Email @NotBlank String email,@NotBlank String password){}
public record OtpRequest(@Email @NotBlank String email,@Pattern(regexp="\\d{6}") String code){}
public record ResetPasswordRequest(@Email @NotBlank String email,@Pattern(regexp="\\d{6}") String code,@Size(min=8) String newPassword){}
public record EmailRequest(@Email @NotBlank String email){}
public record UserView(Long id,String name,String email,String mobile,String role){}
public record AuthResponse(String accessToken,String refreshToken,UserView user){}
}
