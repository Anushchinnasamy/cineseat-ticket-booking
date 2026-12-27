package com.cineseat.auth.config;import com.cineseat.auth.model.AppUser;import com.cineseat.auth.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;import org.springframework.context.annotation.*;import org.springframework.security.crypto.password.PasswordEncoder;
@Configuration public class SeedUsers{
@Bean CommandLineRunner seed(UserRepository users,PasswordEncoder encoder){return args->{
 seed(users,encoder,"CineSeat Customer","customer@cineseat.in","+919876543210","Customer@123","CUSTOMER");
 seed(users,encoder,"CineSeat Partner","partner@cineseat.in","+919876543211","Partner@123","THEATRE_PARTNER");
 seed(users,encoder,"CineSeat Admin","admin@cineseat.in","+919876543212","Admin@123","ADMIN");};}
private void seed(UserRepository users,PasswordEncoder encoder,String name,String email,String mobile,String password,String role){
 if(users.existsByEmailIgnoreCase(email))return;AppUser u=new AppUser();u.name=name;u.email=email;u.mobile=mobile;u.passwordHash=encoder.encode(password);u.role=role;u.emailVerified=true;users.save(u);}
}
